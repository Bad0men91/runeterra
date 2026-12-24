import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  GoogleAuthProvider,
  Auth,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  setPersistence,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  doc,
  getDoc,
  getDocFromCache,
  getDocFromServer,
  getDocs,
  getDocsFromCache,
  CollectionReference,
  DocumentReference,
  DocumentSnapshot,
  QuerySnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfigData from '../../firebase-applet-config.json';

const firebaseConfig = {
  projectId: firebaseConfigData.projectId,
  appId: firebaseConfigData.appId,
  apiKey: firebaseConfigData.apiKey,
  authDomain: firebaseConfigData.authDomain,
  storageBucket: firebaseConfigData.storageBucket,
  messagingSenderId: firebaseConfigData.messagingSenderId,
};

const databaseId = firebaseConfigData.firestoreDatabaseId || '(default)';

export const app: FirebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: [browserLocalPersistence, browserSessionPersistence, inMemoryPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
} catch {
  // Already initialized (e.g. during HMR/reload)
  authInstance = getAuth(app);
  setPersistence(authInstance, browserLocalPersistence).catch(() => {});
}
export const auth: Auth = authInstance;

let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(
    app,
    {
      ignoreUndefinedProperties: true,
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    databaseId
  );
} catch {
  try {
    dbInstance = initializeFirestore(
      app,
      {
        ignoreUndefinedProperties: true,
        localCache: persistentLocalCache(),
      },
      databaseId
    );
  } catch {
    // Fallback if Firestore was already initialized (e.g., during hot reload)
    dbInstance = getFirestore(app, databaseId);
  }
}

export const db: Firestore = dbInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function formatFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = formatFirestoreError(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Recursively strips all `undefined` properties and sanitizes NaN/Infinity values
 * so Firestore never rejects writes due to unsupported field values.
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) {
    return null as unknown as T;
  }
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString() as unknown as T;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  const cleanObj: Record<string, any> = {};
  for (const [key, val] of Object.entries(value as Record<string, any>)) {
    if (val !== undefined) {
      cleanObj[key] = sanitizeForFirestore(val);
    }
  }
  return cleanObj as T;
}

export function isFirestoreQuotaError(error: unknown): boolean {
  const err = error as any;
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || error || '').toLowerCase();
  return code === 'resource-exhausted' || msg.includes('quota') || msg.includes('resource-exhausted');
}

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes per tab session

function isSessionCacheFresh(cacheKey: string, ttlMs: number): boolean {
  try {
    const raw = sessionStorage.getItem(`fs_sync:${cacheKey}`);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < ttlMs;
  } catch {
    return false;
  }
}

function markSessionCacheFresh(cacheKey: string): void {
  try {
    sessionStorage.setItem(`fs_sync:${cacheKey}`, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

/**
 * Cache-first collection fetch backed by Firestore's IndexedDB persistentLocalCache.
 * Avoids burning daily read units on heavy/rarely-changing collections (itemImages, soloAssets, etc.)
 * across reloads while still hydrating fresh data on first load or after TTL expires.
 */
export async function getDocsCacheFirst(
  colRef: CollectionReference,
  cacheKey: string,
  ttlMs = DEFAULT_CACHE_TTL_MS
): Promise<QuerySnapshot | null> {
  let cachedSnap: QuerySnapshot | null = null;
  try {
    cachedSnap = await getDocsFromCache(colRef);
  } catch {
    cachedSnap = null;
  }

  if (cachedSnap && cachedSnap.size > 0 && isSessionCacheFresh(cacheKey, ttlMs)) {
    return cachedSnap;
  }

  try {
    const freshSnap = await getDocs(colRef);
    markSessionCacheFresh(cacheKey);
    return freshSnap;
  } catch (err) {
    if (cachedSnap) return cachedSnap;
    if (!isFirestoreQuotaError(err)) {
      throw err;
    }
    return null;
  }
}

/**
 * Cache-first single document fetch backed by IndexedDB persistentLocalCache.
 */
export async function getDocCacheFirst(
  docRef: DocumentReference,
  cacheKey: string,
  ttlMs = DEFAULT_CACHE_TTL_MS
): Promise<DocumentSnapshot | null> {
  let cachedSnap: DocumentSnapshot | null = null;
  try {
    cachedSnap = await getDocFromCache(docRef);
  } catch {
    cachedSnap = null;
  }

  if (cachedSnap && cachedSnap.exists() && isSessionCacheFresh(cacheKey, ttlMs)) {
    return cachedSnap;
  }

  try {
    const freshSnap = await getDoc(docRef);
    markSessionCacheFresh(cacheKey);
    return freshSnap;
  } catch (err) {
    if (cachedSnap && cachedSnap.exists()) return cachedSnap;
    if (!isFirestoreQuotaError(err)) {
      throw err;
    }
    return null;
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (isSessionCacheFresh('connection_ping', 30 * 60 * 1000)) {
    return true;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    markSessionCacheFresh('connection_ping');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore offline check: Please check your Firebase configuration.');
    } else if (!isFirestoreQuotaError(error)) {
      console.warn('Firestore initial server ping warning:', error);
    }
    return false;
  }
}
