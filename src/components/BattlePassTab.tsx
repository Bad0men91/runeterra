import React, { useMemo, useRef, useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import {
  BattlePassRarity,
  BattlePassRewardCategory,
  BattlePassTier,
  Character,
  EquippedArmor,
  EquippedWeapon,
  LedgerTransaction,
  Spell,
  StoredAnimal,
  StoredVehicle,
} from '../types';
import { DEFAULT_BATTLE_PASS_STATE } from '../data/battlePassData';
import { compressImageFileToDataUrl } from '../utils/imageUpload';
import {
  Award,
  Check,
  Crown,
  Edit3,
  Eye,
  Flame,
  Gift,
  Grid,
  Image as ImageIcon,
  LayoutList,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Upload,
  X,
  Zap,
} from 'lucide-react';

const RARITY_STYLES: Record<
  BattlePassRarity,
  {
    border: string;
    glow: string;
    badge: string;
    headerGrad: string;
    accentText: string;
    ribbon: string;
  }
> = {
  Rare: {
    border: 'border-cyan-400/70',
    glow: 'shadow-[0_0_20px_rgba(10,200,185,0.22)]',
    badge: 'bg-cyan-950/90 text-cyan-200 border-cyan-400/60',
    headerGrad: 'from-cyan-950/85 via-[#091428] to-[#010a13]',
    accentText: 'text-[#0ac8b9]',
    ribbon: 'from-cyan-500 to-sky-400',
  },
  Epic: {
    border: 'border-fuchsia-400/75',
    glow: 'shadow-[0_0_22px_rgba(192,132,252,0.28)]',
    badge: 'bg-purple-950/90 text-fuchsia-200 border-fuchsia-400/60',
    headerGrad: 'from-purple-950/85 via-[#130f2b] to-[#010a13]',
    accentText: 'text-fuchsia-300',
    ribbon: 'from-purple-500 to-fuchsia-400',
  },
  Legendary: {
    border: 'border-[#c89b3c]',
    glow: 'shadow-[0_0_24px_rgba(200,155,60,0.34)]',
    badge: 'bg-amber-950/90 text-amber-200 border-[#c89b3c]',
    headerGrad: 'from-amber-950/80 via-[#1b1407] to-[#010a13]',
    accentText: 'text-[#facc15]',
    ribbon: 'from-amber-500 via-yellow-300 to-[#c89b3c]',
  },
  Mythic: {
    border: 'border-rose-400/90',
    glow: 'shadow-[0_0_28px_rgba(251,113,133,0.38)]',
    badge: 'bg-gradient-to-r from-rose-950 via-purple-950 to-amber-950 text-rose-100 border-rose-400/80',
    headerGrad: 'from-rose-950/85 via-[#1d0b24] to-[#010a13]',
    accentText: 'text-rose-300',
    ribbon: 'from-rose-500 via-amber-300 to-cyan-400',
  },
};

const CATEGORY_META: Record<
  BattlePassRewardCategory,
  { label: string; emoji: string; chipClass: string }
> = {
  weapon: { label: 'Weapon', emoji: '⚔️', chipClass: 'text-orange-300 border-orange-500/50 bg-orange-950/40' },
  armor: { label: 'Armor', emoji: '🛡️', chipClass: 'text-sky-300 border-sky-500/50 bg-sky-950/40' },
  item: { label: 'Relic / Item', emoji: '🧭', chipClass: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/40' },
  spell: { label: 'Spell', emoji: '⚡', chipClass: 'text-purple-300 border-purple-500/50 bg-purple-950/40' },
  consumable: { label: 'Food / Elixir', emoji: '🍖', chipClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/40' },
  currency: { label: 'Currency', emoji: '💰', chipClass: 'text-amber-300 border-amber-500/50 bg-amber-950/40' },
  mount: { label: 'Mount', emoji: '🦅', chipClass: 'text-yellow-200 border-yellow-400/50 bg-yellow-950/40' },
  pet: { label: 'Companion Pet', emoji: '🐾', chipClass: 'text-pink-300 border-pink-500/50 bg-pink-950/40' },
};

const ALL_CATEGORIES: BattlePassRewardCategory[] = [
  'weapon',
  'armor',
  'item',
  'spell',
  'consumable',
  'currency',
  'mount',
  'pet',
];

const ALL_RARITIES: BattlePassRarity[] = ['Rare', 'Epic', 'Legendary', 'Mythic'];

export const BattlePassTab: React.FC = () => {
  const {
    battlePass,
    saveBattlePass,
    awardBattlePassXp,
    characters,
    saveCharacter,
    saveCompendiumItem,
    itemImages,
    saveItemImage,
    deleteItemImage,
    dmUnlocked,
    setShowDmModal,
    setActiveSection,
    triggerBurst,
    triggerUiFlash,
    showToast,
  } = useCampaign();

  const [selectedCharId, setSelectedCharId] = useState<string>(() => characters[0]?.id || '');
  const [viewMode, setViewMode] = useState<'track' | 'grid'>('track');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BattlePassRewardCategory>('all');
  const [previewTier, setPreviewTier] = useState<BattlePassTier | null>(null);

  // Admin editor state
  const [adminMode, setAdminMode] = useState(false);
  const [editingTier, setEditingTier] = useState<BattlePassTier | null>(null);
  const [isNewTier, setIsNewTier] = useState(false);
  const [editingSeasonHeader, setEditingSeasonHeader] = useState(false);
  const [seasonTitleDraft, setSeasonTitleDraft] = useState(battlePass.seasonName);
  const [seasonSubtitleDraft, setSeasonSubtitleDraft] = useState(battlePass.subtitle);
  const [seasonXpDraft, setSeasonXpDraft] = useState(String(battlePass.totalXp));
  const [customXpAmount, setCustomXpAmount] = useState('100');
  const [customXpReason, setCustomXpReason] = useState('DM Milestone Honor');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteTierId, setConfirmDeleteTierId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);

  const activeChar: Character | undefined = useMemo(
    () => characters.find((c) => c.id === selectedCharId) || characters[0],
    [characters, selectedCharId]
  );

  const sortedTiers = useMemo(
    () => [...(battlePass.tiers || [])].sort((a, b) => a.xpRequired - b.xpRequired),
    [battlePass.tiers]
  );

  const filteredTiers = useMemo(
    () =>
      categoryFilter === 'all'
        ? sortedTiers
        : sortedTiers.filter((t) => t.rewardCategory === categoryFilter),
    [sortedTiers, categoryFilter]
  );

  const effectiveXp = useMemo(() => {
    if (
      activeChar &&
      battlePass.characterXp &&
      typeof battlePass.characterXp[activeChar.id] === 'number'
    ) {
      return Math.max(0, battlePass.characterXp[activeChar.id]);
    }
    return Math.max(0, battlePass.totalXp || 0);
  }, [activeChar, battlePass.characterXp, battlePass.totalXp]);

  const unlockedCount = useMemo(
    () => sortedTiers.filter((t) => effectiveXp >= t.xpRequired).length,
    [sortedTiers, effectiveXp]
  );

  const maxXp = sortedTiers[sortedTiers.length - 1]?.xpRequired || 1000;
  const overallProgressPct = Math.min(100, Math.round((effectiveXp / Math.max(1, maxXp)) * 100));
  const nextLockedTier = sortedTiers.find((t) => effectiveXp < t.xpRequired);

  const claimedByActiveCharCount = useMemo(() => {
    if (!activeChar) return 0;
    return sortedTiers.filter((t) => Boolean(t.claimedBy?.[activeChar.id])).length;
  }, [sortedTiers, activeChar]);

  const claimableCount = useMemo(() => {
    if (!activeChar) return 0;
    return sortedTiers.filter(
      (t) => effectiveXp >= t.xpRequired && !t.claimedBy?.[activeChar.id]
    ).length;
  }, [sortedTiers, effectiveXp, activeChar]);

  const getTierImage = (tier: BattlePassTier): string | undefined => {
    const key = tier.customImageKey || `bp_tier_${tier.id}`;
    return itemImages[key];
  };

  // Deliver claimed reward directly into the selected character's sheet & mark claimed in Firestore
  const handleClaimTier = async (tier: BattlePassTier, e: React.MouseEvent) => {
    if (!activeChar) {
      showToast('Create a champion in the Characters tab before claiming Battle Pass rewards.');
      return;
    }
    if (effectiveXp < tier.xpRequired) {
      showToast(`Unlock Tier ${tier.tierNumber} at ${tier.xpRequired} XP first!`);
      return;
    }
    if (tier.claimedBy?.[activeChar.id]) {
      showToast(`${activeChar.name} has already claimed ${tier.rewardName}.`);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const updatedChar: Character = {
      ...activeChar,
      inventory: [...(activeChar.inventory || [])],
      equippedWeapons: [...(activeChar.equippedWeapons || [])],
      equippedArmor: [...(activeChar.equippedArmor || [])],
      knownSpells: [...(activeChar.knownSpells || [])],
      wallet: { ...(activeChar.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }) },
      ledger: [...(activeChar.ledger || [])],
      storedAnimals: [...(activeChar.storedAnimals || [])],
      storedVehicles: [...(activeChar.storedVehicles || [])],
    };

    const exclusiveTag = `[S1 Pass Exclusive] ${tier.rewardName}`;

    if (tier.rewardCategory === 'weapon') {
      const newWeapon: EquippedWeapon = {
        name: tier.rewardName,
        category: 'Season 1 Exclusive Weapon',
        damageDice: tier.rewardStats?.damageDice || '1d10+2',
        damageType: tier.rewardStats?.damageType || 'slashing',
        keyAbility: 'str',
        finesse: true,
        properties: tier.mechanics || tier.description,
        proficient: true,
      };
      updatedChar.equippedWeapons = [newWeapon, ...updatedChar.equippedWeapons];
      if (!updatedChar.inventory.includes(exclusiveTag)) {
        updatedChar.inventory.push(`${exclusiveTag} (${newWeapon.damageDice})`);
      }
    } else if (tier.rewardCategory === 'armor') {
      const newArmor: EquippedArmor = {
        name: tier.rewardName,
        armorType: tier.rewardStats?.armorType || 'Medium',
        baseAc: Number(tier.rewardStats?.baseAc) || 16,
        dexCap: tier.rewardStats?.armorType === 'Heavy' ? 0 : tier.rewardStats?.armorType === 'Light' ? null : 2,
        description: `${tier.mechanics || ''} ${tier.description}`.trim(),
      };
      updatedChar.equippedArmor = [newArmor, ...updatedChar.equippedArmor];
      if (!updatedChar.inventory.includes(exclusiveTag)) {
        updatedChar.inventory.push(`${exclusiveTag} (AC ${newArmor.baseAc})`);
      }
    } else if (tier.rewardCategory === 'spell') {
      if (!updatedChar.knownSpells.includes(tier.rewardName)) {
        updatedChar.knownSpells.push(tier.rewardName);
      }
      const exclusiveSpell: Spell = {
        id: `bp_spell_${tier.id}`,
        name: tier.rewardName,
        level: Number(tier.rewardStats?.spellLevel) || 3,
        manaCost: Number(tier.rewardStats?.manaCost) || 8,
        channelTime: '1 Action',
        vulnerability: 'None (Season 1 Exclusive)',
        school: tier.rewardStats?.spellSchool || 'Hextech',
        range: '60 ft',
        duration: 'Instantaneous',
        classes: 'All Champions (Season 1 Pass Exclusive)',
        desc: `${tier.description}${tier.mechanics ? ` — ${tier.mechanics}` : ''}`,
      };
      await saveCompendiumItem('spells', exclusiveSpell);
    } else if (tier.rewardCategory === 'currency') {
      const gg = Number(tier.rewardStats?.goldGears) || 0;
      const ss = Number(tier.rewardStats?.silverSerpents) || 0;
      const hc = Number(tier.rewardStats?.hexCrystals) || 0;
      const newTxs: LedgerTransaction[] = [];
      if (gg > 0) {
        updatedChar.wallet.goldGears = (updatedChar.wallet.goldGears || 0) + gg;
        newTxs.push({
          id: `bp-gg-${Date.now()}`,
          currency: 'goldGears',
          amount: gg,
          direction: 'earn',
          note: `Season 1 Battle Pass Tier ${tier.tierNumber}: ${tier.rewardName}`,
          date: today,
        });
      }
      if (ss > 0) {
        updatedChar.wallet.silverSerpents = (updatedChar.wallet.silverSerpents || 0) + ss;
        newTxs.push({
          id: `bp-ss-${Date.now() + 1}`,
          currency: 'silverSerpents',
          amount: ss,
          direction: 'earn',
          note: `Season 1 Battle Pass Tier ${tier.tierNumber}: ${tier.rewardName}`,
          date: today,
        });
      }
      if (hc > 0) {
        updatedChar.wallet.hexCrystals = (updatedChar.wallet.hexCrystals || 0) + hc;
        newTxs.push({
          id: `bp-hc-${Date.now() + 2}`,
          currency: 'hexCrystals',
          amount: hc,
          direction: 'earn',
          note: `Season 1 Battle Pass Tier ${tier.tierNumber}: ${tier.rewardName}`,
          date: today,
        });
      }
      updatedChar.ledger = [...newTxs, ...updatedChar.ledger];
    } else if (tier.rewardCategory === 'pet') {
      const pet: StoredAnimal = {
        id: `bp-pet-${tier.id}-${Date.now()}`,
        name: tier.rewardName,
        species: tier.rewardStats?.species || 'Runeterra Companion',
        category: 'pet',
        icon: tier.icon || '🐾',
        status: 'traveling_with_party',
        notes: `${tier.description} ${tier.mechanics || ''}`.trim(),
        acquiredDate: today,
      };
      updatedChar.storedAnimals = [pet, ...(updatedChar.storedAnimals || [])];
      if (updatedChar.home) {
        updatedChar.home = {
          ...updatedChar.home,
          storedAnimals: [pet, ...(updatedChar.home.storedAnimals || [])],
        };
      }
      updatedChar.inventory.push(`${exclusiveTag} (Companion Pet)`);
    } else if (tier.rewardCategory === 'mount') {
      if (tier.rewardStats?.vehicleType) {
        const vehicle: StoredVehicle = {
          id: `bp-veh-${tier.id}-${Date.now()}`,
          name: tier.rewardName,
          type: tier.rewardStats.vehicleType,
          category: tier.rewardStats.vehicleType === 'air' ? 'hoverboard' : 'skimmer',
          icon: tier.icon || '🛸',
          capacity: '1–2 Riders',
          speed: tier.rewardStats.speed || '60 ft',
          condition: 'Pristine',
          status: 'in_use',
          notes: `${tier.description} ${tier.mechanics || ''}`.trim(),
          acquiredDate: today,
        };
        updatedChar.storedVehicles = [vehicle, ...(updatedChar.storedVehicles || [])];
        if (updatedChar.home) {
          updatedChar.home = {
            ...updatedChar.home,
            storedVehicles: [vehicle, ...(updatedChar.home.storedVehicles || [])],
          };
        }
      } else {
        const mount: StoredAnimal = {
          id: `bp-mnt-${tier.id}-${Date.now()}`,
          name: tier.rewardName,
          species: tier.rewardStats?.species || 'Runeterra Mount',
          category: 'mount',
          icon: tier.icon || '🦅',
          status: 'traveling_with_party',
          notes: `${tier.description} ${tier.mechanics || ''}`.trim(),
          acquiredDate: today,
        };
        updatedChar.storedAnimals = [mount, ...(updatedChar.storedAnimals || [])];
        if (updatedChar.home) {
          updatedChar.home = {
            ...updatedChar.home,
            storedAnimals: [mount, ...(updatedChar.home.storedAnimals || [])],
          };
        }
      }
      updatedChar.inventory.push(`${exclusiveTag} (Mount)`);
    } else {
      // Consumable or Relic/Item
      updatedChar.inventory.push(
        `${exclusiveTag}${tier.mechanics ? ` — ${tier.mechanics}` : ''}`
      );
    }

    try {
      await saveCharacter(updatedChar);

      const nextTiers = battlePass.tiers.map((t) =>
        t.id === tier.id
          ? {
              ...t,
              claimedBy: {
                ...(t.claimedBy || {}),
                [activeChar.id]: new Date().toISOString(),
              },
            }
          : t
      );
      await saveBattlePass({ ...battlePass, tiers: nextTiers });

      triggerBurst(e.clientX, e.clientY, {
        count: 26,
        spread: 85,
        colors: ['#0ac8b9', '#facc15', '#c084fc', '#fb7185'],
      });
      triggerUiFlash('levelup', `CLAIMED: ${tier.rewardName.toUpperCase()}`);
      showToast(`🎁 ${tier.rewardName} sent straight to ${activeChar.name}'s character sheet!`);
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not claim reward. Please try again.'}`);
    }
  };

  // Admin: Open modal to edit existing tier or create a brand-new tier
  const openEditTierModal = (tier: BattlePassTier) => {
    setIsNewTier(false);
    setEditingTier({
      ...tier,
      customImageKey: tier.customImageKey || `bp_tier_${tier.id}`,
      rewardStats: { ...(tier.rewardStats || {}) },
    });
  };

  const openAddTierModal = () => {
    const nextNum = sortedTiers.length + 1;
    const lastXp = sortedTiers[sortedTiers.length - 1]?.xpRequired || 0;
    const newId = `s1-tier-custom-${Date.now()}`;
    setIsNewTier(true);
    setEditingTier({
      id: newId,
      tierNumber: nextNum,
      title: `Season 1 Milestone ${nextNum}`,
      xpRequired: lastXp + 500,
      rewardCategory: 'weapon',
      rewardName: 'Custom Hextech Artifact',
      rarity: 'Legendary',
      icon: '✨',
      description: 'Exclusive Season 1 Battle Pass reward crafted by the DM.',
      mechanics: '+2 Attack Bonus · Shop-Locked Exclusive',
      customImageKey: `bp_tier_${newId}`,
      rewardStats: { damageDice: '1d10+2', damageType: 'arcane' },
      claimedBy: {},
    });
  };

  const handleSaveTierDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTier) return;
    const nextTiers = isNewTier
      ? [...battlePass.tiers, editingTier]
      : battlePass.tiers.map((t) => (t.id === editingTier.id ? editingTier : t));
    try {
      await saveBattlePass({ ...battlePass, tiers: nextTiers });
      setEditingTier(null);
      showToast(`✅ Tier "${editingTier.title}" saved and pushed live to all players!`);
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not save tier to cloud.'}`);
    }
  };

  const handleDeleteTier = async (tierId: string) => {
    const target = battlePass.tiers.find((t) => t.id === tierId);
    const nextTiers = battlePass.tiers.filter((t) => t.id !== tierId);
    try {
      await saveBattlePass({ ...battlePass, tiers: nextTiers });
      const imageKey = target?.customImageKey || (target ? `bp_tier_${target.id}` : '');
      if (imageKey && itemImages[imageKey]) {
        await deleteItemImage(imageKey).catch(() => {});
      }
      setConfirmDeleteTierId(null);
      showToast('Tier removed from Season 1 Battle Pass.');
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not remove tier from cloud.'}`);
    }
  };

  const handleUploadRewardImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingTier) return;
    setUploadingImage(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 640, 0.84);
      const imageKey = editingTier.customImageKey || `bp_tier_${editingTier.id}`;
      await saveItemImage(imageKey, editingTier.rewardName || editingTier.title, dataUrl);
      setEditingTier((prev) => (prev ? { ...prev, customImageKey: imageKey } : prev));

      if (!isNewTier) {
        const nextTiers = battlePass.tiers.map((t) =>
          t.id === editingTier.id ? { ...t, customImageKey: imageKey } : t
        );
        await saveBattlePass({ ...battlePass, tiers: nextTiers });
        showToast('🎨 Custom reward artwork saved to cloud!');
      } else {
        showToast('🎨 Artwork uploaded to cloud! Click Create Tier below to finish.');
      }
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not upload reward image to cloud.'}`);
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveRewardImage = async () => {
    if (!editingTier) return;
    const imageKey = editingTier.customImageKey || `bp_tier_${editingTier.id}`;
    try {
      await deleteItemImage(imageKey);
      showToast('Removed custom reward image.');
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not remove custom reward image.'}`);
    }
  };

  const handleSaveSeasonHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveBattlePass({
        ...battlePass,
        seasonName: seasonTitleDraft.trim() || battlePass.seasonName,
        subtitle: seasonSubtitleDraft.trim() || battlePass.subtitle,
        totalXp: Math.max(0, Number(seasonXpDraft) || 0),
      });
      setEditingSeasonHeader(false);
      showToast('✅ Season 1 Battle Pass header & XP updated live!');
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not update Battle Pass header in cloud.'}`);
    }
  };

  const handleResetToDefaults = async () => {
    try {
      await saveBattlePass({
        ...DEFAULT_BATTLE_PASS_STATE,
        totalXp: battlePass.totalXp,
      });
      setConfirmReset(false);
      showToast('Season 1 Battle Pass tiers restored to defaults.');
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not reset Battle Pass tiers in cloud.'}`);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in" id="section-battlepass">
      {/* VIBRANT LEAGUE OF LEGENDS SEASON 1 BATTLE PASS HERO HEADER */}
      <div className="relative overflow-hidden rounded-xl border-2 border-[#c89b3c] shadow-[0_14px_40px_rgba(0,0,0,0.75)] p-5 sm:p-7">
        {/* Full-bleed Hexcore Laboratory Season 1 Artwork */}
        <img
          src="/assets/aistudio/Gemini_Generated_Image_v1ixjmv1ixjmv1ix_367c1631.png"
          alt="Season 1: Convergence of the Hexcore Laboratory"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
          aria-hidden="true"
        />
        {/* Protective dark radial & directional gradient overlay for crisp text legibility while letting the glowing Hexcore shine */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(115deg, rgba(6, 12, 24, 0.88) 0%, rgba(7, 16, 32, 0.62) 48%, rgba(16, 9, 30, 0.84) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#040a14]/95 via-[#060f1e]/65 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#041421]/85 backdrop-blur-sm border border-[#0ac8b9] text-[10px] font-mono font-bold uppercase tracking-widest text-[#5eead4] shadow-[0_0_12px_rgba(10,200,185,0.3)]">
                ✦ SEASON {battlePass.seasonNumber || 1} BATTLE PASS
              </span>
              <span className="px-2 py-0.5 rounded bg-[#1d1305]/85 backdrop-blur-sm border border-[#c89b3c] text-[10px] font-mono font-bold text-[#fde047]">
                🔒 SHOP-LOCKED EXCLUSIVES
              </span>
              {claimableCount > 0 && (
                <span className="px-2 py-0.5 rounded bg-emerald-950/90 backdrop-blur-sm border border-emerald-400 text-[10px] font-mono font-bold text-emerald-300 animate-pulse">
                  🎁 {claimableCount} Ready to Claim!
                </span>
              )}
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-[#fff8e7] via-[#fde047] to-[#5eead4] tracking-wide drop-shadow-[0_3px_14px_rgba(0,0,0,0.95)]">
              {battlePass.seasonName}
            </h1>
            <p className="text-xs sm:text-sm text-[#e2ecfa] leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
              {battlePass.subtitle}
            </p>
          </div>

          {/* Right Action Cluster */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('battle')}
              className="hextech-btn-play px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <Swords className="w-3.5 h-3.5 text-[#0ac8b9]" />
              <span>Earn XP in Arena</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('trailers')}
              className="px-3 py-2 rounded bg-[#091428]/90 backdrop-blur-sm hover:bg-[#132645] border border-purple-400/75 text-purple-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
              <span>Season 1 Trailers</span>
            </button>

            {dmUnlocked && (
              <button
                type="button"
                onClick={() => setAdminMode((v) => !v)}
                className={`px-3 py-2 rounded text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer shadow-lg ${
                  adminMode
                    ? 'bg-[#c89b3c] text-[#010a13] border-[#f0e6d2] shadow-[0_0_16px_rgba(200,155,60,0.45)]'
                    : 'bg-[#1b1407]/90 backdrop-blur-sm text-[#facc15] border-[#c89b3c]/85 hover:bg-[#2a1f0a]'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{adminMode ? 'Exit Admin Editor' : 'Admin Pass Editor'}</span>
              </button>
            )}
          </div>
        </div>

        {/* PROGRESS BAR & LIVE STATS STRIP */}
        <div className="relative z-10 mt-6 pt-4 border-t border-[#c89b3c]/35 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <div className="px-3.5 py-2 rounded-lg bg-[#050d1a]/90 backdrop-blur-md border border-[#c89b3c] flex items-center gap-2.5 shadow-[0_0_18px_rgba(200,155,60,0.3)]">
                <Trophy className="w-4 h-4 text-[#facc15]" />
                <div>
                  <div className="text-[9px] font-mono uppercase text-[#cbd5e1]">Unlocked Tiers</div>
                  <div className="font-display font-black text-base text-[#f0e6d2] leading-none">
                    {unlockedCount} <span className="text-xs text-[#94a3b8]">/ {sortedTiers.length}</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#050d1a]/75 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#0ac8b9]/35">
                <div className="text-xs font-mono font-bold text-[#5eead4]">
                  {effectiveXp.toLocaleString()} / {maxXp.toLocaleString()} PASS XP
                </div>
                <div className="text-[11px] text-[#cbd5e1]">
                  {nextLockedTier
                    ? `${(nextLockedTier.xpRequired - effectiveXp).toLocaleString()} XP to Tier ${nextLockedTier.tierNumber}: ${nextLockedTier.rewardName}`
                    : '🏆 All Season 1 Tiers Unlocked!'}
                </div>
              </div>
            </div>

            {/* Active Claiming Champion Picker */}
            <div className="flex items-center gap-2 bg-[#050d1a]/90 backdrop-blur-md border border-[#c89b3c]/55 rounded-lg px-3 py-1.5 shadow-lg">
              <Shield className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />
              <span className="text-[11px] font-mono text-[#cbd5e1] whitespace-nowrap">
                Claim As:
              </span>
              {characters.length > 0 ? (
                <select
                  value={activeChar?.id || ''}
                  onChange={(e) => setSelectedCharId(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-[#f0e6d2] focus:outline-none cursor-pointer"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#091428] text-[#f0e6d2]">
                      {c.name} (Lv {c.level} {c.className})
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSection('characters')}
                  className="text-xs text-[#0ac8b9] underline cursor-pointer"
                >
                  Create Champion First
                </button>
              )}
              {activeChar && (
                <span className="text-[10px] font-mono text-emerald-300 border-l border-[#1e3550] pl-2">
                  {claimedByActiveCharCount}/{sortedTiers.length} Claimed
                </span>
              )}
            </div>
          </div>

          {/* Glowing Hextech Rainbow Progress Bar */}
          <div className="h-4 w-full rounded bg-[#020812]/90 border border-[#c89b3c]/80 overflow-hidden p-0.5 shadow-inner">
            <div
              className="h-full rounded-sm bg-gradient-to-r from-[#0ac8b9] via-purple-400 via-60% to-[#facc15] bp-progress-sheen transition-all duration-500 shadow-[0_0_18px_rgba(10,200,185,0.75)]"
              style={{ width: `${Math.max(2, overallProgressPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ADMIN BATTLE PASS CONTROL BAR (DM UNLOCKED) */}
      {dmUnlocked && adminMode && (
        <div className="hextech-panel p-4 border-[#c89b3c] bg-[#140f08]/95 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#785a28]/50 pb-2.5">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#facc15]" />
              <h2 className="font-display font-bold text-sm uppercase tracking-wider text-[#facc15]">
                Admin Season 1 Battle Pass Studio
              </h2>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded">
                LIVE CLOUD SYNC
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openAddTierModal}
                className="btn solid small text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Tier
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeasonTitleDraft(battlePass.seasonName);
                  setSeasonSubtitleDraft(battlePass.subtitle);
                  setSeasonXpDraft(String(battlePass.totalXp));
                  setEditingSeasonHeader((v) => !v);
                }}
                className="btn small text-xs flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Season Info
              </button>
              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetToDefaults}
                    className="btn ember small text-xs"
                  >
                    Confirm Reset Tiers
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="btn small text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="btn small text-xs text-red-300 border-red-500/50 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
                </button>
              )}
            </div>
          </div>

          {/* Quick DM XP Awards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-3 rounded bg-[#010a13]/85 border border-[#1e3550] space-y-2">
              <div className="text-[11px] font-mono uppercase text-[#0ac8b9]">
                Quick DM Battle Pass XP Award
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[50, 150, 300, 600].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={async (e) => {
                      await awardBattlePassXp(amt, `DM Quick Grant (+${amt} XP)`);
                      triggerBurst(e.clientX, e.clientY, { count: 14, colors: ['#0ac8b9', '#facc15'] });
                      showToast(`✨ Awarded +${amt} Battle Pass XP to the party!`);
                    }}
                    className="px-2.5 py-1.5 rounded bg-[#091428] hover:bg-[#102642] border border-[#0ac8b9]/60 text-xs font-mono font-bold text-[#0ac8b9] cursor-pointer"
                  >
                    +{amt} XP
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded bg-[#010a13]/85 border border-[#1e3550] space-y-2">
              <div className="text-[11px] font-mono uppercase text-[#c89b3c]">
                Custom XP Grant / Deduction
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  value={customXpAmount}
                  onChange={(e) => setCustomXpAmount(e.target.value)}
                  className="w-24 bg-[#091428] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#f0e6d2]"
                  placeholder="XP"
                />
                <input
                  type="text"
                  value={customXpReason}
                  onChange={(e) => setCustomXpReason(e.target.value)}
                  className="flex-1 min-w-[140px] bg-[#091428] border border-[#1e3550] rounded px-2.5 py-1 text-xs text-[#f0e6d2]"
                  placeholder="Reason (e.g., Slaying Baron Nashor)"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const num = Number(customXpAmount) || 0;
                    if (num === 0) return;
                    await awardBattlePassXp(num, customXpReason || 'DM Adjustment');
                    showToast(`Battle Pass XP updated (${num > 0 ? `+${num}` : num} XP)!`);
                  }}
                  className="btn solid small text-xs"
                >
                  Apply XP
                </button>
              </div>
            </div>
          </div>

          {editingSeasonHeader && (
            <form
              onSubmit={handleSaveSeasonHeader}
              className="p-3.5 rounded bg-[#091428] border border-[#c89b3c]/70 grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                  Season Title
                </label>
                <input
                  type="text"
                  value={seasonTitleDraft}
                  onChange={(e) => setSeasonTitleDraft(e.target.value)}
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                  Subtitle / Description
                </label>
                <input
                  type="text"
                  value={seasonSubtitleDraft}
                  onChange={(e) => setSeasonSubtitleDraft(e.target.value)}
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                    Set Total XP Directly
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={seasonXpDraft}
                    onChange={(e) => setSeasonXpDraft(e.target.value)}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs font-mono text-[#f0e6d2]"
                  />
                </div>
                <button type="submit" className="btn solid small px-3 py-1.5 text-xs flex items-center gap-1">
                  <Save className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* FILTER & VIEW MODE BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#0ac8b9]/20 border-[#0ac8b9] text-[#0ac8b9]'
                : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8] hover:text-white'
            }`}
          >
            All Rewards ({sortedTiers.length})
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const count = sortedTiers.filter((t) => t.rewardCategory === cat).length;
            if (count === 0 && !adminMode) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#0f223d] border-[#c89b3c] text-[#f0e6d2]'
                    : 'bg-[#091428] border-[#1e3550] text-[#a0b0c8] hover:text-white'
                }`}
              >
                {meta.emoji} {meta.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 bg-[#091428] p-1 rounded border border-[#1e3550]">
          <button
            type="button"
            onClick={() => setViewMode('track')}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'track' ? 'bg-[#0f223d] text-[#0ac8b9]' : 'text-[#a0b0c8] hover:text-white'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" /> Pass Track
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'grid' ? 'bg-[#0f223d] text-[#0ac8b9]' : 'text-[#a0b0c8] hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> Full Grid
          </button>
        </div>
      </div>

      {/* REWARD TIER TRACK / GRID */}
      <div
        className={
          viewMode === 'track'
            ? 'flex gap-4 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
        }
      >
        {filteredTiers.map((tier) => {
          const rarity = RARITY_STYLES[tier.rarity] || RARITY_STYLES.Rare;
          const catMeta = CATEGORY_META[tier.rewardCategory] || CATEGORY_META.item;
          const isUnlocked = effectiveXp >= tier.xpRequired;
          const isClaimed = Boolean(activeChar && tier.claimedBy?.[activeChar.id]);
          const customArt = getTierImage(tier);

          return (
            <div
              key={tier.id}
              className={`relative rounded-md overflow-hidden border-2 bg-gradient-to-b ${rarity.headerGrad} flex flex-col justify-between transition-all duration-200 ${
                viewMode === 'track' ? 'w-[275px] sm:w-[290px] shrink-0 snap-start' : ''
              } ${
                isUnlocked
                  ? `${rarity.border} ${rarity.glow} hover:-translate-y-1`
                  : 'border-[#1e3550]/90 opacity-90 hover:border-[#785a28]'
              }`}
            >
              {/* Top Rarity Neon Ribbon */}
              <div className={`h-1.5 w-full bg-gradient-to-r ${rarity.ribbon}`} />

              <div className="p-3.5 flex-1 flex flex-col gap-2.5">
                {/* Tier Number & Rarity Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-black text-xs border ${
                        isUnlocked
                          ? 'bg-[#0ac8b9]/20 border-[#0ac8b9] text-[#0ac8b9]'
                          : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
                      }`}
                    >
                      TIER {tier.tierNumber}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${rarity.badge}`}>
                      {tier.rarity.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#c89b3c] tabular-nums">
                    {tier.xpRequired.toLocaleString()} XP
                  </span>
                </div>

                {/* Visual Showcase Box (Custom Admin Image or Radiant Icon Emblem) */}
                <div
                  onClick={() => setPreviewTier(tier)}
                  className="relative h-36 rounded bg-[#010a13]/90 border border-[#1e3550] overflow-hidden flex items-center justify-center group cursor-pointer"
                  title="Click to inspect full reward details"
                >
                  {customArt ? (
                    <img
                      src={customArt}
                      alt={tier.rewardName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <span className="text-5xl drop-shadow-[0_0_18px_rgba(10,200,185,0.45)] group-hover:scale-110 transition-transform">
                        {tier.icon || catMeta.emoji}
                      </span>
                      <span className="text-[9px] font-mono uppercase tracking-widest text-[#7e91ab]">
                        Shop-Locked Exclusive
                      </span>
                    </div>
                  )}

                  {/* Lock / Claimed Overlay Badge */}
                  {isClaimed ? (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" /> CLAIMED
                    </span>
                  ) : !isUnlocked ? (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#010a13]/90 border border-[#785a28]/70 text-[#a0b0c8] text-[10px] font-mono flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#c89b3c]" /> LOCKED
                    </span>
                  ) : (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#0ac8b9]/25 border border-[#0ac8b9] text-white text-[10px] font-mono font-bold animate-pulse">
                      ✦ UNLOCKED
                    </span>
                  )}

                  {/* Category Chip */}
                  <span
                    className={`absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono border backdrop-blur-sm ${catMeta.chipClass}`}
                  >
                    {catMeta.emoji} {catMeta.label}
                  </span>

                  <span className="absolute bottom-2 right-2 p-1 rounded bg-[#010a13]/80 border border-[#1e3550] text-[#a0b0c8] opacity-0 group-hover:opacity-100 transition-opacity">
                    <Eye className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Title, Reward Name & Mechanics */}
                <div className="space-y-1 flex-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8] truncate">
                    {tier.title}
                  </div>
                  <h3 className={`font-display font-bold text-sm leading-snug ${rarity.accentText}`}>
                    {tier.rewardName}
                  </h3>
                  <p className="text-[11px] text-[#c6d4e6] line-clamp-2 leading-relaxed">
                    {tier.description}
                  </p>
                  {tier.mechanics && (
                    <div className="mt-1.5 px-2 py-1 rounded bg-[#010a13]/80 border border-[#1e3550] text-[10px] font-mono text-[#0ac8b9] leading-snug">
                      ✦ {tier.mechanics}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="p-3 pt-0 space-y-1.5">
                {isClaimed ? (
                  <div className="w-full py-2 rounded bg-emerald-950/50 border border-emerald-500/50 text-emerald-300 text-xs font-mono font-bold text-center flex items-center justify-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> Claimed by {activeChar?.name}
                  </div>
                ) : isUnlocked ? (
                  <button
                    type="button"
                    onClick={(e) => handleClaimTier(tier, e)}
                    className="w-full py-2 rounded bg-gradient-to-r from-[#0ac8b9] via-cyan-400 to-[#c89b3c] text-[#010a13] font-display font-extrabold text-xs uppercase tracking-wider hover:brightness-110 transition-all shadow-[0_0_16px_rgba(10,200,185,0.45)] flex items-center justify-center gap-1.5 cursor-pointer hextech-sheen"
                  >
                    <Gift className="w-4 h-4" /> Claim to Sheet
                  </button>
                ) : (
                  <div className="w-full py-2 rounded bg-[#010a13]/80 border border-[#1e3550] text-[#7e91ab] text-[11px] font-mono text-center">
                    Need {(tier.xpRequired - effectiveXp).toLocaleString()} more XP
                  </div>
                )}

                {dmUnlocked && adminMode && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditTierModal(tier)}
                      className="flex-1 py-1.5 rounded bg-[#1b1407] hover:bg-[#2a1f0a] border border-[#c89b3c]/70 text-[#facc15] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edit / Image
                    </button>
                    {confirmDeleteTierId === tier.id ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteTier(tier.id)}
                        className="px-2 py-1.5 rounded bg-red-700 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTierId(tier.id)}
                        className="p-1.5 rounded bg-[#010a13] hover:bg-red-950/60 border border-red-900/60 text-red-400 cursor-pointer"
                        title="Delete Tier"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* RECENT BATTLE PASS XP LOG */}
      <div className="hextech-panel p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-[#1e3550] pb-2">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#c89b3c] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#0ac8b9]" />
            <span>Recent Season 1 XP Activity</span>
          </h3>
          <span className="text-[10px] font-mono text-[#a0b0c8]">
            Defeat foes &amp; bosses in the Battle Arena to auto-earn Pass XP!
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
          {(battlePass.xpLog || []).slice(0, 12).map((entry) => (
            <div
              key={entry.id}
              className="px-3 py-2 rounded bg-[#010a13]/85 border border-[#1e3550] flex items-center justify-between gap-2 text-xs"
            >
              <span className="text-[#f0e6d2] truncate">{entry.source}</span>
              <span
                className={`font-mono font-bold shrink-0 ${
                  entry.amount >= 0 ? 'text-[#0ac8b9]' : 'text-red-400'
                }`}
              >
                {entry.amount >= 0 ? `+${entry.amount}` : entry.amount} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* FULL REWARD PREVIEW MODAL */}
      {previewTier && (
        <div
          className="fixed inset-0 z-[95] bg-[#010a13]/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewTier(null)}
        >
          <div
            className={`hextech-panel max-w-lg w-full overflow-hidden border-2 ${
              (RARITY_STYLES[previewTier.rarity] || RARITY_STYLES.Rare).border
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#091428] border-b border-[#1e3550]">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#facc15]" />
                <span className="font-display font-bold text-sm text-[#f0e6d2]">
                  Tier {previewTier.tierNumber} · {previewTier.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTier(null)}
                className="p-1 rounded bg-[#010a13] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="h-56 rounded bg-[#010a13] border border-[#1e3550] overflow-hidden flex items-center justify-center">
                {getTierImage(previewTier) ? (
                  <img
                    src={getTierImage(previewTier)}
                    alt={previewTier.rewardName}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-7xl">{previewTier.icon}</span>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-950/80 border border-[#c89b3c] text-[#facc15]">
                    🔒 SHOP-LOCKED EXCLUSIVE
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      (RARITY_STYLES[previewTier.rarity] || RARITY_STYLES.Rare).badge
                    }`}
                  >
                    {previewTier.rarity}
                  </span>
                  <span className="text-xs font-mono text-[#0ac8b9]">
                    Unlocks at {previewTier.xpRequired.toLocaleString()} XP
                  </span>
                </div>
                <h3 className="font-display font-bold text-xl text-[#f0e6d2]">
                  {previewTier.rewardName}
                </h3>
                <p className="text-sm text-[#c6d4e6]">{previewTier.description}</p>
                {previewTier.mechanics && (
                  <div className="p-3 rounded bg-[#091428] border border-[#0ac8b9]/50 text-xs font-mono text-[#0ac8b9]">
                    ⚡ {previewTier.mechanics}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN TIER EDITOR MODAL (RENAME, XP, SWAP REWARDS, UPLOAD CUSTOM ARTWORK) */}
      {dmUnlocked && editingTier && (
        <div
          className="fixed inset-0 z-[95] bg-[#010a13]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in"
          onClick={() => setEditingTier(null)}
        >
          <form
            onSubmit={handleSaveTierDraft}
            onClick={(e) => e.stopPropagation()}
            className="hextech-panel max-w-2xl w-full max-h-[90vh] overflow-y-auto border-2 border-[#c89b3c]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-[#091428] border-b border-[#785a28]/60">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#facc15]" />
                <h3 className="font-display font-bold text-sm text-[#f0e6d2] uppercase tracking-wider">
                  {isNewTier ? 'Create New Battle Pass Tier' : `Edit Tier ${editingTier.tierNumber}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTier(null)}
                className="p-1 rounded bg-[#010a13] border border-[#1e3550] text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Custom Reward Artwork Upload */}
              <div className="p-3.5 rounded bg-[#010a13]/90 border border-[#1e3550] flex flex-col sm:flex-row items-center gap-4">
                <div className="w-28 h-28 rounded bg-[#091428] border border-[#785a28]/70 overflow-hidden flex items-center justify-center shrink-0">
                  {getTierImage(editingTier) ? (
                    <img
                      src={getTierImage(editingTier)}
                      alt={editingTier.rewardName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl">{editingTier.icon || '🎁'}</span>
                  )}
                </div>
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <div className="text-xs font-semibold text-[#f0e6d2] flex items-center justify-center sm:justify-start gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#0ac8b9]" />
                    <span>Custom Reward Artwork (Saved Persistently)</span>
                  </div>
                  <p className="text-[11px] text-[#a0b0c8]">
                    Upload any PNG, JPG, or WebP illustration. It immediately updates the live Battle Pass card for all players.
                  </p>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadRewardImage}
                    className="hidden"
                  />
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => imageInputRef.current?.click()}
                      className="btn solid small text-xs flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Reward Image'}</span>
                    </button>
                    {getTierImage(editingTier) && (
                      <button
                        type="button"
                        onClick={handleRemoveRewardImage}
                        className="btn small text-xs text-red-300 border-red-500/50"
                      >
                        Remove Image
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                    Tier Milestone Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editingTier.title}
                    onChange={(e) => setEditingTier({ ...editingTier, title: e.target.value })}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                    XP Required to Unlock
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingTier.xpRequired}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, xpRequired: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs font-mono text-[#f0e6d2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                    Reward Name (Shop-Locked)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingTier.rewardName}
                    onChange={(e) => setEditingTier({ ...editingTier, rewardName: e.target.value })}
                    className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                      Category
                    </label>
                    <select
                      value={editingTier.rewardCategory}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardCategory: e.target.value as BattlePassRewardCategory,
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-1.5 py-1.5 text-xs text-[#f0e6d2]"
                    >
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_META[c].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                      Rarity
                    </label>
                    <select
                      value={editingTier.rarity}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rarity: e.target.value as BattlePassRarity,
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-1.5 py-1.5 text-xs text-[#f0e6d2]"
                    >
                      {ALL_RARITIES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                      Icon
                    </label>
                    <input
                      type="text"
                      value={editingTier.icon}
                      onChange={(e) => setEditingTier({ ...editingTier, icon: e.target.value })}
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1.5 text-xs text-center text-[#f0e6d2]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                  Lore &amp; Description
                </label>
                <textarea
                  rows={2}
                  value={editingTier.description}
                  onChange={(e) => setEditingTier({ ...editingTier, description: e.target.value })}
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#c89b3c] mb-1">
                  Gameplay Mechanics / Bonus Summary
                </label>
                <input
                  type="text"
                  value={editingTier.mechanics || ''}
                  onChange={(e) => setEditingTier({ ...editingTier, mechanics: e.target.value })}
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs font-mono text-[#0ac8b9]"
                />
              </div>

              {/* Category-Specific Structured Stat Fields */}
              {editingTier.rewardCategory === 'weapon' && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[#091428] border border-orange-500/30">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-orange-300 mb-1">
                      Damage Dice (e.g. 1d10+2)
                    </label>
                    <input
                      type="text"
                      value={editingTier.rewardStats?.damageDice || ''}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: { ...(editingTier.rewardStats || {}), damageDice: e.target.value },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#f0e6d2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-orange-300 mb-1">
                      Damage Type
                    </label>
                    <input
                      type="text"
                      value={editingTier.rewardStats?.damageType || ''}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: { ...(editingTier.rewardStats || {}), damageType: e.target.value },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs text-[#f0e6d2]"
                    />
                  </div>
                </div>
              )}

              {editingTier.rewardCategory === 'armor' && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[#091428] border border-sky-500/30">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-sky-300 mb-1">
                      Armor Class (Base AC)
                    </label>
                    <input
                      type="number"
                      value={editingTier.rewardStats?.baseAc || 16}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: {
                            ...(editingTier.rewardStats || {}),
                            baseAc: Number(e.target.value) || 16,
                          },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#f0e6d2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-sky-300 mb-1">
                      Armor Weight
                    </label>
                    <select
                      value={editingTier.rewardStats?.armorType || 'Medium'}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: {
                            ...(editingTier.rewardStats || {}),
                            armorType: e.target.value as 'Light' | 'Medium' | 'Heavy' | 'Shield',
                          },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs text-[#f0e6d2]"
                    >
                      <option value="Light">Light</option>
                      <option value="Medium">Medium</option>
                      <option value="Heavy">Heavy</option>
                      <option value="Shield">Shield</option>
                    </select>
                  </div>
                </div>
              )}

              {editingTier.rewardCategory === 'currency' && (
                <div className="grid grid-cols-3 gap-2 p-3 rounded bg-[#091428] border border-amber-500/30">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-amber-300 mb-1">
                      Gold Gears
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingTier.rewardStats?.goldGears || 0}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: {
                            ...(editingTier.rewardStats || {}),
                            goldGears: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#f0e6d2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-amber-300 mb-1">
                      Silver Serpents
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingTier.rewardStats?.silverSerpents || 0}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: {
                            ...(editingTier.rewardStats || {}),
                            silverSerpents: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#f0e6d2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-amber-300 mb-1">
                      Hex Crystals
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingTier.rewardStats?.hexCrystals || 0}
                      onChange={(e) =>
                        setEditingTier({
                          ...editingTier,
                          rewardStats: {
                            ...(editingTier.rewardStats || {}),
                            hexCrystals: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#f0e6d2]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1e3550]">
                <button
                  type="button"
                  onClick={() => setEditingTier(null)}
                  className="btn small text-xs px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hextech-btn-play px-5 py-2 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-[#0ac8b9]" />
                  <span>Save Tier Live</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
