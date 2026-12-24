import React, { useMemo, useRef, useState } from 'react';
import { deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db, sanitizeForFirestore } from '../../lib/firebase';
import {
  Character,
  CoopGuildBankItem,
  CoopGuildBarMessage,
  CoopGuildDocument,
  CoopGuildNewsPost,
  CoopGuildRole,
  CoopPlayerProfile,
  SoloRegionId,
} from '../../types';
import { SOLO_REGION_LIST, SOLO_REGIONS } from '../../data/soloStoryData';
import { compressAvatarImageFile } from '../../data/coopMultiplayerData';
import {
  Beer,
  Building2,
  Coins,
  Crown,
  Edit3,
  ImagePlus,
  LogOut,
  MapPin,
  Megaphone,
  Package,
  Pin,
  Plus,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Ban,
  ArrowDownToLine,
  ArrowUpFromLine,
} from 'lucide-react';

const WORLD_MAP_IMAGE = '/assets/aistudio/Gemini_Generated_Image_axdvawaxdvawaxdv_e5363bd9.png';
export const GUILD_FOUNDING_COST_GG = 10000;
export const GUILD_MAX_MEMBERS = 50;

interface CoopGuildHubProps {
  currentProfile: CoopPlayerProfile;
  linkedCharacter: Character;
  allProfiles: CoopPlayerProfile[];
  guilds: CoopGuildDocument[];
  isAdmin: boolean;
  initialSelectedGuildId?: string | null;
  onSaveCharacter: (char: Character) => Promise<void>;
  onToast: (msg: string) => void;
}

type GuildSubTab = 'overview' | 'news' | 'bank' | 'bar' | 'roster';

function findClosestRegion(x: number, y: number): SoloRegionId {
  let best: SoloRegionId = 'piltover';
  let bestDist = Infinity;
  for (const reg of SOLO_REGION_LIST) {
    const dx = reg.x - x;
    const dy = reg.y - y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = reg.id;
    }
  }
  return best;
}

export const CoopGuildHub: React.FC<CoopGuildHubProps> = ({
  currentProfile,
  linkedCharacter,
  allProfiles,
  guilds,
  isAdmin,
  initialSelectedGuildId,
  onSaveCharacter,
  onToast,
}) => {
  const myGuild = useMemo(
    () => guilds.find((g) => (g.memberUids || []).includes(currentProfile.uid)) || null,
    [guilds, currentProfile.uid]
  );

  const [browsingGuildId, setBrowsingGuildId] = useState<string | null>(initialSelectedGuildId || null);
  const [subTab, setSubTab] = useState<GuildSubTab>('overview');
  const [busy, setBusy] = useState(false);

  // Founding state
  const [showFounderForm, setShowFounderForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newEmblem, setNewEmblem] = useState<string>('');
  const founderFileRef = useRef<HTMLInputElement>(null);

  // Map HQ Placement state
  const [hqDraft, setHqDraft] = useState<{ x: number; y: number; regionId: SoloRegionId } | null>(null);

  // Branding Editor state (for Owner)
  const [editingPage, setEditingPage] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editRules, setEditRules] = useState('');
  const [editLore, setEditLore] = useState('');
  const [editRecruitNote, setEditRecruitNote] = useState('');
  const [editRecruiting, setEditRecruiting] = useState(true);
  const editEmblemRef = useRef<HTMLInputElement>(null);

  // Guild News composer
  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [newsPinned, setNewsPinned] = useState(false);

  // Guild Bank & Storage controls
  const [goldAmountInput, setGoldAmountInput] = useState('500');
  const [selectedDepositItem, setSelectedDepositItem] = useState('');
  const [adminCustomItemName, setAdminCustomItemName] = useState('');

  // Private Bar chat
  const [barText, setBarText] = useState('');

  // Roster recruitment picker
  const [recruitUid, setRecruitUid] = useState('');

  const activeGuild = useMemo(() => {
    if (browsingGuildId) {
      const found = guilds.find((g) => g.id === browsingGuildId);
      if (found) return found;
    }
    return myGuild;
  }, [browsingGuildId, guilds, myGuild]);

  const charGold = Number(linkedCharacter.wallet?.goldGears || 0);
  const effectiveFoundingCost = isAdmin ? 0 : GUILD_FOUNDING_COST_GG;

  const isMemberOfActive = Boolean(activeGuild && (activeGuild.memberUids || []).includes(currentProfile.uid));
  const myRole: CoopGuildRole | null = activeGuild?.members?.[currentProfile.uid]?.role || null;
  const isOwner = Boolean(activeGuild && activeGuild.ownerUid === currentProfile.uid);
  const isLeaderOrOfficer = isOwner || myRole === 'officer' || isAdmin;

  const handleCompressEmblem = async (file: File, onReady: (dataUrl: string) => void) => {
    try {
      const compressed = await compressAvatarImageFile(file, 200);
      onReady(compressed);
    } catch {
      onToast('Could not process emblem image. Try a PNG or JPG under 5MB.');
    }
  };

  // 1. Found a Permanent Guild (10,000 GG or FREE in Admin Testing Mode)
  const handleFoundGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (myGuild) {
      onToast(`You are already in ${myGuild.name}. Leave your current guild first.`);
      return;
    }
    const trimmedName = newName.trim();
    const trimmedTag = newTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (trimmedName.length < 3) {
      onToast('Guild Name must be at least 3 characters.');
      return;
    }
    if (!isAdmin && charGold < GUILD_FOUNDING_COST_GG) {
      onToast(`Founding a permanent Guild costs ${GUILD_FOUNDING_COST_GG.toLocaleString()} Golden Gears (you have ${charGold.toLocaleString()} GG).`);
      return;
    }

    setBusy(true);
    try {
      if (effectiveFoundingCost > 0) {
        const nextChar: Character = {
          ...linkedCharacter,
          wallet: { ...linkedCharacter.wallet, goldGears: charGold - effectiveFoundingCost },
          ledger: [
            {
              id: `guild-found-${Date.now()}`,
              currency: 'goldGears' as const,
              amount: effectiveFoundingCost,
              direction: 'spend' as const,
              note: `Founded Permanent Guild: ${trimmedName}`,
              date: new Date().toISOString().slice(0, 10),
            },
            ...(linkedCharacter.ledger || []),
          ].slice(0, 80),
          updatedAt: new Date().toISOString(),
        };
        await onSaveCharacter(nextChar);
      }

      const guildId = `guild-${Date.now()}`;
      const now = Date.now();
      const guildDoc: CoopGuildDocument = {
        id: guildId,
        name: trimmedName,
        tag: trimmedTag || trimmedName.slice(0, 4).toUpperCase(),
        emblemUrl: newEmblem || undefined,
        description:
          newDesc.trim() ||
          `A newly chartered Runeterra Guild founded by ${currentProfile.username}.`,
        rules: '1. Respect fellow guildmates.\n2. Share spoils fairly in the Guild Bank.\n3. Defend our banner across Runeterra.',
        lore: `Chartered by ${linkedCharacter.name} to carve a permanent legacy across the realms.`,
        recruitmentNote: 'Open to adventurers of all levels seeking co-op raids, trade, and camaraderie.',
        recruiting: true,
        ownerUid: currentProfile.uid,
        ownerName: currentProfile.username,
        maxMembers: GUILD_MAX_MEMBERS,
        memberUids: [currentProfile.uid],
        members: {
          [currentProfile.uid]: {
            uid: currentProfile.uid,
            username: currentProfile.username,
            avatarUrl: currentProfile.avatarUrl,
            profileVfx: currentProfile.profileVfx,
            characterName: linkedCharacter.name,
            characterLevel: linkedCharacter.level || 1,
            role: 'owner',
            joinedAt: now,
          },
        },
        bannedUids: [],
        hqRegionId: 'piltover',
        hqX: 52,
        hqY: 54,
        hqPlaced: false,
        bankGold: 0,
        bankItems: [],
        newsPosts: [
          {
            id: `news-${now}`,
            title: `${trimmedName} Chartered!`,
            body: `Welcome to the official Homestead & Private Bar of ${trimmedName}. Place our HQ on the World Map and invite up to 50 champions!`,
            pinned: true,
            authorUid: currentProfile.uid,
            authorName: currentProfile.username,
            createdAt: now,
          },
        ],
        barMessages: [
          {
            id: `bar-${now}`,
            uid: currentProfile.uid,
            username: currentProfile.username,
            avatarUrl: currentProfile.avatarUrl,
            role: 'owner',
            text: `First round is on the house! Welcome to ${trimmedName}'s Private Bar.`,
            createdAt: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'coopGuilds', guildId), sanitizeForFirestore(guildDoc));
      setBrowsingGuildId(guildId);
      setShowFounderForm(false);
      setNewName('');
      setNewTag('');
      setNewDesc('');
      setNewEmblem('');
      setHqDraft({ x: 52, y: 54, regionId: 'piltover' });
      onToast(
        isAdmin
          ? `[Admin Testing Mode] Founded "${trimmedName}" for 0 GG! Now click the World Map to permanently place your Guild HQ.`
          : `Founded "${trimmedName}" (-10,000 GG)! Now click anywhere on the Runeterra Map to permanently place your Guild HQ.`
      );
    } catch (err: any) {
      onToast(err?.message || 'Failed to create guild.');
    } finally {
      setBusy(false);
    }
  };

  // 2. Confirm Permanent Map HQ Placement
  const handleConfirmHqPlacement = async () => {
    if (!activeGuild || !hqDraft || (!isOwner && !isAdmin) || busy) return;
    setBusy(true);
    try {
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({
          hqX: Math.round(hqDraft.x * 10) / 10,
          hqY: Math.round(hqDraft.y * 10) / 10,
          hqRegionId: hqDraft.regionId,
          hqPlaced: true,
          updatedAt: Date.now(),
        })
      );
      setHqDraft(null);
      const regName = SOLO_REGIONS[hqDraft.regionId]?.name || hqDraft.regionId;
      onToast(`${activeGuild.name} HQ permanently established near ${regName}! Now visible on the Co-op World Map.`);
    } catch (err: any) {
      onToast(err?.message || 'Could not place Guild HQ.');
    } finally {
      setBusy(false);
    }
  };

  // 3. Join Open Guild / Leave Guild
  const handleJoinGuild = async (guild: CoopGuildDocument) => {
    if (busy) return;
    if (myGuild) {
      onToast(`You already belong to ${myGuild.name}. Leave it before joining another guild.`);
      return;
    }
    if ((guild.bannedUids || []).includes(currentProfile.uid)) {
      onToast('You are banned from joining this guild.');
      return;
    }
    if ((guild.memberUids || []).length >= (guild.maxMembers || GUILD_MAX_MEMBERS)) {
      onToast(`This guild has reached its ${GUILD_MAX_MEMBERS}-member cap.`);
      return;
    }
    setBusy(true);
    try {
      const nextUids = Array.from(new Set([...(guild.memberUids || []), currentProfile.uid]));
      const nextMembers = {
        ...(guild.members || {}),
        [currentProfile.uid]: {
          uid: currentProfile.uid,
          username: currentProfile.username,
          avatarUrl: currentProfile.avatarUrl,
          profileVfx: currentProfile.profileVfx,
          characterName: linkedCharacter.name,
          characterLevel: linkedCharacter.level || 1,
          role: 'member' as CoopGuildRole,
          joinedAt: Date.now(),
        },
      };
      await updateDoc(
        doc(db, 'coopGuilds', guild.id),
        sanitizeForFirestore({ memberUids: nextUids, members: nextMembers, updatedAt: Date.now() })
      );
      setBrowsingGuildId(guild.id);
      onToast(`Joined ${guild.name}! Welcome to the Homestead & Private Bar.`);
    } catch (err: any) {
      onToast(err?.message || 'Failed to join guild.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveGuild = async () => {
    if (!activeGuild || !isMemberOfActive || isOwner || busy) return;
    setBusy(true);
    try {
      const nextUids = (activeGuild.memberUids || []).filter((id) => id !== currentProfile.uid);
      const nextMembers = { ...(activeGuild.members || {}) };
      delete nextMembers[currentProfile.uid];
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({ memberUids: nextUids, members: nextMembers, updatedAt: Date.now() })
      );
      setBrowsingGuildId(null);
      onToast(`You left ${activeGuild.name}.`);
    } catch (err: any) {
      onToast(err?.message || 'Failed to leave guild.');
    } finally {
      setBusy(false);
    }
  };

  // 4. Admin Delete Any Guild
  const handleAdminDeleteGuild = async (guild: CoopGuildDocument) => {
    if (!isAdmin || busy) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'coopGuilds', guild.id));
      if (browsingGuildId === guild.id) setBrowsingGuildId(null);
      onToast(`[Admin] Permanently deleted guild "${guild.name}".`);
    } catch (err: any) {
      onToast(err?.message || 'Failed to delete guild.');
    } finally {
      setBusy(false);
    }
  };

  // 5. Save Owner Page Branding & Emblem
  const openBrandingEditor = () => {
    if (!activeGuild) return;
    setEditDesc(activeGuild.description || '');
    setEditRules(activeGuild.rules || '');
    setEditLore(activeGuild.lore || '');
    setEditRecruitNote(activeGuild.recruitmentNote || '');
    setEditRecruiting(Boolean(activeGuild.recruiting));
    setEditingPage(true);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGuild || (!isOwner && !isAdmin) || busy) return;
    setBusy(true);
    try {
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({
          description: editDesc.trim(),
          rules: editRules.trim(),
          lore: editLore.trim(),
          recruitmentNote: editRecruitNote.trim(),
          recruiting: editRecruiting,
          updatedAt: Date.now(),
        })
      );
      setEditingPage(false);
      onToast('Saved Guild page description, rules, lore & recruitment settings!');
    } catch (err: any) {
      onToast(err?.message || 'Failed to save guild page.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateGuildEmblem = async (file: File) => {
    if (!activeGuild || (!isOwner && !isAdmin)) return;
    await handleCompressEmblem(file, async (dataUrl) => {
      try {
        await updateDoc(
          doc(db, 'coopGuilds', activeGuild.id),
          sanitizeForFirestore({ emblemUrl: dataUrl, updatedAt: Date.now() })
        );
        onToast('Updated Guild Emblem icon!');
      } catch (err: any) {
        onToast(err?.message || 'Could not update emblem.');
      }
    });
  };

  // 6. Post Guild News
  const handlePostNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGuild || !isLeaderOrOfficer || !newsTitle.trim() || !newsBody.trim() || busy) return;
    setBusy(true);
    try {
      const post: CoopGuildNewsPost = {
        id: `gn-${Date.now()}`,
        title: newsTitle.trim(),
        body: newsBody.trim(),
        pinned: newsPinned,
        authorUid: currentProfile.uid,
        authorName: currentProfile.username,
        createdAt: Date.now(),
      };
      const nextPosts = [post, ...(activeGuild.newsPosts || [])].slice(0, 25);
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({ newsPosts: nextPosts, updatedAt: Date.now() })
      );
      setNewsTitle('');
      setNewsBody('');
      setNewsPinned(false);
      onToast('Posted announcement to Guild News!');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNews = async (postId: string) => {
    if (!activeGuild || !isLeaderOrOfficer) return;
    const nextPosts = (activeGuild.newsPosts || []).filter((p) => p.id !== postId);
    await updateDoc(
      doc(db, 'coopGuilds', activeGuild.id),
      sanitizeForFirestore({ newsPosts: nextPosts, updatedAt: Date.now() })
    );
    onToast('Deleted guild news post.');
  };

  // 7. Guild Bank (Golden Gears) & Shared Storage (Items)
  const handleBankGold = async (mode: 'deposit' | 'withdraw') => {
    if (!activeGuild || (!isMemberOfActive && !isAdmin) || busy) return;
    const amt = Math.max(0, Math.floor(Number(goldAmountInput) || 0));
    if (amt <= 0) {
      onToast('Enter a valid Golden Gears amount.');
      return;
    }
    if (mode === 'deposit' && !isAdmin && charGold < amt) {
      onToast(`You only have ${charGold.toLocaleString()} GG in your purse.`);
      return;
    }
    if (mode === 'withdraw' && (activeGuild.bankGold || 0) < amt) {
      onToast(`Guild Bank only holds ${(activeGuild.bankGold || 0).toLocaleString()} GG.`);
      return;
    }

    setBusy(true);
    try {
      const nextBankGold =
        mode === 'deposit'
          ? (activeGuild.bankGold || 0) + amt
          : Math.max(0, (activeGuild.bankGold || 0) - amt);

      if (!(mode === 'deposit' && isAdmin)) {
        const nextCharGold = mode === 'deposit' ? Math.max(0, charGold - amt) : charGold + amt;
        await onSaveCharacter({
          ...linkedCharacter,
          wallet: { ...linkedCharacter.wallet, goldGears: nextCharGold },
          ledger: [
            {
              id: `gbank-${Date.now()}`,
              currency: 'goldGears' as const,
              amount: amt,
              direction: (mode === 'deposit' ? 'spend' : 'earn') as 'spend' | 'earn',
              note: `[Guild Bank · ${activeGuild.name}] ${mode === 'deposit' ? 'Deposited' : 'Withdrew'} ${amt} GG`,
              date: new Date().toISOString().slice(0, 10),
            },
            ...(linkedCharacter.ledger || []),
          ].slice(0, 80),
          updatedAt: new Date().toISOString(),
        });
      }

      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({ bankGold: nextBankGold, updatedAt: Date.now() })
      );
      onToast(
        mode === 'deposit'
          ? isAdmin
            ? `[Admin Sandbox] Funded Guild Bank with +${amt.toLocaleString()} GG (0 GG deducted)!`
            : `Deposited ${amt.toLocaleString()} GG into ${activeGuild.name} Bank!`
          : `Withdrew ${amt.toLocaleString()} GG from ${activeGuild.name} Bank!`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDepositItem = async (itemName: string, fromAdminSandbox = false) => {
    if (!activeGuild || (!isMemberOfActive && !isAdmin) || !itemName.trim() || busy) return;
    if ((activeGuild.bankItems || []).length >= 60) {
      onToast('Guild Storage is full (60/60 items). Withdraw items to make space.');
      return;
    }
    setBusy(true);
    try {
      if (!fromAdminSandbox) {
        const inv = [...(linkedCharacter.inventory || [])];
        const idx = inv.indexOf(itemName);
        if (idx === -1) {
          onToast('Item not found in your inventory.');
          setBusy(false);
          return;
        }
        inv.splice(idx, 1);
        await onSaveCharacter({
          ...linkedCharacter,
          inventory: inv,
          updatedAt: new Date().toISOString(),
        });
      }

      const entry: CoopGuildBankItem = {
        id: `gitem-${Date.now()}`,
        name: itemName.trim(),
        depositedByUid: currentProfile.uid,
        depositedByName: currentProfile.username,
        depositedAt: Date.now(),
      };
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({
          bankItems: [entry, ...(activeGuild.bankItems || [])].slice(0, 60),
          updatedAt: Date.now(),
        })
      );
      setSelectedDepositItem('');
      setAdminCustomItemName('');
      onToast(`Stored "${entry.name}" in Guild Storage!`);
    } finally {
      setBusy(false);
    }
  };

  const handleWithdrawItem = async (item: CoopGuildBankItem) => {
    if (!activeGuild || (!isMemberOfActive && !isAdmin) || busy) return;
    setBusy(true);
    try {
      const remaining = (activeGuild.bankItems || []).filter((i) => i.id !== item.id);
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({ bankItems: remaining, updatedAt: Date.now() })
      );
      await onSaveCharacter({
        ...linkedCharacter,
        inventory: [...(linkedCharacter.inventory || []), item.name],
        updatedAt: new Date().toISOString(),
      });
      onToast(`Claimed "${item.name}" from Guild Storage into your inventory!`);
    } finally {
      setBusy(false);
    }
  };

  // 8. Homestead & Private Bar Live Chat
  const handleSendBarMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGuild || (!isMemberOfActive && !isAdmin) || !barText.trim() || busy) return;
    setBusy(true);
    try {
      const msg: CoopGuildBarMessage = {
        id: `bar-${Date.now()}`,
        uid: currentProfile.uid,
        username: currentProfile.username,
        avatarUrl: currentProfile.avatarUrl,
        role: myRole || (isAdmin ? 'owner' : 'member'),
        text: barText.trim(),
        createdAt: Date.now(),
      };
      const nextMsgs = [...(activeGuild.barMessages || []), msg].slice(-40);
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({ barMessages: nextMsgs, updatedAt: Date.now() })
      );
      setBarText('');
    } finally {
      setBusy(false);
    }
  };

  // 9. Roster & Leadership (Recruit, Promote/Demote, Kick, Ban/Unban)
  const handleRecruitPlayer = async () => {
    if (!activeGuild || !isLeaderOrOfficer || !recruitUid || busy) return;
    const target = allProfiles.find((p) => p.uid === recruitUid);
    if (!target) return;
    if ((activeGuild.memberUids || []).length >= (activeGuild.maxMembers || GUILD_MAX_MEMBERS)) {
      onToast(`Guild is at maximum capacity (${GUILD_MAX_MEMBERS} members).`);
      return;
    }
    if ((activeGuild.memberUids || []).includes(target.uid)) {
      onToast(`${target.username} is already in this guild.`);
      return;
    }
    setBusy(true);
    try {
      const nextUids = [...(activeGuild.memberUids || []), target.uid];
      const nextBanned = (activeGuild.bannedUids || []).filter((id) => id !== target.uid);
      const nextMembers = {
        ...(activeGuild.members || {}),
        [target.uid]: {
          uid: target.uid,
          username: target.username,
          avatarUrl: target.avatarUrl,
          profileVfx: target.profileVfx,
          characterName: target.characterName || 'Adventurer',
          characterLevel: target.characterLevel || 1,
          role: 'member' as CoopGuildRole,
          joinedAt: Date.now(),
        },
      };
      await updateDoc(
        doc(db, 'coopGuilds', activeGuild.id),
        sanitizeForFirestore({
          memberUids: nextUids,
          members: nextMembers,
          bannedUids: nextBanned,
          updatedAt: Date.now(),
        })
      );
      setRecruitUid('');
      onToast(`Recruited ${target.username} into ${activeGuild.name}!`);
    } finally {
      setBusy(false);
    }
  };

  const handleSetMemberRole = async (uid: string, role: CoopGuildRole) => {
    if (!activeGuild || (!isOwner && !isAdmin) || uid === activeGuild.ownerUid) return;
    const target = activeGuild.members?.[uid];
    if (!target) return;
    await updateDoc(
      doc(db, 'coopGuilds', activeGuild.id),
      sanitizeForFirestore({
        members: { ...activeGuild.members, [uid]: { ...target, role } },
        updatedAt: Date.now(),
      })
    );
    onToast(`Updated ${target.username} to ${role.toUpperCase()}.`);
  };

  const handleKickOrBanMember = async (uid: string, ban: boolean) => {
    if (!activeGuild || !isLeaderOrOfficer || uid === activeGuild.ownerUid) return;
    const target = activeGuild.members?.[uid];
    const nextUids = (activeGuild.memberUids || []).filter((id) => id !== uid);
    const nextMembers = { ...(activeGuild.members || {}) };
    delete nextMembers[uid];
    const nextBanned = ban
      ? Array.from(new Set([...(activeGuild.bannedUids || []), uid]))
      : activeGuild.bannedUids || [];
    await updateDoc(
      doc(db, 'coopGuilds', activeGuild.id),
      sanitizeForFirestore({
        memberUids: nextUids,
        members: nextMembers,
        bannedUids: nextBanned,
        updatedAt: Date.now(),
      })
    );
    onToast(ban ? `Banned ${target?.username || 'member'} from ${activeGuild.name}.` : `Removed ${target?.username || 'member'} from ${activeGuild.name}.`);
  };

  const handleUnbanUid = async (uid: string) => {
    if (!activeGuild || !isLeaderOrOfficer) return;
    const nextBanned = (activeGuild.bannedUids || []).filter((id) => id !== uid);
    await updateDoc(
      doc(db, 'coopGuilds', activeGuild.id),
      sanitizeForFirestore({ bannedUids: nextBanned, updatedAt: Date.now() })
    );
    onToast('Lifted guild ban.');
  };

  const recruitableProfiles = useMemo(() => {
    if (!activeGuild) return [];
    const currentSet = new Set(activeGuild.memberUids || []);
    return allProfiles.filter((p) => !currentSet.has(p.uid));
  }, [allProfiles, activeGuild]);

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <section className="hextech-panel p-5 border-[#c89b3c]/75 bg-gradient-to-r from-[#061224] via-[#0d1c35] to-[#1a1308] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#facc15] flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Permanent Runeterra Guilds · Up to {GUILD_MAX_MEMBERS} Members · Custom Map HQ</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f0e6d2]">
            Guild Halls &amp; Homesteads
          </h2>
          <p className="text-xs text-[#cbd5e1] max-w-2xl">
            Charter a permanent Guild for 10,000 Golden Gears, plant your Headquarters anywhere on the World Map, customize your emblem &amp; lore, share a Guild Bank, and gather in your Private Bar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-[#040c18] border border-[#c89b3c]/60 text-xs font-mono text-[#facc15] flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5" />
            <span>{charGold.toLocaleString()} GG</span>
          </span>
          {activeGuild && (
            <button
              type="button"
              onClick={() => setBrowsingGuildId(null)}
              className="px-3 py-2 rounded-lg bg-[#091428] hover:bg-[#102642] border border-[#1e3550] text-xs font-bold text-[#cbd5e1] cursor-pointer"
            >
              All Guilds ({guilds.length})
            </button>
          )}
          {!myGuild && (
            <button
              type="button"
              onClick={() => setShowFounderForm((prev) => !prev)}
              className="hextech-btn-gold px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {isAdmin ? 'Found Guild (FREE — Admin)' : `Found Guild (${GUILD_FOUNDING_COST_GG.toLocaleString()} GG)`}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Found a Guild Charter Form */}
      {showFounderForm && !myGuild && (
        <form
          onSubmit={handleFoundGuild}
          className="hextech-panel p-5 border-2 border-[#c89b3c] bg-[#071122]/95 space-y-4 animate-fade-in"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#785a28]/50 pb-3">
            <h3 className="font-display text-lg font-bold text-[#facc15] flex items-center gap-2">
              <Crown className="w-5 h-5" /> Charter a Permanent Guild
            </h3>
            <span className="text-xs font-mono text-[#0ac8b9]">
              {isAdmin
                ? 'Admin Testing Mode: Cost Bypassed (0 GG)'
                : `Permanent Charter Cost: ${GUILD_FOUNDING_COST_GG.toLocaleString()} GG`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block md:col-span-2">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Guild Name *</span>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Order of the Golden Gear, Dawnblade Vanguard..."
                maxLength={42}
                required
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-sm text-[#f0e6d2]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Guild Tag (2-5 chars)</span>
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value.toUpperCase().slice(0, 5))}
                placeholder="HEX"
                maxLength={5}
                className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-sm font-mono uppercase text-[#facc15]"
              />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-xl border-2 border-[#c89b3c] bg-[#030914] overflow-hidden flex items-center justify-center shrink-0">
              {newEmblem ? (
                <img src={newEmblem} alt="Guild Emblem" className="w-full h-full object-cover" />
              ) : (
                <Shield className="w-7 h-7 text-[#c89b3c]/70" />
              )}
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="text-xs font-semibold text-[#f0e6d2]">Custom Guild Emblem Icon (Optional)</div>
              <input
                ref={founderFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleCompressEmblem(file, setNewEmblem);
                }}
              />
              <button
                type="button"
                onClick={() => founderFileRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-[#09172a] hover:bg-[#102642] border border-[#0ac8b9]/70 text-xs text-[#0ac8b9] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{newEmblem ? 'Change Emblem' : 'Upload Guild Icon'}</span>
              </button>
            </div>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Guild Manifesto / Description</span>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Tell Runeterra who your guild is and what adventures you pursue..."
              className="w-full px-3 py-2 rounded-lg bg-[#040b16] border border-[#1e3550] text-xs text-[#f0e6d2]"
            />
          </label>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFounderForm(false)}
              className="px-4 py-2 rounded-lg bg-[#040c18] border border-[#1e3550] text-xs text-[#a0b0c8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || (!isAdmin && charGold < GUILD_FOUNDING_COST_GG)}
              className="hextech-btn-gold px-5 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-45"
            >
              {busy
                ? 'Chartering...'
                : isAdmin
                  ? 'Purchase Guild (0 GG · Admin)'
                  : `Purchase Permanent Guild (${GUILD_FOUNDING_COST_GG.toLocaleString()} GG)`}
            </button>
          </div>
        </form>
      )}

      {/* PERMANENT HQ MAP PLACEMENT OVERLAY (When newly founded or owner is placing HQ) */}
      {activeGuild && (isOwner || isAdmin) && (!activeGuild.hqPlaced || hqDraft) && (
        <section className="hextech-panel p-5 border-2 border-[#0ac8b9] bg-[#04111f]/95 space-y-3 shadow-[0_0_32px_rgba(10,200,185,0.22)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#0ac8b9] flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>Permanent Guild HQ Placement · Click Anywhere on Runeterra</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                Choose Where to Build {activeGuild.name}&rsquo;s Headquarters
              </h3>
            </div>
            {hqDraft && (
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmHqPlacement}
                className="hextech-btn-play px-4 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {busy ? 'Building HQ...' : `Confirm HQ Near ${SOLO_REGIONS[hqDraft.regionId]?.name || hqDraft.regionId}`}
              </button>
            )}
          </div>

          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
              const y = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
              setHqDraft({ x, y, regionId: findClosestRegion(x, y) });
            }}
            className="relative w-full h-[320px] sm:h-[400px] rounded-xl overflow-hidden border-2 border-[#c89b3c]/75 cursor-crosshair select-none"
          >
            <img
              src={WORLD_MAP_IMAGE}
              alt="Select Guild HQ location on Runeterra World Map"
              className="w-full h-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0 bg-[#020812]/25 pointer-events-none" />

            {/* Existing Placed Guild HQs */}
            {guilds
              .filter((g) => g.hqPlaced && g.id !== activeGuild.id)
              .map((g) => (
                <div
                  key={g.id}
                  style={{ left: `${g.hqX}%`, top: `${g.hqY}%`, transform: 'translate(-50%, -50%)' }}
                  className="absolute pointer-events-none px-1.5 py-0.5 rounded bg-[#020812]/80 border border-[#785a28] text-[9px] font-mono text-[#cbd5e1]"
                >
                  [{g.tag}]
                </div>
              ))}

            {/* New HQ Pin Preview */}
            {hqDraft && (
              <div
                style={{ left: `${hqDraft.x}%`, top: `${hqDraft.y}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute z-20 flex flex-col items-center pointer-events-none"
              >
                <div className="w-10 h-10 rounded-xl border-2 border-[#0ac8b9] bg-[#04111f] shadow-[0_0_24px_rgba(10,200,185,0.9)] overflow-hidden flex items-center justify-center animate-pulse">
                  {activeGuild.emblemUrl ? (
                    <img src={activeGuild.emblemUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-5 h-5 text-[#facc15]" />
                  )}
                </div>
                <span className="mt-1 px-2 py-0.5 rounded bg-[#020812]/95 border border-[#0ac8b9] text-[10px] font-display font-bold text-[#facc15] whitespace-nowrap">
                  [{activeGuild.tag}] {activeGuild.name} HQ
                </span>
              </div>
            )}
          </div>
          <p className="text-[11px] text-[#94a3b8]">
            Click anywhere on the map to move your HQ pin, then press &ldquo;Confirm HQ&rdquo; to permanently anchor your Guild Hall onto the live Co-op World Map.
          </p>
        </section>
      )}

      {/* ACTIVE GUILD DASHBOARD */}
      {activeGuild ? (
        <section className="hextech-panel border-[#c89b3c]/75 overflow-hidden">
          {/* Guild Header */}
          <div className="p-5 bg-gradient-to-r from-[#050e1c] via-[#0b1b30] to-[#120e1e] border-b border-[#1e3550] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 border-[#c89b3c] bg-[#020812] overflow-hidden flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(200,155,60,0.3)]">
                {activeGuild.emblemUrl ? (
                  <img src={activeGuild.emblemUrl} alt={activeGuild.name} className="w-full h-full object-cover" />
                ) : (
                  <Shield className="w-9 h-9 text-[#c89b3c]" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#231908] border border-[#c89b3c] text-[11px] font-mono font-bold text-[#facc15]">
                    [{activeGuild.tag}]
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#f0e6d2]">
                    {activeGuild.name}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                      activeGuild.recruiting
                        ? 'bg-emerald-950/80 border-emerald-500/70 text-emerald-200'
                        : 'bg-slate-900 border-slate-600 text-slate-300'
                    }`}
                  >
                    {activeGuild.recruiting ? 'Recruiting' : 'Invite Only'}
                  </span>
                </div>
                <div className="text-xs font-mono text-[#94a3b8] mt-1 flex flex-wrap items-center gap-3">
                  <span>Founder: {activeGuild.ownerName}</span>
                  <span>
                    Members: {(activeGuild.memberUids || []).length}/{activeGuild.maxMembers || GUILD_MAX_MEMBERS}
                  </span>
                  <span>
                    HQ: {activeGuild.hqPlaced ? `${SOLO_REGIONS[activeGuild.hqRegionId]?.name || activeGuild.hqRegionId} (${activeGuild.hqX}%, ${activeGuild.hqY}%)` : 'Unplaced'}
                  </span>
                  <span className="text-[#facc15]">Bank: {(activeGuild.bankGold || 0).toLocaleString()} GG</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isMemberOfActive && !myGuild && activeGuild.recruiting && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleJoinGuild(activeGuild)}
                  className="hextech-btn-play px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Join Guild
                </button>
              )}
              {isMemberOfActive && !isOwner && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLeaveGuild}
                  className="px-3 py-2 rounded-lg bg-[#091428] hover:bg-red-950/60 border border-[#1e3550] hover:border-red-500 text-xs text-[#cbd5e1] hover:text-red-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Leave Guild
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAdminDeleteGuild(activeGuild)}
                  className="px-3 py-2 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-500 text-xs font-bold text-red-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Guild (Admin)
                </button>
              )}
            </div>
          </div>

          {/* Guild Sub-Tabs */}
          <div className="px-4 py-2.5 bg-[#040c18] border-b border-[#1e3550] flex flex-wrap items-center gap-2">
            {(
              [
                ['overview', 'Overview & Lore', Building2],
                ['news', `Guild News (${(activeGuild.newsPosts || []).length})`, Megaphone],
                ['bank', 'Bank & Storage', Package],
                ['bar', 'Homestead & Private Bar', Beer],
                ['roster', `Roster (${(activeGuild.memberUids || []).length}/${activeGuild.maxMembers || 50})`, Users],
              ] as Array<[GuildSubTab, string, React.ElementType]>
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  subTab === id
                    ? 'bg-[#0c273b] text-[#0ac8b9] border border-[#0ac8b9]'
                    : 'bg-[#071120] text-[#cbd5e1] border border-[#1e3550] hover:border-[#c89b3c]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* SUB-TAB 1: OVERVIEW & BRANDING */}
          {subTab === 'overview' && (
            <div className="p-5 bg-[#040b16] space-y-5">
              {(isOwner || isAdmin) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e3550]">
                  <span className="text-xs font-mono text-[#0ac8b9]">
                    Guild Founder Customization Controls
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={editEmblemRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpdateGuildEmblem(f);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => editEmblemRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-[#09172a] border border-[#0ac8b9]/70 text-xs font-semibold text-[#0ac8b9] flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" /> Upload Guild Icon
                    </button>
                    {!activeGuild.hqPlaced && (
                      <button
                        type="button"
                        onClick={() => setHqDraft({ x: activeGuild.hqX || 52, y: activeGuild.hqY || 54, regionId: activeGuild.hqRegionId || 'piltover' })}
                        className="px-3 py-1.5 rounded-lg bg-[#1d270a] border border-[#facc15]/70 text-xs font-semibold text-[#facc15] flex items-center gap-1.5 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" /> Place Map HQ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openBrandingEditor}
                      className="px-3 py-1.5 rounded-lg bg-[#231908] border border-[#c89b3c] text-xs font-semibold text-[#facc15] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Guild Page
                    </button>
                  </div>
                </div>
              )}

              {editingPage ? (
                <form onSubmit={handleSaveBranding} className="space-y-3 p-4 rounded-xl bg-[#071224] border border-[#c89b3c]/70">
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">About Our Guild</span>
                    <textarea
                      rows={3}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Guild Lore &amp; Identity</span>
                    <textarea
                      rows={3}
                      value={editLore}
                      onChange={(e) => setEditLore(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Guild Rules &amp; Code</span>
                    <textarea
                      rows={3}
                      value={editRules}
                      onChange={(e) => setEditRules(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-mono text-[#a0b0c8] uppercase">Recruitment Details</span>
                    <textarea
                      rows={2}
                      value={editRecruitNote}
                      onChange={(e) => setEditRecruitNote(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#e2e8f0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editRecruiting}
                      onChange={(e) => setEditRecruiting(e.target.checked)}
                    />
                    <span>Open Recruitment (allow players to join directly from the Guild Hall browser)</span>
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingPage(false)}
                      className="px-3 py-1.5 rounded bg-[#040c18] border border-[#1e3550] text-xs text-[#94a3b8] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="hextech-btn-gold px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Save Guild Page
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#071224] border border-[#1e3550] space-y-2">
                    <h4 className="font-display text-sm font-bold text-[#facc15] uppercase tracking-wider">
                      What This Guild Is About
                    </h4>
                    <p className="text-xs text-[#e2e8f0] leading-relaxed whitespace-pre-wrap">
                      {activeGuild.description}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071224] border border-[#1e3550] space-y-2">
                    <h4 className="font-display text-sm font-bold text-[#0ac8b9] uppercase tracking-wider">
                      Guild Lore &amp; Banner
                    </h4>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-wrap">
                      {activeGuild.lore}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071224] border border-[#1e3550] space-y-2">
                    <h4 className="font-display text-sm font-bold text-amber-300 uppercase tracking-wider">
                      Guild Rules
                    </h4>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-wrap">
                      {activeGuild.rules}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071224] border border-[#1e3550] space-y-2">
                    <h4 className="font-display text-sm font-bold text-emerald-300 uppercase tracking-wider">
                      Recruitment Details
                    </h4>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-wrap">
                      {activeGuild.recruitmentNote}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: GUILD NEWS BULLETIN BOARD */}
          {subTab === 'news' && (
            <div className="p-5 bg-[#040b16] space-y-4">
              {isLeaderOrOfficer && (
                <form onSubmit={handlePostNews} className="p-4 rounded-xl bg-[#071224] border border-[#c89b3c]/60 space-y-3">
                  <div className="text-xs font-display font-bold text-[#facc15] flex items-center gap-1.5">
                    <Megaphone className="w-4 h-4" /> Post Guild Announcement or Plan
                  </div>
                  <input
                    type="text"
                    value={newsTitle}
                    onChange={(e) => setNewsTitle(e.target.value)}
                    placeholder="Announcement headline..."
                    className="w-full px-3 py-2 rounded bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    required
                  />
                  <textarea
                    rows={2}
                    value={newsBody}
                    onChange={(e) => setNewsBody(e.target.value)}
                    placeholder="Share raid schedules, guild goals, promotions, or upcoming plans..."
                    className="w-full px-3 py-2 rounded bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    required
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs text-[#cbd5e1] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newsPinned}
                        onChange={(e) => setNewsPinned(e.target.checked)}
                      />
                      <span>Pin to top of Guild News</span>
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="hextech-btn-gold px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Publish News Post
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {[...(activeGuild.newsPosts || [])]
                  .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAt - a.createdAt)
                  .map((post) => (
                    <article
                      key={post.id}
                      className={`p-4 rounded-xl border space-y-1.5 ${
                        post.pinned
                          ? 'bg-[#171206] border-[#c89b3c]/85'
                          : 'bg-[#071224] border-[#1e3550]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-[#f0e6d2] flex items-center gap-1.5">
                          {post.pinned && <Pin className="w-3.5 h-3.5 text-[#facc15]" />}
                          <span>{post.title}</span>
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-[#94a3b8]">
                          <span>
                            {post.authorName} · {new Date(post.createdAt).toLocaleDateString()}
                          </span>
                          {isLeaderOrOfficer && (
                            <button
                              type="button"
                              onClick={() => handleDeleteNews(post.id)}
                              className="text-red-400 hover:text-red-200 cursor-pointer"
                              aria-label="Delete news post"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-wrap">{post.body}</p>
                    </article>
                  ))}
                {(activeGuild.newsPosts || []).length === 0 && (
                  <p className="text-xs text-[#94a3b8] text-center py-6">No guild news posted yet.</p>
                )}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: SHARED GUILD BANK & STORAGE */}
          {subTab === 'bank' && (
            <div className="p-5 bg-[#040b16] space-y-5">
              {!isMemberOfActive && !isAdmin ? (
                <div className="p-6 rounded-xl bg-[#071224] border border-[#1e3550] text-center text-xs text-[#94a3b8]">
                  Only guild members can deposit into or withdraw from the Shared Guild Bank &amp; Storage.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Shared Treasury */}
                  <div className="p-4 rounded-xl bg-[#071224] border border-[#c89b3c]/70 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-[#c89b3c]">Shared Guild Treasury</div>
                        <div className="font-display text-2xl font-bold text-[#facc15] flex items-center gap-2 mt-0.5">
                          <Coins className="w-6 h-6" />
                          <span>{(activeGuild.bankGold || 0).toLocaleString()} GG</span>
                        </div>
                      </div>
                      <div className="text-right text-[11px] font-mono text-[#94a3b8]">
                        <div>Your Purse:</div>
                        <div className="text-[#f0e6d2] font-bold">{charGold.toLocaleString()} GG</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        value={goldAmountInput}
                        onChange={(e) => setGoldAmountInput(e.target.value)}
                        className="w-32 px-3 py-2 rounded-lg bg-[#030914] border border-[#1e3550] text-xs font-mono text-[#facc15]"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleBankGold('deposit')}
                        className="px-3.5 py-2 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-400 text-xs font-bold text-emerald-100 flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        <span>{isAdmin ? 'Deposit (Admin Free)' : 'Deposit GG'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleBankGold('withdraw')}
                        className="px-3.5 py-2 rounded-lg bg-[#1d1908] hover:bg-[#30280c] border border-[#c89b3c] text-xs font-bold text-[#facc15] flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowUpFromLine className="w-3.5 h-3.5" /> Withdraw GG
                      </button>
                    </div>
                  </div>

                  {/* Shared Item Vault */}
                  <div className="p-4 rounded-xl bg-[#071224] border border-[#0ac8b9]/65 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-base font-bold text-[#0ac8b9] flex items-center gap-1.5">
                        <Package className="w-4 h-4" /> Shared Gear &amp; Item Vault ({(activeGuild.bankItems || []).length}/60)
                      </h4>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <select
                        value={selectedDepositItem}
                        onChange={(e) => setSelectedDepositItem(e.target.value)}
                        className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                      >
                        <option value="">Select item from your inventory...</option>
                        {(linkedCharacter.inventory || []).map((item, idx) => (
                          <option key={`${item}-${idx}`} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedDepositItem || busy}
                        onClick={() => handleDepositItem(selectedDepositItem, false)}
                        className="px-3 py-2 rounded-lg bg-[#0c273b] hover:bg-[#133b59] border border-[#0ac8b9] text-xs font-bold text-[#0ac8b9] disabled:opacity-40 cursor-pointer"
                      >
                        Deposit Item
                      </button>
                    </div>

                    {isAdmin && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={adminCustomItemName}
                          onChange={(e) => setAdminCustomItemName(e.target.value)}
                          placeholder="Admin Sandbox: Spawn & deposit test gear..."
                          className="flex-1 px-3 py-1.5 rounded bg-[#0c0820] border border-violet-500/60 text-xs text-violet-100"
                        />
                        <button
                          type="button"
                          disabled={!adminCustomItemName.trim() || busy}
                          onClick={() => handleDepositItem(adminCustomItemName, true)}
                          className="px-3 py-1.5 rounded bg-violet-950 border border-violet-400 text-xs font-bold text-violet-200 cursor-pointer disabled:opacity-40"
                        >
                          Spawn Item
                        </button>
                      </div>
                    )}

                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {(activeGuild.bankItems || []).length === 0 ? (
                        <p className="text-xs text-[#94a3b8] py-4 text-center">
                          No shared items stored in the vault yet.
                        </p>
                      ) : (
                        (activeGuild.bankItems || []).map((item) => (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-lg bg-[#030914] border border-[#1e3550] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#f0e6d2] truncate">{item.name}</div>
                              <div className="text-[10px] font-mono text-[#94a3b8]">
                                Stored by {item.depositedByName}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleWithdrawItem(item)}
                              className="px-2.5 py-1 rounded bg-[#142516] hover:bg-[#1e3a21] border border-emerald-500/70 text-[11px] font-bold text-emerald-200 shrink-0 cursor-pointer"
                            >
                              Claim
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 4: HOMESTEAD & PRIVATE BAR CHAT */}
          {subTab === 'bar' && (
            <div className="p-5 bg-[#040b16] space-y-4">
              {!isMemberOfActive && !isAdmin ? (
                <div className="p-6 rounded-xl bg-[#071224] border border-[#1e3550] text-center text-xs text-[#94a3b8]">
                  The Homestead &amp; Private Bar is exclusive to members of {activeGuild.name}.
                </div>
              ) : (
                <div className="rounded-xl border border-[#c89b3c]/70 bg-gradient-to-b from-[#150e08] via-[#071120] to-[#040a14] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#785a28]/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#facc15] font-display font-bold text-sm">
                      <Beer className="w-4 h-4" />
                      <span>{activeGuild.name} — Homestead &amp; Private Bar</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#94a3b8]">
                      Members-Only Lounge · Last 40 messages
                    </span>
                  </div>

                  <div className="p-4 h-72 overflow-y-auto space-y-2.5">
                    {(activeGuild.barMessages || []).map((msg) => (
                      <div key={msg.id} className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-full border border-[#c89b3c] bg-[#020812] overflow-hidden flex items-center justify-center text-xs font-bold text-[#c89b3c] shrink-0">
                          {msg.avatarUrl ? (
                            <img src={msg.avatarUrl} alt={msg.username} className="w-full h-full object-cover" />
                          ) : (
                            msg.username.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1 rounded-lg bg-[#081529]/90 border border-[#1e3550] px-3 py-2">
                          <div className="flex items-center gap-2 text-[10px] font-mono">
                            <span className="font-bold text-[#f0e6d2]">{msg.username}</span>
                            <span
                              className={`uppercase px-1.5 py-0.2 rounded ${
                                msg.role === 'owner'
                                  ? 'bg-amber-950 text-[#facc15]'
                                  : msg.role === 'officer'
                                    ? 'bg-cyan-950 text-[#0ac8b9]'
                                    : 'bg-slate-900 text-slate-400'
                              }`}
                            >
                              {msg.role}
                            </span>
                            <span className="text-[#64748b] ml-auto">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs text-[#e2e8f0] mt-1 break-words">{msg.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSendBarMessage}
                    className="p-3 border-t border-[#1e3550] bg-[#030914] flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={barText}
                      onChange={(e) => setBarText(e.target.value)}
                      placeholder={`Speak in ${activeGuild.name}'s Private Bar...`}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#071224] border border-[#1e3550] text-xs text-[#f0e6d2]"
                    />
                    <button
                      type="submit"
                      disabled={!barText.trim() || busy}
                      className="hextech-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Send className="w-3.5 h-3.5" /> Send
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 5: ROSTER & LEADERSHIP (UP TO 50 MEMBERS) */}
          {subTab === 'roster' && (
            <div className="p-5 bg-[#040b16] space-y-4">
              {isLeaderOrOfficer && (
                <div className="p-4 rounded-xl bg-[#071224] border border-[#0ac8b9]/60 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#0ac8b9] flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4" /> Recruit Player:
                  </span>
                  <select
                    value={recruitUid}
                    onChange={(e) => setRecruitUid(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#030914] border border-[#1e3550] text-xs text-[#f0e6d2]"
                  >
                    <option value="">Select a Runeterra adventurer...</option>
                    {recruitableProfiles.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.username} — {p.characterName || 'Hero'} (Lv.{p.characterLevel || 1})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!recruitUid || busy}
                    onClick={handleRecruitPlayer}
                    className="hextech-btn-play px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    Add to Guild
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.values(activeGuild.members || {})
                  .sort((a, b) => {
                    const order = { owner: 0, officer: 1, member: 2 };
                    return order[a.role] - order[b.role] || a.joinedAt - b.joinedAt;
                  })
                  .map((member) => (
                    <div
                      key={member.uid}
                      className="p-3.5 rounded-xl bg-[#071224] border border-[#1e3550] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full border border-[#c89b3c] bg-[#020812] overflow-hidden flex items-center justify-center text-xs font-bold text-[#c89b3c] shrink-0">
                          {member.avatarUrl ? (
                            <img src={member.avatarUrl} alt={member.username} className="w-full h-full object-cover" />
                          ) : (
                            member.username.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-xs text-[#f0e6d2] truncate">
                              {member.username}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase ${
                                member.role === 'owner'
                                  ? 'bg-amber-950 text-[#facc15] border border-amber-500/60'
                                  : member.role === 'officer'
                                    ? 'bg-cyan-950 text-[#0ac8b9] border border-cyan-500/60'
                                    : 'bg-slate-900 text-slate-400'
                              }`}
                            >
                              {member.role}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                            {member.characterName} · Lv.{member.characterLevel}
                          </div>
                        </div>
                      </div>

                      {isLeaderOrOfficer && member.uid !== activeGuild.ownerUid && (
                        <div className="flex items-center gap-1 shrink-0">
                          {(isOwner || isAdmin) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSetMemberRole(member.uid, member.role === 'officer' ? 'member' : 'officer')
                              }
                              title={member.role === 'officer' ? 'Demote to Member' : 'Promote to Officer'}
                              className="p-1.5 rounded bg-[#09172a] hover:bg-[#132c4f] border border-[#0ac8b9]/60 text-[#0ac8b9] cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleKickOrBanMember(member.uid, false)}
                            title="Remove from Guild"
                            className="p-1.5 rounded bg-[#1d1409] hover:bg-[#33220f] border border-amber-500/60 text-amber-300 cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKickOrBanMember(member.uid, true)}
                            title="Ban from Guild"
                            className="p-1.5 rounded bg-red-950/80 hover:bg-red-900 border border-red-500/70 text-red-200 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>

              {isLeaderOrOfficer && (activeGuild.bannedUids || []).length > 0 && (
                <div className="p-3.5 rounded-xl bg-red-950/25 border border-red-900/60 space-y-2">
                  <div className="text-xs font-mono font-bold text-red-300">
                    Banned Users ({activeGuild.bannedUids.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeGuild.bannedUids.map((bUid) => {
                      const prof = allProfiles.find((p) => p.uid === bUid);
                      return (
                        <button
                          key={bUid}
                          type="button"
                          onClick={() => handleUnbanUid(bUid)}
                          className="px-2.5 py-1 rounded bg-red-950/80 border border-red-500/60 text-[11px] font-mono text-red-200 hover:bg-red-900 cursor-pointer"
                        >
                          {prof?.username || bUid.slice(0, 8)} · Click to Unban
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        /* GUILD BROWSER DIRECTORY */
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#f0e6d2] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#facc15]" /> Chartered Runeterra Guilds ({guilds.length})
            </h3>
          </div>

          {guilds.length === 0 ? (
            <div className="hextech-panel p-8 text-center space-y-2 border-[#1e3550]">
              <Building2 className="w-9 h-9 text-[#c89b3c] mx-auto opacity-80" />
              <h4 className="font-display text-lg font-bold text-[#f0e6d2]">No Guilds Founded Yet</h4>
              <p className="text-xs text-[#94a3b8] max-w-md mx-auto">
                Be the first champion to charter a permanent Runeterra Guild (10,000 GG) and plant your Headquarters on the World Map!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {guilds.map((g) => {
                const count = (g.memberUids || []).length;
                const isBanned = (g.bannedUids || []).includes(currentProfile.uid);
                return (
                  <div
                    key={g.id}
                    className="hextech-panel p-4 border-[#1e3550] hover:border-[#c89b3c]/80 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl border border-[#c89b3c] bg-[#020812] overflow-hidden flex items-center justify-center shrink-0">
                          {g.emblemUrl ? (
                            <img src={g.emblemUrl} alt={g.name} className="w-full h-full object-cover" />
                          ) : (
                            <Shield className="w-6 h-6 text-[#c89b3c]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold text-[#facc15]">[{g.tag}]</span>
                            <h4 className="font-display font-bold text-sm text-[#f0e6d2] truncate">{g.name}</h4>
                          </div>
                          <div className="text-[11px] font-mono text-[#94a3b8]">
                            {count}/{g.maxMembers || 50} Members · HQ: {SOLO_REGIONS[g.hqRegionId]?.name || g.hqRegionId}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#cbd5e1] line-clamp-2">{g.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e3550]">
                      <button
                        type="button"
                        onClick={() => setBrowsingGuildId(g.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#09172a] hover:bg-[#102642] border border-[#0ac8b9]/60 text-xs font-bold text-[#0ac8b9] cursor-pointer"
                      >
                        Inspect Guild
                      </button>

                      <div className="flex items-center gap-1.5">
                        {!myGuild && g.recruiting && !isBanned && count < (g.maxMembers || 50) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleJoinGuild(g)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-400 text-xs font-bold text-emerald-100 cursor-pointer"
                          >
                            Join
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAdminDeleteGuild(g)}
                            className="p-1.5 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-500/70 text-red-200 cursor-pointer"
                            title="Delete Guild (Admin)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
