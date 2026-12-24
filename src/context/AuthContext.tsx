import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut as firebaseSignOut,
  updateProfile,
  browserLocalPersistence,
  setPersistence,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../lib/firebase';
import { UserProfile } from '../types';
import { ADMIN_EMAIL } from '../data/coopMultiplayerData';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isGoogleSignedIn: boolean;
  isGoogleAdmin: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  loginWithGoogle: () => Promise<User | null>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  loginGuest: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function buildFallbackProfile(firebaseUser: User): UserProfile {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName || (firebaseUser.isAnonymous ? 'Guest Adventurer' : 'Traveler'),
    photoURL: firebaseUser.photoURL,
    isAnonymous: firebaseUser.isAnonymous,
    createdAt: new Date().toISOString(),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    auth.currentUser ? buildFallbackProfile(auth.currentUser) : null
  );
  const [loading, setLoading] = useState<boolean>(!auth.currentUser);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const syncedUidRef = useRef<string | null>(null);
  const googleSignInPromiseRef = useRef<Promise<User | null> | null>(null);

  // Non-blocking background profile sync so Firestore latency/backoff can NEVER hang or loop Auth
  const syncUserProfileInBackground = (firebaseUser: User) => {
    const fallback = buildFallbackProfile(firebaseUser);
    setUserProfile((prev) => (prev?.uid === firebaseUser.uid ? prev : fallback));

    if (syncedUidRef.current === firebaseUser.uid) return;
    syncedUidRef.current = firebaseUser.uid;

    (async () => {
      try {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userDocRef);
        if (!userSnap.exists()) {
          await setDoc(userDocRef, {
            ...fallback,
            createdAtServer: serverTimestamp(),
          });
          setUserProfile(fallback);
        } else {
          setUserProfile(userSnap.data() as UserProfile);
        }
      } catch (err) {
        console.warn('Background user profile sync warning (auth still active):', err);
      }
    })();
  };

  useEffect(() => {
    let mounted = true;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!mounted) return;
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        syncUserProfileInBackground(currentUser);
      } else {
        syncedUidRef.current = null;
        setUserProfile(null);
      }
    });

    // Safety timer: never stay stuck in loading screen even if storage init is slow
    const safetyTimer = window.setTimeout(() => {
      if (mounted) setLoading(false);
    }, 3000);

    return () => {
      mounted = false;
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = async (): Promise<User | null> => {
    // If already signed in with a non-anonymous Google account, return immediately (prevents loop)
    if (auth.currentUser && !auth.currentUser.isAnonymous) {
      setUser(auth.currentUser);
      setLoading(false);
      syncUserProfileInBackground(auth.currentUser);
      setIsAuthModalOpen(false);
      return auth.currentUser;
    }

    // Deduplicate rapid double-clicks so Firebase never throws cancelled-popup-request loops
    if (googleSignInPromiseRef.current) {
      return googleSignInPromiseRef.current;
    }

    const flow = (async (): Promise<User | null> => {
      try {
        await setPersistence(auth, browserLocalPersistence).catch(() => {});
        const res = await signInWithPopup(auth, googleProvider);
        if (res.user) {
          // Immediately commit authenticated user into React state before any Firestore call
          setUser(res.user);
          setLoading(false);
          syncUserProfileInBackground(res.user);
          setIsAuthModalOpen(false);
          return res.user;
        }
        return null;
      } catch (error: any) {
        const code = error?.code || '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          // If Firebase actually finished authenticating right before popup close, honor it
          if (auth.currentUser && !auth.currentUser.isAnonymous) {
            setUser(auth.currentUser);
            setLoading(false);
            syncUserProfileInBackground(auth.currentUser);
            setIsAuthModalOpen(false);
            return auth.currentUser;
          }
          throw new Error('Google Sign-In popup was closed before finishing. Click again to sign in.');
        }
        if (code === 'auth/popup-blocked') {
          throw new Error('Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.');
        }
        if (code === 'auth/unauthorized-domain') {
          throw new Error('This preview domain is not authorized for Google Auth yet. Please open the published app URL or authorize the domain in Firebase Auth.');
        }
        console.error('Google Sign-in failed:', error);
        throw error;
      } finally {
        googleSignInPromiseRef.current = null;
      }
    })();

    googleSignInPromiseRef.current = flow;
    return flow;
  };

  const loginWithEmail = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      setUser(res.user);
      syncUserProfileInBackground(res.user);
    }
    setIsAuthModalOpen(false);
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      await updateProfile(res.user, { displayName: name });
      setUser(res.user);
      syncUserProfileInBackground(res.user);
    }
    setIsAuthModalOpen(false);
  };

  const loginGuest = async () => {
    const res = await signInAnonymously(auth);
    if (res.user) {
      setUser(res.user);
      syncUserProfileInBackground(res.user);
    }
    setIsAuthModalOpen(false);
  };

  const logout = async () => {
    syncedUidRef.current = null;
    await firebaseSignOut(auth);
    setUser(null);
    setUserProfile(null);
  };

  const isGoogleSignedIn = Boolean(user && !user.isAnonymous);
  const isGoogleAdmin = Boolean(
    user && !user.isAnonymous && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        isGoogleSignedIn,
        isGoogleAdmin,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        loginWithGoogle,
        loginWithEmail,
        signUpWithEmail,
        loginGuest,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
