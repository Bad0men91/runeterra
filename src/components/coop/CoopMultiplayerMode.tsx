import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCampaign } from '../../context/CampaignContext';
import {
  Character,
  CoopActiveBattle,
  CoopGuildDocument,
  CoopPartyDocument,
  CoopPartyInvite,
  CoopPartyMember,
  CoopPlayerProfile,
  CoopPvpCombatant,
  CoopPvpMatch,
  CoopTavernMessage,
  CoopTradeOffer,
  CoopUserBan,
  CoopWorldEvent,
  LiveDiceRollEvent,
  ProfileVfxId,
  SoloCampaignDocument,
  SoloNpcDocument,
  SoloRegionId,
} from '../../types';
import {
  SOLO_REGIONS,
  createDefaultIronReturnCampaign,
  getDefaultSoloNpcs,
} from '../../data/soloStoryData';
import {
  ADMIN_EMAIL,
  getCoopEnemyById,
  scaleEnemyForCoopParty,
} from '../../data/coopMultiplayerData';
import {
  isCharacterOwnedByUser,
  isCharacterUnclaimed,
  stampCharacterOwnership,
} from '../../utils/characterOwnership';
import { ProfileAvatarVfx, getProfileVfxPreset } from '../../utils/profileVfx';
import {
  clampAlignmentScore,
  getAlignmentTier,
  syncAlignmentPerkToCharacter,
} from '../../utils/coopAlignment';
import { SeasonTrailersTab } from '../SeasonTrailersTab';
import { CoopProfileGate } from './CoopProfileGate';
import { CoopWorldMapView } from './CoopWorldMapView';
import { CoopRegionHubPanel } from './CoopRegionHubPanel';
import { CoopAlignmentMeter } from './CoopAlignmentMeter';
import { CoopTavernHub } from './CoopTavernHub';
import { CoopPartyAdventure } from './CoopPartyAdventure';
import { CoopPvpArena } from './CoopPvpArena';
import { CoopWorldBossPanel } from './CoopWorldBossPanel';
import { CoopEventsTab } from './CoopEventsTab';
import { CoopGuildHub } from './CoopGuildHub';
import { CoopAdminConsole } from './CoopAdminConsole';
import { HelpSupportModal } from '../HelpSupportModal';
import {
  Beer,
  Swords,
  Shield,
  UserCog,
  LogOut,
  ArrowLeft,
  Skull,
  Flame,
  Map as MapIcon,
  Compass,
  Film,
  Calendar,
  Building2,
  LifeBuoy,
} from 'lucide-react';

interface CoopMultiplayerModeProps {
  onExit: () => void;
}

type CoopViewTab =
  | 'worldmap'
  | 'regions'
  | 'adventure'
  | 'pvp'
  | 'worldboss'
  | 'events'
  | 'guild'
  | 'tavern'
  | 'trailers'
  | 'profile'
  | 'admin';

const COOP_BACKDROP = '/assets/aistudio/Gemini_Generated_Image_uxkgxouxkgxouxkg_bd5a4071.png';

export const CoopMultiplayerMode: React.FC<CoopMultiplayerModeProps> = ({ onExit }) => {
  const { user, loading: authLoading, loginWithGoogle, logout } = useAuth();
  const {
    campaign,
    itemImages,
    characters,
    dmUnlocked,
    setShowDmModal,
    soloAssets,
    soloNpcs,
    soloCampaigns,
    saveCharacter,
    showToast,
    triggerBurst,
  } = useCampaign();

  // Season Pass is strictly exclusive to Solo Play mode
  const noopAwardBpXp = async () => {};

  const [activeTab, setActiveTab] = useState<CoopViewTab>('worldmap');
  const [selectedHubRegion, setSelectedHubRegion] = useState<SoloRegionId>('piltover');
  const [emblemClicks, setEmblemClicks] = useState(0);
  const [myProfile, setMyProfile] = useState<CoopPlayerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(true);
  const [activeBan, setActiveBan] = useState<CoopUserBan | null>(null);

  const [allProfiles, setAllProfiles] = useState<CoopPlayerProfile[]>([]);
  const [tavernMessages, setTavernMessages] = useState<CoopTavernMessage[]>([]);
  const [parties, setParties] = useState<CoopPartyDocument[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<CoopPartyInvite[]>([]);
  const [pvpMatches, setPvpMatches] = useState<CoopPvpMatch[]>([]);
  const [incomingTrades, setIncomingTrades] = useState<CoopTradeOffer[]>([]);
  const [worldEvents, setWorldEvents] = useState<CoopWorldEvent[]>([]);
  const [guilds, setGuilds] = useState<CoopGuildDocument[]>([]);
  const [focusedGuildId, setFocusedGuildId] = useState<string | null>(null);
  const [helpModalOpen, setHelpModalOpen] = useState(false);

  // Strict Admin Security: Admin Console ONLY unlocks via the hidden 3-click emblem Admin Code!
  const isGoogleAdmin = Boolean(
    user && !user.isAnonymous && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
  const isAdmin = dmUnlocked;

  const handleEmblemClick = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24, colors: ['#0ac8b9', '#c89b3c'] });
    const next = emblemClicks + 1;
    setEmblemClicks(next);
    if (next >= 3 && !dmUnlocked) {
      setShowDmModal(true);
      setEmblemClicks(0);
    }
    window.setTimeout(() => setEmblemClicks(0), 2500);
  };

  // Preserve exact same NPC portraits & custom uploaded artwork across the entire platform
  const mergedNpcs: Record<string, SoloNpcDocument> = useMemo(() => {
    const defaults = getDefaultSoloNpcs();
    const result: Record<string, SoloNpcDocument> = {};
    Object.values(defaults).forEach((npc) => {
      const legacy = soloAssets[`npc:${npc.id}`];
      result[npc.id] = {
        ...npc,
        name: legacy?.customName || npc.name,
        title: legacy?.customTitle || npc.title,
        portraitUrl: legacy?.dataUrl || npc.portraitUrl,
      };
    });
    Object.values(soloNpcs).forEach((customNpc) => {
      result[customNpc.id] = {
        ...(result[customNpc.id] || {}),
        ...customNpc,
      };
    });
    return result;
  }, [soloAssets, soloNpcs]);

  const activeCampaign: SoloCampaignDocument = useMemo(() => {
    const defaultIron = createDefaultIronReturnCampaign();
    const savedIron = soloCampaigns.iron_return;
    if (!savedIron) return defaultIron;
    return {
      ...defaultIron,
      ...savedIron,
      scenes: { ...defaultIron.scenes, ...(savedIron.scenes || {}) },
      regionEntryScenes: { ...defaultIron.regionEntryScenes, ...(savedIron.regionEntryScenes || {}) },
      regionRevisitScenes: { ...defaultIron.regionRevisitScenes, ...(savedIron.regionRevisitScenes || {}) },
    };
  }, [soloCampaigns]);

  const ownedCharacters = useMemo(() => {
    if (!user || user.isAnonymous) return [];
    return characters.filter((c) => isCharacterOwnedByUser(c, user.uid));
  }, [characters, user]);

  const unclaimedCharacters = useMemo(
    () => characters.filter((c) => isCharacterUnclaimed(c)),
    [characters]
  );

  // Story Mode Lock: Co-op Story only permits characters owned by the signed-in Google account
  const linkedCharacter = useMemo(() => {
    if (!ownedCharacters.length) return null;
    if (myProfile?.characterId) {
      const exact = ownedCharacters.find((c) => c.id === myProfile.characterId);
      if (exact) return exact;
    }
    return ownedCharacters[0];
  }, [ownedCharacters, myProfile?.characterId]);

  const handleClaimCharacter = async (char: Character) => {
    const activeUser = user && !user.isAnonymous ? user : await loginWithGoogle();
    if (!activeUser || activeUser.isAnonymous) return;
    if (!isCharacterUnclaimed(char)) {
      showToast(`${char.name} is already owned by another player.`);
      return;
    }
    const claimed = stampCharacterOwnership(char, activeUser);
    await saveCharacter(claimed);
    showToast(`Claimed ${char.name}! Bound to your Google account.`);
  };

  // 1. Subscribe to current user's profile & real-time ban status
  useEffect(() => {
    if (!user || user.isAnonymous) {
      setMyProfile(null);
      setActiveBan(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    const unsubProfile = onSnapshot(
      doc(db, 'coopProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          setMyProfile({ ...(snap.data() as CoopPlayerProfile), uid: snap.id });
        } else {
          setMyProfile(null);
        }
        setProfileLoading(false);
      },
      (err) => {
        console.warn('Coop profile listener warning:', err);
        setProfileLoading(false);
      }
    );

    const unsubBan = onSnapshot(
      doc(db, 'coopBans', user.uid),
      (snap) => {
        if (snap.exists()) {
          setActiveBan({ ...(snap.data() as CoopUserBan), uid: snap.id });
        } else {
          setActiveBan(null);
        }
      },
      () => setActiveBan(null)
    );

    return () => {
      unsubProfile();
      unsubBan();
    };
  }, [user?.uid, user?.isAnonymous]);

  const isBannedNow = Boolean(
    activeBan &&
      activeBan.active &&
      (activeBan.type === 'permanent' || (activeBan.expiresAt && activeBan.expiresAt > Date.now()))
  );

  const isReadyForCoop = Boolean(
    user && !user.isAnonymous && myProfile?.profileComplete && !isBannedNow && linkedCharacter
  );

  // If admin gets locked while viewing admin tab, bounce back to worldmap
  useEffect(() => {
    if (activeTab === 'admin' && !isAdmin) {
      setActiveTab('worldmap');
    }
  }, [activeTab, isAdmin]);

  // 2. Subscribe to core bounded Multiplayer Collections once authenticated & profile complete
  useEffect(() => {
    if (!isReadyForCoop || !user) return;

    const unsubProfiles = onSnapshot(
      query(collection(db, 'coopProfiles'), limit(60)),
      (snap) => {
        setAllProfiles(snap.docs.map((d) => ({ ...(d.data() as CoopPlayerProfile), uid: d.id })));
      },
      (err) => console.warn('coopProfiles stream warning:', err)
    );

    const unsubParties = onSnapshot(
      query(collection(db, 'coopParties'), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopPartyDocument), id: d.id }))
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setParties(list);
      },
      (err) => console.warn('coopParties stream warning:', err)
    );

    const unsubInvites = onSnapshot(
      query(collection(db, 'coopInvites'), where('toUid', '==', user.uid), limit(20)),
      (snap) => {
        setIncomingInvites(
          snap.docs
            .map((d) => ({ ...(d.data() as CoopPartyInvite), id: d.id }))
            .filter((i) => i.status === 'pending')
        );
      },
      (err) => console.warn('coopInvites stream warning:', err)
    );

    const unsubTrades = onSnapshot(
      query(collection(db, 'coopTrades'), where('participantUids', 'array-contains', user.uid), limit(15)),
      (snap) => {
        setIncomingTrades(
          snap.docs
            .map((d) => ({ ...(d.data() as CoopTradeOffer), id: d.id }))
            .filter((t) => t.status === 'open')
        );
      },
      (err) => console.warn('coopTrades stream warning:', err)
    );

    // Lightweight presence heartbeat on mount
    updateDoc(doc(db, 'coopProfiles', user.uid), {
      online: true,
      lastSeenAt: Date.now(),
    }).catch(() => {});

    return () => {
      unsubProfiles();
      unsubParties();
      unsubInvites();
      unsubTrades();
    };
  }, [isReadyForCoop, user?.uid]);

  // 2b. Scope Tavern live chat stream to when the Tavern tab is open (saves reads on other tabs)
  useEffect(() => {
    if (!isReadyForCoop || !user || activeTab !== 'tavern') return;
    const unsubChat = onSnapshot(
      query(collection(db, 'coopTavernChat'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        setTavernMessages(snap.docs.map((d) => ({ ...(d.data() as CoopTavernMessage), id: d.id })).reverse());
      },
      (err) => console.warn('coopTavernChat stream warning:', err)
    );
    return () => unsubChat();
  }, [isReadyForCoop, user?.uid, activeTab]);

  // 2c. Scope PvP matches stream: watch own matches for instant HUD alerts; load recent global matches on PvP tab
  useEffect(() => {
    if (!isReadyForCoop || !user) return;
    const pvpQuery =
      activeTab === 'pvp'
        ? query(collection(db, 'coopPvpMatches'), orderBy('updatedAt', 'desc'), limit(25))
        : query(collection(db, 'coopPvpMatches'), where('participantUids', 'array-contains', user.uid), limit(15));
    const unsubPvp = onSnapshot(
      pvpQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopPvpMatch), id: d.id }))
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setPvpMatches(list);
      },
      (err) => console.warn('coopPvpMatches stream warning:', err)
    );
    return () => unsubPvp();
  }, [isReadyForCoop, user?.uid, activeTab]);

  // 2d. Scope World Events listener to EVENTS tab (saves Firestore reads)
  useEffect(() => {
    if (!isReadyForCoop || !user || activeTab !== 'events') return;
    const unsubEvents = onSnapshot(
      query(collection(db, 'coopEvents'), limit(30)),
      (snap) => {
        setWorldEvents(snap.docs.map((d) => ({ ...(d.data() as CoopWorldEvent), id: d.id })));
      },
      (err) => console.warn('coopEvents stream warning:', err)
    );
    return () => unsubEvents();
  }, [isReadyForCoop, user?.uid, activeTab]);

  // 2e. Scope Guilds listener to World Map (HQ pins) and Guild tab
  useEffect(() => {
    if (!isReadyForCoop || !user) return;
    if (activeTab !== 'guild' && activeTab !== 'worldmap') return;
    const unsubGuilds = onSnapshot(
      query(collection(db, 'coopGuilds'), limit(35)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as CoopGuildDocument), id: d.id }))
          .sort((a, b) => (b.memberUids?.length || 0) - (a.memberUids?.length || 0));
        setGuilds(list);
      },
      (err) => console.warn('coopGuilds stream warning:', err)
    );
    return () => unsubGuilds();
  }, [isReadyForCoop, user?.uid, activeTab]);

  const handleGrantAdminSandboxResources = async () => {
    if (!isAdmin || !linkedCharacter) return;
    const nextChar: Character = {
      ...linkedCharacter,
      hp: linkedCharacter.maxHp,
      mana: linkedCharacter.maxMana,
      wallet: {
        ...linkedCharacter.wallet,
        goldGears: (linkedCharacter.wallet?.goldGears || 0) + 50000,
      },
      ledger: [
        {
          id: `admin-sandbox-${Date.now()}`,
          currency: 'goldGears' as const,
          amount: 50000,
          direction: 'earn' as const,
          note: '[Admin Testing Mode] Unlimited Sandbox Grant (+50,000 GG & Full Restore)',
          date: new Date().toISOString().slice(0, 10),
        },
        ...(linkedCharacter.ledger || []),
      ].slice(0, 80),
      updatedAt: new Date().toISOString(),
    };
    await saveCharacter(nextChar);
    showToast('[Admin Sandbox] Granted +50,000 Test GG & restored HP/Mana to full!');
  };

  const myParty = useMemo(() => {
    if (!user) return null;
    return parties.find((p) => p.memberUids?.includes(user.uid)) || null;
  }, [parties, user?.uid]);

  const openPublicParties = useMemo(() => {
    return parties.filter((p) => p.visibility === 'public' && p.status !== 'completed');
  }, [parties]);

  const myPvpAlertCount = useMemo(() => {
    if (!user) return 0;
    return pvpMatches.filter(
      (m) =>
        (m.participantUids?.includes(user.uid) ||
          (myParty && (m.challengerPartyId === myParty.id || m.defenderPartyId === myParty.id))) &&
        (m.status === 'pending_consent' || m.status === 'active' || m.status === 'loot_selection')
    ).length;
  }, [pvpMatches, myParty, user?.uid]);

  const buildMemberSnapshot = (): CoopPartyMember => {
    const c = linkedCharacter;
    return {
      uid: user!.uid,
      username: myProfile?.username || user?.displayName || 'Adventurer',
      avatarUrl: myProfile?.avatarUrl || user?.photoURL || '',
      characterId: c?.id || myProfile?.characterId || 'default',
      characterName: c?.name || myProfile?.characterName || myProfile?.username || 'Champion',
      characterClass: c?.className || myProfile?.characterClass || 'Adventurer',
      characterLevel: c?.level || myProfile?.characterLevel || 1,
      characterPortrait: c?.portrait || myProfile?.characterPortrait || '',
      hp: c?.hp ?? c?.maxHp ?? 30,
      maxHp: c?.maxHp ?? 30,
      mana: c?.mana ?? c?.maxMana ?? 20,
      maxMana: c?.maxMana ?? 20,
      ac: c?.ac ?? 13,
      shield: 0,
      down: false,
      ready: true,
      stats: c?.stats || { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 },
      joinedAt: Date.now(),
    };
  };

  // Save/Update Player Profile + Profile VFX
  const handleSaveProfile = async (data: {
    username: string;
    avatarUrl: string;
    bio: string;
    characterId: string;
    profileVfx: ProfileVfxId;
  }) => {
    if (!user) return;
    const chosenChar = ownedCharacters.find((c) => c.id === data.characterId) || ownedCharacters[0];
    if (!chosenChar) {
      showToast('You must own or claim a character before entering Co-op Story.');
      return;
    }
    const nowIso = new Date().toISOString();
    const defaultReg = SOLO_REGIONS[myProfile?.mapRegionId || 'piltover'] || SOLO_REGIONS.piltover;
    const profileDoc: CoopPlayerProfile = {
      uid: user.uid,
      username: data.username,
      avatarUrl: data.avatarUrl,
      email: user.email || '',
      profileComplete: true,
      bio: data.bio,
      profileVfx: data.profileVfx || 'none',
      mapRegionId: myProfile?.mapRegionId || 'piltover',
      mapX: typeof myProfile?.mapX === 'number' ? myProfile.mapX : defaultReg.x,
      mapY: typeof myProfile?.mapY === 'number' ? myProfile.mapY : defaultReg.y,
      characterId: chosenChar.id,
      characterName: chosenChar.name,
      characterClass: chosenChar.className || 'Adventurer',
      characterRegion: chosenChar.home?.location || chosenChar.race || 'Piltover',
      characterLevel: chosenChar.level || 1,
      characterHp: chosenChar.hp ?? chosenChar.maxHp ?? 30,
      characterMaxHp: chosenChar.maxHp ?? 30,
      characterMana: chosenChar.mana ?? chosenChar.maxMana ?? 20,
      characterMaxMana: chosenChar.maxMana ?? 20,
      characterAc: chosenChar.ac ?? 12,
      characterPortrait: chosenChar.portrait || '',
      characterStats: chosenChar.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      activePartyId: myParty?.id || null,
      online: true,
      lastSeenAt: Date.now(),
      createdAt: myProfile?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    await setDoc(doc(db, 'coopProfiles', user.uid), sanitizeForFirestore(profileDoc));
    setMyProfile(profileDoc);
    setActiveTab('worldmap');
    showToast(`Profile & VFX saved! Welcome to Runeterra Co-op, ${data.username}.`);
  };

  // Update live character token coordinates on the World Map
  const handleUpdateMyMapPosition = async (regionId: SoloRegionId, x: number, y: number) => {
    if (!user) return;
    await updateDoc(
      doc(db, 'coopProfiles', user.uid),
      sanitizeForFirestore({
        mapRegionId: regionId,
        mapX: Number(x.toFixed(1)),
        mapY: Number(y.toFixed(1)),
        online: true,
        lastSeenAt: Date.now(),
      })
    );
  };

  // World Map Encounter: "Offer a Fight" (Party vs. Party OR instant 1v1 Duel)
  const handleOfferFightToPlayer = async (target: CoopPlayerProfile) => {
    if (!user || !myProfile || !linkedCharacter) return;

    const targetParty = parties.find((p) => p.memberUids?.includes(target.uid)) || null;
    if (myParty && targetParty && myParty.id === targetParty.id) {
      showToast(`${target.username} is already in your own Co-op party!`);
      return;
    }

    const matchId = `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const combatants: Record<string, CoopPvpCombatant> = {};

    const addFromParty = (party: CoopPartyDocument, side: 'challenger' | 'defender') => {
      Object.values(party.members || {}).forEach((m) => {
        const liveChar = characters.find((c) => c.id === m.characterId);
        combatants[m.uid] = {
          uid: m.uid,
          side,
          partyId: party.id,
          username: m.username,
          avatarUrl: m.avatarUrl || '',
          characterId: m.characterId,
          characterName: liveChar?.name || m.characterName,
          characterClass: liveChar?.className || m.characterClass,
          characterLevel: liveChar?.level || m.characterLevel,
          hp: Math.max(15, liveChar?.maxHp || m.maxHp || 30),
          maxHp: Math.max(15, liveChar?.maxHp || m.maxHp || 30),
          mana: Math.max(10, liveChar?.maxMana || m.maxMana || 20),
          maxMana: Math.max(10, liveChar?.maxMana || m.maxMana || 20),
          ac: Math.max(11, liveChar?.ac || m.ac || 13),
          shield: 0,
          down: false,
          fled: false,
          stats: liveChar?.stats || m.stats || { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 },
          inventorySnapshot: Array.isArray(liveChar?.inventory) ? liveChar!.inventory.filter(Boolean) : [],
        };
      });
    };

    const addSoloProfile = (prof: CoopPlayerProfile, side: 'challenger' | 'defender', partyId: string) => {
      const liveChar = characters.find((c) => c.id === prof.characterId);
      combatants[prof.uid] = {
        uid: prof.uid,
        side,
        partyId,
        username: prof.username,
        avatarUrl: prof.avatarUrl || '',
        characterId: liveChar?.id || prof.characterId || prof.uid,
        characterName: liveChar?.name || prof.characterName || prof.username,
        characterClass: liveChar?.className || prof.characterClass || 'Adventurer',
        characterLevel: liveChar?.level || prof.characterLevel || 1,
        hp: Math.max(15, liveChar?.maxHp || prof.characterMaxHp || 30),
        maxHp: Math.max(15, liveChar?.maxHp || prof.characterMaxHp || 30),
        mana: Math.max(10, liveChar?.maxMana || prof.characterMaxMana || 20),
        maxMana: Math.max(10, liveChar?.maxMana || prof.characterMaxMana || 20),
        ac: Math.max(11, liveChar?.ac || prof.characterAc || 13),
        shield: 0,
        down: false,
        fled: false,
        stats: liveChar?.stats || prof.characterStats || { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 },
        inventorySnapshot: Array.isArray(liveChar?.inventory) ? liveChar!.inventory.filter(Boolean) : [],
      };
    };

    const chalPartyId = myParty?.id || `duel_${myProfile.uid}`;
    const defPartyId = targetParty?.id || `duel_${target.uid}`;
    const chalPartyName = myParty?.name || `${myProfile.username} (Duelist)`;
    const defPartyName = targetParty?.name || `${target.username} (Duelist)`;
    const chalLeaderUid = myParty?.leaderUid || myProfile.uid;
    const chalLeaderName = myParty?.leaderName || myProfile.username;
    const defLeaderUid = targetParty?.leaderUid || target.uid;
    const defLeaderName = targetParty?.leaderName || target.username;

    if (myParty) {
      addFromParty(myParty, 'challenger');
    } else {
      addSoloProfile(myProfile, 'challenger', chalPartyId);
    }

    if (targetParty) {
      addFromParty(targetParty, 'defender');
    } else {
      addSoloProfile(target, 'defender', defPartyId);
    }

    const participantUids = Array.from(new Set(Object.keys(combatants)));

    const matchDoc: CoopPvpMatch = {
      id: matchId,
      initiatorUid: myProfile.uid,
      initiatorUsername: myProfile.username,
      challengerPartyId: chalPartyId,
      challengerPartyName: chalPartyName,
      challengerLeaderUid: chalLeaderUid,
      challengerLeaderName: chalLeaderName,
      defenderPartyId: defPartyId,
      defenderPartyName: defPartyName,
      defenderLeaderUid: defLeaderUid,
      defenderLeaderName: defLeaderName,
      challengerLeaderApproved: chalLeaderUid === myProfile.uid,
      defenderLeaderApproved: false,
      participantUids,
      status: 'pending_consent',
      round: 1,
      turnOrder: [],
      turnIndex: 0,
      combatants,
      diceFeed: [],
      log: [
        {
          id: `pvp-map-${Date.now()}`,
          tone: 'system',
          text: `${myProfile.username} encountered ${target.username} on the Runeterra World Map and offered a PvP Fight!`,
          timestamp: Date.now(),
        },
      ],
      bonusXpReward: 650,
      xpClaimedByUids: [],
      lootClaimed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await setDoc(doc(db, 'coopPvpMatches', matchId), sanitizeForFirestore(matchDoc));
    setActiveTab('pvp');
    showToast(`Fight offered to ${target.username}! Waiting for acceptance in the PvP Arena.`);
  };

  // Party Actions
  const handleCreateParty = async (
    name: string,
    visibility: 'public' | 'invite_only',
    startRegion: SoloRegionId
  ) => {
    if (!user || !myProfile) return;
    const partyId = `party_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const member = buildMemberSnapshot();
    const entryScene = activeCampaign.regionEntryScenes[startRegion] || activeCampaign.startSceneId;
    const newParty: CoopPartyDocument = {
      id: partyId,
      name,
      leaderUid: user.uid,
      leaderName: myProfile.username,
      visibility,
      status: 'lobby',
      maxMembers: 4,
      memberUids: [user.uid],
      members: { [user.uid]: member },
      campaignId: activeCampaign.id,
      currentRegionId: startRegion,
      currentSceneId: entryScene,
      chapter: 1,
      runestonesFound: [],
      visitedRegions: [startRegion],
      completedSideQuests: [],
      activeSideQuestId: null,
      activeSideQuestStage: 0,
      claimedChoices: [],
      flags: {},
      activeVote: null,
      activeBattle: null,
      diceFeed: [],
      storyLog: [
        {
          id: `log-create-${Date.now()}`,
          speaker: 'Co-op Squad Formed',
          text: `${myProfile.username} created "${name}". Recruit up to 3 more real players in the Social Tavern!`,
          tone: 'story',
          timestamp: Date.now(),
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await setDoc(doc(db, 'coopParties', partyId), sanitizeForFirestore(newParty));
    showToast(`Co-op Party "${name}" created!`);
  };

  const handleJoinParty = async (partyId: string) => {
    if (!user || !myProfile) return;
    const target = parties.find((p) => p.id === partyId);
    if (!target) {
      showToast('That Co-op party is no longer active.');
      return;
    }
    if (target.memberUids.includes(user.uid)) {
      setActiveTab('adventure');
      return;
    }
    if (target.memberUids.length >= target.maxMembers) {
      showToast('That Co-op party is already full (4/4 real players).');
      return;
    }

    const member = buildMemberSnapshot();
    await updateDoc(
      doc(db, 'coopParties', target.id),
      sanitizeForFirestore({
        memberUids: [...target.memberUids, user.uid],
        members: { ...(target.members || {}), [user.uid]: member },
        storyLog: [
          {
            id: `log-join-${Date.now()}`,
            speaker: 'Squad Roster',
            text: `${myProfile.username} (${member.characterName} Lv.${member.characterLevel}) joined the party!`,
            tone: 'story',
            timestamp: Date.now(),
          },
          ...(target.storyLog || []),
        ].slice(0, 40),
        updatedAt: Date.now(),
      })
    );
    setActiveTab('adventure');
    showToast(`Joined "${target.name}"!`);
  };

  const handleLeaveParty = async () => {
    if (!user || !myParty) return;
    const remaining = myParty.memberUids.filter((id) => id !== user.uid);
    if (remaining.length === 0) {
      await deleteDoc(doc(db, 'coopParties', myParty.id));
      showToast(`Disbanded "${myParty.name}".`);
      return;
    }
    const nextMembers = { ...(myParty.members || {}) };
    delete nextMembers[user.uid];
    const nextLeaderUid = myParty.leaderUid === user.uid ? remaining[0] : myParty.leaderUid;
    const nextLeaderName = nextMembers[nextLeaderUid]?.username || myParty.leaderName;
    await updateDoc(
      doc(db, 'coopParties', myParty.id),
      sanitizeForFirestore({
        memberUids: remaining,
        members: nextMembers,
        leaderUid: nextLeaderUid,
        leaderName: nextLeaderName,
        updatedAt: Date.now(),
      })
    );
    showToast(`Left "${myParty.name}".`);
  };

  const handleUpdateParty = async (patch: Partial<CoopPartyDocument>) => {
    if (!myParty) return;
    await updateDoc(
      doc(db, 'coopParties', myParty.id),
      sanitizeForFirestore({
        ...patch,
        updatedAt: Date.now(),
      })
    );
  };

  // Tavern Messaging & Invites
  const handleSendTavernMessage = async (payload: {
    type: 'chat' | 'story' | 'recruit';
    title?: string;
    text: string;
  }) => {
    if (!user || !myProfile) return;
    const msgId = `tmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const msg: CoopTavernMessage = {
      id: msgId,
      uid: user.uid,
      username: myProfile.username,
      avatarUrl: myProfile.avatarUrl,
      profileVfx: myProfile.profileVfx || 'none',
      characterName: linkedCharacter?.name || myProfile.characterName,
      characterLevel: linkedCharacter?.level || myProfile.characterLevel,
      type: payload.type,
      title: payload.title,
      text: payload.text,
      partyId: payload.type === 'recruit' ? myParty?.id : undefined,
      partyName: payload.type === 'recruit' ? myParty?.name : undefined,
      createdAt: Date.now(),
    };
    await setDoc(doc(db, 'coopTavernChat', msgId), sanitizeForFirestore(msg));
  };

  const handleInvitePlayer = async (target: CoopPlayerProfile) => {
    if (!user || !myProfile) return;
    if (!myParty) {
      showToast('Create a Co-op Party first, then send player invites from the Tavern!');
      setActiveTab('adventure');
      return;
    }
    if (myParty.memberUids.length >= myParty.maxMembers) {
      showToast('Your squad is already full (4/4 players).');
      return;
    }
    const inviteId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const invite: CoopPartyInvite = {
      id: inviteId,
      partyId: myParty.id,
      partyName: myParty.name,
      fromUid: user.uid,
      fromUsername: myProfile.username,
      toUid: target.uid,
      toUsername: target.username,
      status: 'pending',
      createdAt: Date.now(),
    };
    await setDoc(doc(db, 'coopInvites', inviteId), sanitizeForFirestore(invite));
    showToast(`Party invite sent to ${target.username}!`);
  };

  const handleRespondInvite = async (invite: CoopPartyInvite, accept: boolean) => {
    await updateDoc(doc(db, 'coopInvites', invite.id), {
      status: accept ? 'accepted' : 'declined',
    });
    if (accept) {
      await handleJoinParty(invite.partyId);
    } else {
      showToast(`Declined invite from ${invite.fromUsername}.`);
    }
  };

  // Champion / Villain Alignment & Permanent Stat Perks (+1 STR / +1 INT)
  const handleAdjustAlignment = async (delta: number, reason: string) => {
    if (!user || !myProfile || delta === 0) return;
    const prevScore = myProfile.alignmentScore ?? 0;
    const nextScore = clampAlignmentScore(prevScore + delta);
    const tier = getAlignmentTier(nextScore);

    let nextPerk: 'champion' | 'villain' | null = myProfile.alignmentPerkApplied || null;
    if (linkedCharacter) {
      const perkSync = syncAlignmentPerkToCharacter(linkedCharacter, nextScore);
      nextPerk = perkSync.updated.coopAlignmentPerk || null;
      if (perkSync.changed) {
        await saveCharacter(perkSync.updated);
        if (perkSync.notice) {
          showToast(perkSync.notice);
        }
      }
    }

    await updateDoc(
      doc(db, 'coopProfiles', user.uid),
      sanitizeForFirestore({
        alignmentScore: nextScore,
        alignmentPerkApplied: nextPerk,
        lastSeenAt: Date.now(),
      })
    );

    if (nextScore !== 100 && nextScore !== -100) {
      showToast(
        `${delta > 0 ? `+${delta} Champion` : `${delta} Villain`} (${reason}) · ${tier.label} (${nextScore > 0 ? `+${nextScore}` : nextScore})`
      );
    }
  };

  // Branching NPC Dialogue & Co-op Trust (Max 10/10 unlocks Master Quest)
  const handleAdjustNpcTrust = async (npcId: string, delta: number, npcName: string) => {
    if (!user || !myProfile || delta === 0) return;
    const currentMap = { ...(myProfile.npcTrust || {}) };
    const prev = currentMap[npcId] ?? 0;
    const next = Math.max(-4, Math.min(10, prev + delta));
    currentMap[npcId] = next;

    await updateDoc(
      doc(db, 'coopProfiles', user.uid),
      sanitizeForFirestore({
        npcTrust: currentMap,
        lastSeenAt: Date.now(),
      })
    );

    if (prev < 10 && next >= 10) {
      showToast(`FULL TRUST (10/10) with ${npcName}! Deeper Master Quest unlocked!`);
    } else {
      showToast(`${npcName} Trust ${delta > 0 ? `+${delta}` : delta} (${next}/10)`);
    }
  };

  const handleMarkTrustQuestDone = async (questId: string) => {
    if (!user || !myProfile) return;
    const prev = myProfile.completedTrustQuests || [];
    if (prev.includes(questId)) return;
    await updateDoc(
      doc(db, 'coopProfiles', user.uid),
      sanitizeForFirestore({
        completedTrustQuests: [...prev, questId],
        lastSeenAt: Date.now(),
      })
    );
  };

  // Launch Shared Co-op Party Combat directly from a Living Region Encounter or Master Quest
  const handleLaunchPartyBattleFromRegion = async (
    enemyId: string,
    meta?: { encounterId?: string; trustQuestId?: string }
  ) => {
    if (!myParty || !myProfile) return;
    const template = getCoopEnemyById(enemyId);
    if (!template) {
      showToast('Could not locate enemy encounter data.');
      return;
    }
    const members = Object.values(myParty.members || {});
    const scaled = scaleEnemyForCoopParty(template, Math.max(1, members.length));
    const initRolls: LiveDiceRollEvent[] = [];

    const turnOrder: CoopActiveBattle['turnOrder'] = members.map((m, idx) => {
      const dexMod = Math.floor(((m.stats?.dex || 10) - 10) / 2);
      const die = 1 + Math.floor(Math.random() * 20);
      const total = die + dexMod;
      initRolls.push({
        id: `init-reg-p-${Date.now()}-${idx}`,
        rollerSide: 'player',
        rollerUid: m.uid,
        rollerName: `${m.username} (${m.characterName})`,
        rollerAvatar: m.avatarUrl,
        actionLabel: 'Initiative Roll (d20 + DEX)',
        sides: 20,
        dieValue: die,
        modifier: dexMod,
        total,
        outcome: die === 20 ? 'CRIT' : die === 1 ? 'FUMBLE' : 'PASS',
        damageOrEffect: `Initiative ${total}`,
        timestamp: Date.now() + idx,
      });
      return {
        id: m.uid,
        kind: 'player' as const,
        name: `${m.username} (${m.characterName})`,
        initiative: total,
      };
    });

    const enemyInitDie = 1 + Math.floor(Math.random() * 20);
    const enemyInitMod = Math.max(1, Math.floor(scaled.attackBonus / 2));
    const enemyInitTotal = enemyInitDie + enemyInitMod;
    initRolls.push({
      id: `init-reg-e-${Date.now()}`,
      rollerSide: 'enemy',
      rollerName: scaled.name,
      actionLabel: 'Enemy Initiative (d20)',
      sides: 20,
      dieValue: enemyInitDie,
      modifier: enemyInitMod,
      total: enemyInitTotal,
      outcome: enemyInitDie === 20 ? 'CRIT' : 'PASS',
      damageOrEffect: `Initiative ${enemyInitTotal}`,
      timestamp: Date.now() + members.length + 1,
    });
    turnOrder.push({
      id: scaled.id,
      kind: 'enemy',
      name: scaled.name,
      initiative: enemyInitTotal,
    });
    turnOrder.sort((a, b) => b.initiative - a.initiative);

    const battle: CoopActiveBattle = {
      id: `cb-reg-${Date.now()}`,
      enemyId: scaled.id,
      enemyName: scaled.name,
      enemyTitle: scaled.title,
      enemyRegion: scaled.regionId,
      enemyPortrait: '',
      enemyHp: scaled.hp,
      enemyMaxHp: scaled.hp,
      enemyAc: scaled.ac,
      enemyShield: scaled.hp >= 180 ? Math.round(scaled.hp * 0.1) : 0,
      enemyAttackBonus: scaled.attackBonus,
      enemyDamageDice: scaled.damageDice,
      enemySpecialName: scaled.specialName,
      enemySpecialDesc: `${scaled.specialName} (${scaled.specialType} damage)`,
      enemySpecialDamageDice: scaled.specialDice,
      enemyXpReward: scaled.xpReward,
      enemyBpXpReward: scaled.bpXpReward,
      enemyGoldReward: scaled.goldReward,
      enemyLootItem: scaled.lootItemName || '',
      round: 1,
      turnIndex: 0,
      turnOrder,
      status: 'active',
      rewardClaimedByUids: [],
      sourceEncounterId: meta?.encounterId,
      sourceTrustQuestId: meta?.trustQuestId,
      enemyStunned: false,
      log: [
        {
          id: `blog-reg-${Date.now()}`,
          tone: 'system' as const,
          text: `${scaled.name} (${scaled.hp} HP · AC ${scaled.ac}) engages your Co-op squad! Initiative rolled live.`,
          timestamp: Date.now(),
        },
      ],
    };

    await handleUpdateParty({
      status: 'combat',
      activeBattle: battle,
      diceFeed: [...initRolls, ...(myParty.diceFeed || [])].slice(0, 24),
    });
    setActiveTab('adventure');
    showToast(`Launched shared Co-op Party Combat against ${scaled.name}!`);
  };

  const handleOpenRegionHub = (regionId: SoloRegionId) => {
    setSelectedHubRegion(regionId);
    setActiveTab('regions');
  };

  // Dedicated Full-Screen Standalone Shell (matches SoloPlayMode)
  if (!isReadyForCoop) {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col bg-[#020812] text-[#f0e6d2] overflow-y-auto">
        <div className="fixed inset-0 pointer-events-none z-0">
          <img
            src={COOP_BACKDROP}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#010711]/90 via-[#030b17]/88 to-[#01060d]/96" />
        </div>
        <div className="relative z-10 max-w-4xl w-full mx-auto px-4 py-6 my-auto">
          <CoopProfileGate
            user={user}
            authLoading={authLoading}
            profile={myProfile}
            profileLoading={profileLoading}
            activeBan={activeBan}
            characters={ownedCharacters}
            unclaimedCharacters={unclaimedCharacters}
            onGoogleSignIn={loginWithGoogle}
            onSignOut={logout}
            onClaimCharacter={handleClaimCharacter}
            onSaveProfile={handleSaveProfile}
            onExit={onExit}
          />
        </div>
      </div>
    );
  }

  const myVfxPreset = getProfileVfxPreset(myProfile?.profileVfx);

  return (
    <div
      id="section-coop-multiplayer"
      className="fixed inset-0 z-[60] flex flex-col bg-[#020812] text-[#f0e6d2] overflow-hidden"
    >
      {/* Full-Screen Standalone Runeterra Co-op Backdrop */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <img
          src={COOP_BACKDROP}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#010711]/92 via-[#030b17]/88 to-[#01060d]/97" />
      </div>

      {/* DEDICATED STANDALONE CO-OP LAUNCHER HUD BAR */}
      <header className="relative z-20 bg-[#020a16]/96 border-b border-[#0ac8b9]/55 shadow-[0_6px_28px_rgba(0,0,0,0.88)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Hidden 3-Click Emblem + Player VFX Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleEmblemClick}
              aria-label="Adventures in Runeterra Emblem"
              className="shrink-0 p-0.5 rounded-lg hover:scale-105 transition-transform cursor-pointer"
            >
              <img
                src="/assets/aistudio/Gemini_Generated_Image_s4neh7s4neh7s4ne-removebg-preview_6476a650.png"
                alt="Adventures in Runeterra"
                className="h-9 w-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2.5 text-left group cursor-pointer min-w-0"
              title="Click to edit Username, Avatar & Profile VFX"
            >
              <ProfileAvatarVfx
                src={myProfile?.avatarUrl}
                name={myProfile?.username || 'P'}
                vfxId={myProfile?.profileVfx}
                sizeClass="w-10 h-10 text-sm"
                showOnlineDot
                isOnline
              />
              <div className="min-w-0">
                <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#0ac8b9] leading-none">
                  Runeterra Online Co-op · Early Access
                </div>
                <div className={`font-display font-bold text-sm sm:text-base truncate mt-0.5 ${myVfxPreset.nameGlowClass}`}>
                  {myProfile?.username}{' '}
                  <span className="text-[11px] font-mono text-[#facc15] font-normal">
                    · {linkedCharacter?.name} (Lv.{linkedCharacter?.level || 1})
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Center / Right Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('worldmap')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'worldmap'
                  ? 'bg-[#0c2d3b] text-[#0ac8b9] border border-[#0ac8b9] shadow-[0_0_12px_rgba(10,200,185,0.28)]'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-[#0ac8b9]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>World Map</span>
              {incomingTrades.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-[#facc15] text-[#010a13] font-mono text-[10px]">
                  {incomingTrades.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedHubRegion(myProfile?.mapRegionId || myParty?.currentRegionId || 'piltover');
                setActiveTab('regions');
              }}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'regions'
                  ? 'bg-[#241908] text-[#facc15] border border-[#c89b3c] shadow-[0_0_12px_rgba(200,155,60,0.28)]'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-[#c89b3c]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#facc15]" />
              <span>Living Regions</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('adventure')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'adventure'
                  ? 'bg-[#0d2d3b] text-[#0ac8b9] border border-[#0ac8b9]'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-[#c89b3c]'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{myParty ? 'Party & Story' : '10-Ch. Story'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pvp')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'pvp'
                  ? 'bg-red-950/80 text-red-200 border border-red-400'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-red-500/80'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-red-400" />
              <span>PvP</span>
              {myPvpAlertCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-red-500 text-white font-mono text-[10px]">
                  {myPvpAlertCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('worldboss')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'worldboss'
                  ? 'bg-purple-950/80 text-purple-200 border border-purple-400'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-purple-400'
              }`}
            >
              <Skull className="w-3.5 h-3.5 text-purple-300" />
              <span>4h Boss</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'events'
                  ? 'bg-amber-950/85 text-amber-200 border border-amber-400'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-amber-400'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span>EVENTS</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('guild')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'guild'
                  ? 'bg-[#1a1808] text-[#facc15] border border-[#facc15]'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-[#facc15]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-[#facc15]" />
              <span>Guild</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('tavern')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'tavern'
                  ? 'bg-[#261a08] text-[#facc15] border border-[#c89b3c]'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-[#c89b3c]'
              }`}
            >
              <Beer className="w-3.5 h-3.5" />
              <span>Tavern</span>
              {incomingInvites.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-[#0ac8b9] text-[#010a13] font-mono text-[10px]">
                  {incomingInvites.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('trailers')}
              className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'trailers'
                  ? 'bg-[#121633] text-indigo-200 border border-indigo-400'
                  : 'bg-[#040c18] text-[#cbd5e1] border border-[#1e3550] hover:border-indigo-400'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-indigo-300" />
              <span>Trailers</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'bg-[#0f223d] text-white border border-[#0ac8b9]'
                  : 'bg-[#040c18] text-[#a0b0c8] border border-[#1e3550] hover:text-white'
              }`}
            >
              <UserCog className="w-3.5 h-3.5" />
              <span>Profile</span>
            </button>

            {/* Admin Console strictly visible ONLY after 3-click emblem Admin Code */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-violet-950 text-violet-200 border border-violet-400'
                    : 'bg-[#120922] text-violet-300 border border-violet-700/70 hover:border-violet-400'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}

            {/* Compact Alignment Meter */}
            <div className="hidden 2xl:block">
              <CoopAlignmentMeter
                score={myProfile?.alignmentScore ?? 0}
                perkApplied={linkedCharacter?.coopAlignmentPerk || myProfile?.alignmentPerkApplied}
                compact
              />
            </div>

            <button
              type="button"
              onClick={() => setHelpModalOpen(true)}
              title="Help & Contact Admin"
              className="px-2.5 py-2 rounded-lg bg-[#040c18] hover:bg-[#0d2238] border border-[#1e3550] hover:border-[#0ac8b9] text-xs font-semibold text-[#0ac8b9] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              aria-label="Help & Contact Admin"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Help</span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Sign out of Google account"
              className="p-2 rounded-lg bg-[#040c18] hover:bg-red-950/60 border border-[#1e3550] hover:border-red-600/70 text-[#94a3b8] hover:text-red-200 cursor-pointer"
              aria-label="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onExit}
              className="px-2.5 py-2 rounded-lg bg-[#040c18] hover:bg-[#102642] border border-[#c89b3c]/70 text-xs font-semibold text-[#f0e6d2] hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#c89b3c]" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* SCROLLABLE FULL-SCREEN CO-OP WORKSPACE */}
      <main className="relative z-10 flex-1 overflow-y-auto">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 sm:py-5 pb-14">
          {activeTab === 'worldmap' && myProfile && linkedCharacter && (
            <CoopWorldMapView
              currentProfile={myProfile}
              linkedCharacter={linkedCharacter}
              allCharacters={characters}
              allProfiles={allProfiles}
              allParties={parties}
              myParty={myParty}
              incomingTrades={incomingTrades}
              guilds={guilds}
              onInspectGuild={(guildId) => {
                setFocusedGuildId(guildId);
                setActiveTab('guild');
              }}
              onUpdateMyMapPosition={handleUpdateMyMapPosition}
              onOfferFightToPlayer={handleOfferFightToPlayer}
              onExploreRegion={handleOpenRegionHub}
              onSaveCharacter={saveCharacter}
              onToast={showToast}
            />
          )}

          {activeTab === 'regions' && myProfile && linkedCharacter && (
            <CoopRegionHubPanel
              regionId={selectedHubRegion}
              currentProfile={myProfile}
              linkedCharacter={linkedCharacter}
              mergedNpcs={mergedNpcs}
              myParty={myParty}
              isAdmin={isAdmin}
              onSelectRegion={(regId) => {
                setSelectedHubRegion(regId);
                const reg = SOLO_REGIONS[regId];
                if (reg) {
                  handleUpdateMyMapPosition(regId, reg.x, reg.y);
                }
              }}
              onAdjustAlignment={handleAdjustAlignment}
              onAdjustNpcTrust={handleAdjustNpcTrust}
              onMarkTrustQuestDone={handleMarkTrustQuestDone}
              onLaunchPartyBattle={myParty ? handleLaunchPartyBattleFromRegion : undefined}
              onSaveCharacter={saveCharacter}
              onAwardBpXp={noopAwardBpXp}
              onToast={showToast}
            />
          )}

          {activeTab === 'adventure' && myProfile && (
            <CoopPartyAdventure
              currentProfile={myProfile}
              linkedCharacter={linkedCharacter}
              openParties={openPublicParties}
              myParty={myParty}
              campaign={activeCampaign}
              mergedNpcs={mergedNpcs}
              isAdmin={isAdmin}
              onCreateParty={handleCreateParty}
              onJoinParty={handleJoinParty}
              onLeaveParty={handleLeaveParty}
              onUpdateParty={handleUpdateParty}
              onSaveCharacter={saveCharacter}
              onAwardBpXp={noopAwardBpXp}
              onAdjustAlignment={handleAdjustAlignment}
              onOpenRegionHub={handleOpenRegionHub}
              onOpenTavern={() => setActiveTab('tavern')}
              onToast={showToast}
            />
          )}

          {activeTab === 'pvp' && myProfile && (
            <CoopPvpArena
              currentProfile={myProfile}
              linkedCharacter={linkedCharacter}
              allCharacters={characters}
              myParty={myParty}
              allParties={parties}
              pvpMatches={pvpMatches}
              onSaveCharacter={saveCharacter}
              onAwardBpXp={noopAwardBpXp}
              onOpenAdventure={() => setActiveTab('adventure')}
              onToast={showToast}
            />
          )}

          {activeTab === 'worldboss' && myProfile && (
            <CoopWorldBossPanel
              currentProfile={myProfile}
              linkedCharacter={linkedCharacter}
              campaign={campaign}
              itemImages={itemImages}
              onSaveCharacter={saveCharacter}
              onAwardBpXp={noopAwardBpXp}
              onToast={showToast}
            />
          )}

          {activeTab === 'tavern' && myProfile && (
            <CoopTavernHub
              currentProfile={myProfile}
              allProfiles={allProfiles}
              messages={tavernMessages}
              incomingInvites={incomingInvites}
              myParty={myParty}
              isAdmin={isAdmin}
              onSendMessage={handleSendTavernMessage}
              onDeleteMessage={async (msgId) => {
                await deleteDoc(doc(db, 'coopTavernChat', msgId));
                showToast('Message removed.');
              }}
              onInvitePlayer={handleInvitePlayer}
              onRespondInvite={handleRespondInvite}
              onJoinPartyById={handleJoinParty}
              onOpenCreateParty={() => setActiveTab('adventure')}
            />
          )}

          {activeTab === 'trailers' && (
            <div className="space-y-3">
              <SeasonTrailersTab />
            </div>
          )}

          {activeTab === 'profile' && myProfile && (
            <CoopProfileGate
              user={user}
              authLoading={false}
              profile={myProfile}
              profileLoading={false}
              activeBan={null}
              characters={ownedCharacters}
              unclaimedCharacters={unclaimedCharacters}
              editMode
              onGoogleSignIn={loginWithGoogle}
              onSignOut={logout}
              onClaimCharacter={handleClaimCharacter}
              onSaveProfile={handleSaveProfile}
              onCancelEdit={() => setActiveTab('worldmap')}
              onExit={onExit}
            />
          )}

          {activeTab === 'events' && (
            <CoopEventsTab
              events={worldEvents}
              isAdmin={isAdmin}
              adminName={myProfile?.username || user?.displayName || 'Runeterra Admin'}
              onJumpToRegion={(regId) => handleOpenRegionHub(regId)}
              onToast={showToast}
            />
          )}

          {activeTab === 'guild' && myProfile && linkedCharacter && (
            <CoopGuildHub
              currentProfile={myProfile}
              linkedCharacter={linkedCharacter}
              allProfiles={allProfiles}
              guilds={guilds}
              isAdmin={isAdmin}
              initialSelectedGuildId={focusedGuildId}
              onSaveCharacter={saveCharacter}
              onToast={showToast}
            />
          )}

          {activeTab === 'admin' && isAdmin && (
            <CoopAdminConsole
              adminLabel={myProfile?.username || user?.displayName || 'Realm Admin'}
              canWriteCloudAdmin={isAdmin && isGoogleAdmin}
              onRequireGoogleAdmin={loginWithGoogle}
              onGrantAdminSandboxResources={handleGrantAdminSandboxResources}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      <HelpSupportModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        onToast={showToast}
      />
    </div>
  );
};
