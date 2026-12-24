import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, sanitizeForFirestore } from '../lib/firebase';
import {
  HostedSessionDocument,
  HostedSessionNpc,
  HostedSessionPlayer,
  HostedSessionScene,
  HostedSessionWeatherIcon,
  SessionInviteRecord,
} from '../types';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface SessionBackdropPreset {
  id: string;
  label: string;
  region: string;
  gradientClass: string;
  imageUrl?: string;
}

export const SESSION_BACKDROP_PRESETS: SessionBackdropPreset[] = [
  {
    id: 'piltover-skybridge',
    label: 'Piltover Hextech Skybridge',
    region: 'Piltover',
    gradientClass: 'from-[#0b1f3a] via-[#133252] to-[#081222]',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_oae5edoae5edoae5_29ac2308.png',
  },
  {
    id: 'zaun-undercity',
    label: 'Zaun Chem-Lamp Sump',
    region: 'Zaun',
    gradientClass: 'from-[#06221d] via-[#0c352c] to-[#040d14]',
  },
  {
    id: 'bilgewater-docks',
    label: 'Bilgewater Slaughter Docks',
    region: 'Bilgewater',
    gradientClass: 'from-[#22160c] via-[#1b2232] to-[#080d16]',
  },
  {
    id: 'ionia-sanctuary',
    label: 'Ionian Spirit Grove',
    region: 'Ionia',
    gradientClass: 'from-[#1f1232] via-[#13293d] to-[#070f1d]',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_uxkgxouxkgxouxkg_bd5a4071.png',
  },
  {
    id: 'freljord-peaks',
    label: 'Freljord Frostguard Ridge',
    region: 'Freljord',
    gradientClass: 'from-[#0e263b] via-[#1b3a54] to-[#07111e]',
  },
  {
    id: 'noxus-bastion',
    label: 'Immortal Bastion War-Hall',
    region: 'Noxus',
    gradientClass: 'from-[#2b0c12] via-[#1d1221] to-[#070a12]',
  },
  {
    id: 'shurima-sands',
    label: 'Shurima Sun-Disc Ruins',
    region: 'Shurima',
    gradientClass: 'from-[#2b1e0a] via-[#1e1a12] to-[#090d16]',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_wx3ctwwx3ctwwx3c_be63a3f4.png',
  },
  {
    id: 'shadow-isles',
    label: 'Shadow Isles Black Mist',
    region: 'Shadow Isles',
    gradientClass: 'from-[#061e21] via-[#0d182b] to-[#03070e]',
  },
];

export const SESSION_WEATHER_OPTIONS: Array<{
  id: HostedSessionWeatherIcon;
  label: string;
  symbol: string;
}> = [
  { id: 'sun', label: 'Clear Skies', symbol: '☀' },
  { id: 'cloud', label: 'Overcast', symbol: '☁' },
  { id: 'rain', label: 'Heavy Rain', symbol: '🌧' },
  { id: 'storm', label: 'Hextech Storm', symbol: '⛈' },
  { id: 'snow', label: 'Freljord Snow', symbol: '❄' },
  { id: 'fog', label: 'Black Mist Fog', symbol: '🌫' },
  { id: 'eclipse', label: 'Blood Moon Eclipse', symbol: '🌑' },
  { id: 'hextech', label: 'Arcane Surge', symbol: '✦' },
];

export function generateInviteCode(): string {
  let code = '';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
    }
  }
  return code;
}

export function extractInviteCodeFromInput(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('http://') || trimmed.includes('https://') || trimmed.includes('?')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://runeterra.local/${trimmed.replace(/^\//, '')}`);
      const param = url.searchParams.get('invite') || url.searchParams.get('session') || url.searchParams.get('code');
      if (param) {
        return param.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
      }
    }
  } catch {
    // fallback to raw code extraction
  }
  return trimmed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
}

export function buildSessionInviteUrl(inviteCode: string): string {
  if (typeof window === 'undefined') return `?invite=${inviteCode}`;
  const cleanOrigin = `${window.location.origin}${window.location.pathname}`;
  return `${cleanOrigin}?invite=${encodeURIComponent(inviteCode)}`;
}

export async function hashSessionPasscode(sessionId: string, passcode: string): Promise<string> {
  const clean = `${sessionId}:${passcode.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(clean);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic non-crypto fallback for environments without SubtleCrypto
  let hash = 5381;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 33) ^ clean.charCodeAt(i);
  }
  return `fb_${(hash >>> 0).toString(16)}`;
}

export function createStarterHostedScenes(sessionName: string): HostedSessionScene[] {
  const now = Date.now();
  return [
    {
      id: `scene-ch1-${now}`,
      chapterNumber: 1,
      title: 'Chapter 1: Arrival at the Sun-Gates',
      storyText: `Welcome to ${sessionName}. Brass airships drift above Piltover's gilded promenade as rumors of an unstable Hextech relay spread across the bridge toward Zaun.`,
      dialogue: '"Keep your weapons close and your wits sharper — the Council wants answers before dusk." — Harbor Warden',
      backdropPreset: 'piltover-skybridge',
      weatherIcon: 'hextech',
      weatherLabel: 'Arcane Surge',
      updatedAt: now,
    },
  ];
}

export function createStarterHostedNpcs(): HostedSessionNpc[] {
  return [
    {
      id: 'npc-warden-1',
      name: 'Warden Callen',
      role: 'npc',
      title: 'Piltover Sun-Gate Inspector',
      hp: 34,
      maxHp: 34,
      ac: 14,
      attackBonus: 4,
      damageDice: '1d8+2',
      notes: 'Knows the smuggling routes down into Zaun.',
      alive: true,
    },
    {
      id: 'enemy-chem-raider-1',
      name: 'Chem-Punk Raider',
      role: 'enemy',
      title: 'Sump Skirmisher',
      hp: 26,
      maxHp: 26,
      ac: 13,
      attackBonus: 5,
      damageDice: '1d8+3',
      notes: 'Carries volatile shimmer canisters.',
      alive: true,
    },
  ];
}

export function buildHostedSessionPlayerRecord(
  user: User,
  role: 'dm' | 'player',
  overrides?: Partial<HostedSessionPlayer>
): HostedSessionPlayer {
  const now = Date.now();
  return {
    uid: user.uid,
    displayName: overrides?.displayName || user.displayName || user.email?.split('@')[0] || 'Traveler',
    avatarUrl: overrides?.avatarUrl ?? user.photoURL ?? '',
    role,
    characterId: overrides?.characterId || '',
    characterName: overrides?.characterName || (role === 'dm' ? 'Dungeon Master' : 'Unassigned Champion'),
    hp: overrides?.hp ?? 35,
    maxHp: overrides?.maxHp ?? 35,
    ac: overrides?.ac ?? 13,
    alignmentScore: overrides?.alignmentScore ?? 0,
    stats: overrides?.stats || { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 },
    inventory: overrides?.inventory || ['Traveler Pack', 'Hextech Lantern'],
    joinedAt: overrides?.joinedAt ?? now,
    lastSeenAt: now,
  };
}

export async function reserveUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateInviteCode();
    const existing = await getDoc(doc(db, 'sessionInvites', candidate));
    if (!existing.exists()) {
      return candidate;
    }
  }
  return generateInviteCode();
}

export async function createHostedSession(params: {
  user: User;
  name: string;
  password?: string;
  displayName?: string;
  avatarUrl?: string;
}): Promise<HostedSessionDocument> {
  const cleanName = params.name.trim().slice(0, 64);
  if (cleanName.length < 2) {
    throw new Error('Please enter a session name (at least 2 characters).');
  }

  const now = Date.now();
  const sessionId = `sess-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const inviteCode = await reserveUniqueInviteCode();
  const hasPassword = Boolean(params.password && params.password.trim().length > 0);
  const passcodeHash = hasPassword ? await hashSessionPasscode(sessionId, params.password!.trim()) : '';

  const starterScenes = createStarterHostedScenes(cleanName);
  const starterNpcs = createStarterHostedNpcs();
  const hostName = params.displayName || params.user.displayName || params.user.email?.split('@')[0] || 'Host DM';
  const hostPlayer = buildHostedSessionPlayerRecord(params.user, 'dm', {
    displayName: hostName,
    avatarUrl: params.avatarUrl || params.user.photoURL || '',
  });

  const sessionDoc: HostedSessionDocument = sanitizeForFirestore({
    id: sessionId,
    name: cleanName,
    hostId: params.user.uid,
    hostName,
    inviteCode,
    inviteRevoked: false,
    hasPassword,
    passcodeHash,
    memberUids: [params.user.uid],
    kickedUids: [],
    players: {
      [params.user.uid]: hostPlayer,
    },
    scenes: starterScenes,
    activeSceneId: starterScenes[0].id,
    npcs: starterNpcs,
    activeEncounter: null,
    diceOverrides: [],
    createdAt: now,
    updatedAt: now,
  });

  const inviteRecord: SessionInviteRecord = sanitizeForFirestore({
    code: inviteCode,
    sessionId,
    sessionName: cleanName,
    hostId: params.user.uid,
    hostName,
    hasPassword,
    passcodeHash,
    revoked: false,
    updatedAt: now,
  });

  await setDoc(doc(db, 'hostedSessions', sessionId), sessionDoc);
  await setDoc(doc(db, 'sessionInvites', inviteCode), inviteRecord);
  return sessionDoc;
}

export async function lookupSessionInvite(rawInput: string): Promise<SessionInviteRecord | null> {
  const code = extractInviteCodeFromInput(rawInput);
  if (code.length !== 6) return null;
  const snap = await getDoc(doc(db, 'sessionInvites', code));
  if (!snap.exists()) return null;
  return snap.data() as SessionInviteRecord;
}

export async function joinHostedSessionByCode(params: {
  user: User;
  inviteCodeInput: string;
  passwordAttempt?: string;
  displayName?: string;
  avatarUrl?: string;
}): Promise<HostedSessionDocument> {
  const code = extractInviteCodeFromInput(params.inviteCodeInput);
  if (code.length !== 6) {
    throw new Error('Enter a valid 6-character invite code or paste an invite link.');
  }

  const inviteSnap = await getDoc(doc(db, 'sessionInvites', code));
  if (!inviteSnap.exists()) {
    throw new Error(`No active session found for invite code "${code}".`);
  }
  const invite = inviteSnap.data() as SessionInviteRecord;
  if (invite.revoked && invite.hostId !== params.user.uid) {
    throw new Error('This invite code has been revoked by the Dungeon Master.');
  }

  if (invite.hasPassword && invite.hostId !== params.user.uid) {
    const attempt = (params.passwordAttempt || '').trim();
    if (!attempt) {
      throw new Error('PASSWORD_REQUIRED');
    }
    const attemptHash = await hashSessionPasscode(invite.sessionId, attempt);
    if (invite.passcodeHash && attemptHash !== invite.passcodeHash) {
      throw new Error('Incorrect session passcode. Please check with the Dungeon Master.');
    }
  }

  const sessionRef = doc(db, 'hostedSessions', invite.sessionId);
  const sessionSnap = await getDoc(sessionRef);
  if (!sessionSnap.exists()) {
    throw new Error('This hosted session no longer exists.');
  }
  const session = sessionSnap.data() as HostedSessionDocument;

  if (session.kickedUids?.includes(params.user.uid) && session.hostId !== params.user.uid) {
    throw new Error('You have been removed from this session by the Dungeon Master.');
  }
  if (session.inviteRevoked && session.hostId !== params.user.uid && !session.memberUids.includes(params.user.uid)) {
    throw new Error('The Dungeon Master has paused new joins for this session.');
  }

  const isHost = session.hostId === params.user.uid;
  const existingPlayer = session.players?.[params.user.uid];
  const nextMemberUids = session.memberUids.includes(params.user.uid)
    ? session.memberUids
    : [...session.memberUids, params.user.uid];

  const playerRecord: HostedSessionPlayer = existingPlayer
    ? {
        ...existingPlayer,
        displayName: params.displayName || existingPlayer.displayName || params.user.displayName || 'Player',
        avatarUrl: params.avatarUrl || existingPlayer.avatarUrl || params.user.photoURL || '',
        role: isHost ? 'dm' : 'player',
        lastSeenAt: Date.now(),
      }
    : buildHostedSessionPlayerRecord(params.user, isHost ? 'dm' : 'player', {
        displayName: params.displayName || params.user.displayName || params.user.email?.split('@')[0] || 'Player',
        avatarUrl: params.avatarUrl || params.user.photoURL || '',
      });

  const nextPlayers = {
    ...(session.players || {}),
    [params.user.uid]: playerRecord,
  };

  const now = Date.now();
  await updateDoc(
    sessionRef,
    sanitizeForFirestore({
      memberUids: nextMemberUids,
      players: nextPlayers,
      updatedAt: now,
    })
  );

  return {
    ...session,
    memberUids: nextMemberUids,
    players: nextPlayers,
    updatedAt: now,
  };
}

export async function fetchUserHostedSessions(uid: string): Promise<HostedSessionDocument[]> {
  const q = query(
    collection(db, 'hostedSessions'),
    where('memberUids', 'array-contains', uid),
    limit(20)
  );
  const snap = await getDocs(q);
  const list: HostedSessionDocument[] = [];
  snap.forEach((docSnap) => {
    const data = docSnap.data() as HostedSessionDocument;
    if (data && data.id) {
      list.push(data);
    }
  });
  return list.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

export async function regenerateHostedSessionInvite(session: HostedSessionDocument): Promise<string> {
  const oldCode = session.inviteCode;
  const newCode = await reserveUniqueInviteCode();
  const now = Date.now();

  const newInvite: SessionInviteRecord = sanitizeForFirestore({
    code: newCode,
    sessionId: session.id,
    sessionName: session.name,
    hostId: session.hostId,
    hostName: session.hostName,
    hasPassword: session.hasPassword,
    passcodeHash: session.passcodeHash || '',
    revoked: false,
    updatedAt: now,
  });

  await setDoc(doc(db, 'sessionInvites', newCode), newInvite);
  await updateDoc(
    doc(db, 'hostedSessions', session.id),
    sanitizeForFirestore({
      inviteCode: newCode,
      inviteRevoked: false,
      updatedAt: now,
    })
  );
  if (oldCode && oldCode !== newCode) {
    await deleteDoc(doc(db, 'sessionInvites', oldCode)).catch(() => {});
  }
  return newCode;
}

export async function toggleHostedSessionInviteRevoked(
  session: HostedSessionDocument,
  revoked: boolean
): Promise<void> {
  const now = Date.now();
  await updateDoc(
    doc(db, 'hostedSessions', session.id),
    sanitizeForFirestore({
      inviteRevoked: revoked,
      updatedAt: now,
    })
  );
  if (session.inviteCode) {
    await setDoc(
      doc(db, 'sessionInvites', session.inviteCode),
      sanitizeForFirestore({
        code: session.inviteCode,
        sessionId: session.id,
        sessionName: session.name,
        hostId: session.hostId,
        hostName: session.hostName,
        hasPassword: session.hasPassword,
        passcodeHash: session.passcodeHash || '',
        revoked,
        updatedAt: now,
      }),
      { merge: true }
    );
  }
}

export async function updateHostedSessionPasscode(
  session: HostedSessionDocument,
  newPasscode: string
): Promise<void> {
  const clean = newPasscode.trim();
  const hasPassword = clean.length > 0;
  const passcodeHash = hasPassword ? await hashSessionPasscode(session.id, clean) : '';
  const now = Date.now();
  await updateDoc(
    doc(db, 'hostedSessions', session.id),
    sanitizeForFirestore({
      hasPassword,
      passcodeHash,
      updatedAt: now,
    })
  );
  if (session.inviteCode) {
    await setDoc(
      doc(db, 'sessionInvites', session.inviteCode),
      sanitizeForFirestore({
        hasPassword,
        passcodeHash,
        updatedAt: now,
      }),
      { merge: true }
    );
  }
}
