import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Skull,
  BookOpen,
  Flame,
  Shield,
  Copy,
  Edit3,
  Trash2,
  Swords,
  MapPin,
  Users,
  Sparkles,
  CopyPlus,
  ImagePlus,
  RotateCcw,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { Villain, VillainThreatTier } from '../types';
import {
  CANON_VILLAINS,
  VILLAIN_REGIONS,
  VILLAIN_THREAT_TIERS,
  THREAT_RANK,
  parseCrNumber,
  getDefaultVillainThreatLevel,
  getThreatLevelMeta,
} from '../data/villainsData';
import { HomebrewVillainModal } from './HomebrewVillainModal';

const ACCENT_STYLES: Record<
  NonNullable<Villain['accentColor']>,
  { crestBg: string; crestText: string; text: string; subtleBorder: string }
> = {
  crimson: {
    crestBg: 'bg-red-950/60',
    crestText: 'text-red-300',
    text: 'text-red-300',
    subtleBorder: 'border-red-900/50',
  },
  emerald: {
    crestBg: 'bg-emerald-950/60',
    crestText: 'text-emerald-300',
    text: 'text-emerald-300',
    subtleBorder: 'border-emerald-900/50',
  },
  violet: {
    crestBg: 'bg-violet-950/60',
    crestText: 'text-violet-300',
    text: 'text-violet-300',
    subtleBorder: 'border-violet-900/50',
  },
  cyan: {
    crestBg: 'bg-cyan-950/60',
    crestText: 'text-cyan-300',
    text: 'text-cyan-300',
    subtleBorder: 'border-cyan-900/50',
  },
  amber: {
    crestBg: 'bg-amber-950/60',
    crestText: 'text-amber-300',
    text: 'text-amber-300',
    subtleBorder: 'border-amber-900/50',
  },
  rose: {
    crestBg: 'bg-rose-950/60',
    crestText: 'text-rose-300',
    text: 'text-rose-300',
    subtleBorder: 'border-rose-900/50',
  },
};

function formatMod(score: number): string {
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

function compressVillainPortrait(file: File, maxSize = 360, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file format.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const VillainsTab: React.FC = () => {
  const {
    campaign,
    saveCampaign,
    itemImages,
    saveItemImage,
    deleteItemImage,
    showToast,
    triggerBurst,
    dmUnlocked,
  } = useCampaign();

  const customVillains = useMemo(
    () => (Array.isArray(campaign.customVillains) ? campaign.customVillains : []),
    [campaign.customVillains]
  );

  const villainImages = useMemo(
    () => (campaign.villainImages && typeof campaign.villainImages === 'object' ? campaign.villainImages : {}),
    [campaign.villainImages]
  );

  const villainThreatLevels = useMemo(
    () =>
      campaign.villainThreatLevels && typeof campaign.villainThreatLevels === 'object'
        ? campaign.villainThreatLevels
        : {},
    [campaign.villainThreatLevels]
  );

  const allVillains = useMemo<Villain[]>(
    () => [...customVillains, ...CANON_VILLAINS],
    [customVillains]
  );

  const resolvePortrait = (v: Villain): string | undefined =>
    itemImages[`villain:${v.id}`] || v.portraitImage || villainImages[v.id];

  const resolveThreatLevel = (v: Villain): number => {
    const override = villainThreatLevels[v.id];
    if (typeof override === 'number' && !Number.isNaN(override)) {
      return Math.max(0, Math.min(100, Math.round(override)));
    }
    return getDefaultVillainThreatLevel(v);
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'canon' | 'homebrew'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [threatFilter, setThreatFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'threat' | 'impact' | 'cr' | 'hp' | 'name'>('threat');

  const [selectedId, setSelectedId] = useState<string>(CANON_VILLAINS[0].id);
  const [dossierTab, setDossierTab] = useState<'lore' | 'abilities' | 'stats'>('lore');

  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [editingVillain, setEditingVillain] = useState<Villain | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isUploadingPortrait, setIsUploadingPortrait] = useState(false);
  const portraitInputRef = useRef<HTMLInputElement>(null);

  const filteredVillains = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allVillains
      .filter((v) => {
        if (sourceFilter === 'canon' && v.isHomebrew) return false;
        if (sourceFilter === 'homebrew' && !v.isHomebrew) return false;
        if (regionFilter !== 'All' && v.region !== regionFilter) return false;
        if (threatFilter !== 'All' && v.threatTier !== threatFilter) return false;
        if (!q) return true;
        return (
          v.name.toLowerCase().includes(q) ||
          v.epithet.toLowerCase().includes(q) ||
          v.region.toLowerCase().includes(q) ||
          v.faction.toLowerCase().includes(q) ||
          v.archetype.toLowerCase().includes(q) ||
          v.summary.toLowerCase().includes(q) ||
          v.backstory.toLowerCase().includes(q) ||
          v.abilities.some(
            (a) => a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'impact') return resolveThreatLevel(b) - resolveThreatLevel(a) || a.name.localeCompare(b.name);
        if (sortBy === 'cr') return parseCrNumber(b.cr) - parseCrNumber(a.cr) || a.name.localeCompare(b.name);
        if (sortBy === 'hp') return b.hp - a.hp || a.name.localeCompare(b.name);
        return (
          (THREAT_RANK[b.threatTier as VillainThreatTier] || 0) -
            (THREAT_RANK[a.threatTier as VillainThreatTier] || 0) ||
          parseCrNumber(b.cr) - parseCrNumber(a.cr) ||
          a.name.localeCompare(b.name)
        );
      });
  }, [allVillains, searchTerm, sourceFilter, regionFilter, threatFilter, sortBy, villainThreatLevels]);

  const activeVillain = useMemo(() => {
    return (
      filteredVillains.find((v) => v.id === selectedId) ||
      allVillains.find((v) => v.id === selectedId) ||
      filteredVillains[0] ||
      null
    );
  }, [filteredVillains, allVillains, selectedId]);

  const handleOpenCreate = () => {
    setEditingVillain(null);
    setIsCreatorOpen(true);
  };

  const handleOpenEdit = (villain: Villain) => {
    setEditingVillain({
      ...villain,
      portraitImage: resolvePortrait(villain),
    });
    setIsCreatorOpen(true);
  };

  const handleCloneToHomebrew = (villain: Villain) => {
    const cloned: Villain = {
      ...villain,
      id: 'hb_villain_' + Math.random().toString(36).substring(2, 10),
      name: `${villain.name} (Custom)`,
      portraitImage: resolvePortrait(villain),
      isHomebrew: true,
      createdBy: 'DM / Party',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setEditingVillain(cloned);
    setIsCreatorOpen(true);
  };

  const handleSaveHomebrew = async (saved: Villain) => {
    const cloudKey = `villain:${saved.id}`;
    let leanVillain: Villain = saved;

    if (typeof saved.portraitImage === 'string' && saved.portraitImage.startsWith('data:image/')) {
      await saveItemImage(cloudKey, saved.name, saved.portraitImage);
      leanVillain = { ...saved, portraitImage: undefined };
    } else if (!saved.portraitImage && itemImages[cloudKey]) {
      await deleteItemImage(cloudKey);
    }

    const exists = customVillains.some((v) => v.id === leanVillain.id);
    const updatedList = exists
      ? customVillains.map((v) => (v.id === leanVillain.id ? leanVillain : v))
      : [leanVillain, ...customVillains];

    await saveCampaign({ customVillains: updatedList });
    setSelectedId(leanVillain.id);
    setIsCreatorOpen(false);
    setEditingVillain(null);
    showToast(exists ? `Updated homebrew villain: ${leanVillain.name}` : `Created homebrew villain: ${leanVillain.name}`);
  };

  const handleDeleteHomebrew = async (id: string) => {
    const target = customVillains.find((v) => v.id === id);
    const updatedList = customVillains.filter((v) => v.id !== id);
    await saveCampaign({ customVillains: updatedList });
    if (itemImages[`villain:${id}`]) {
      deleteItemImage(`villain:${id}`).catch(() => {});
    }
    setConfirmDeleteId(null);
    if (selectedId === id) {
      setSelectedId(updatedList[0]?.id || CANON_VILLAINS[0].id);
    }
    showToast(`Deleted homebrew villain${target ? `: ${target.name}` : ''}`);
  };

  const handleAdminPortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeVillain || !dmUnlocked) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, or WEBP).');
      return;
    }
    setIsUploadingPortrait(true);
    try {
      // Compress cleanly and save to its own dedicated Firestore document (`campaigns/main-campaign/itemImages/villain:{id}`)
      // so uploading portraits for ALL villains never hits Firestore's 1 MB single-document cap.
      const dataUrl = await compressVillainPortrait(file, 540, 0.84);
      const cloudKey = `villain:${activeVillain.id}`;
      await saveItemImage(cloudKey, activeVillain.name, dataUrl);

      // Clean out any legacy inline base64 blob on `campaigns/main-campaign` if one existed
      if (activeVillain.isHomebrew && activeVillain.portraitImage?.startsWith('data:image/')) {
        const updatedList = customVillains.map((v) =>
          v.id === activeVillain.id ? { ...v, portraitImage: undefined } : v
        );
        saveCampaign({ customVillains: updatedList }).catch(() => {});
      } else if (!activeVillain.isHomebrew && villainImages[activeVillain.id]) {
        const nextImages = { ...villainImages };
        delete nextImages[activeVillain.id];
        saveCampaign({ villainImages: nextImages }).catch(() => {});
      }

      showToast(`✅ Saved portrait for ${activeVillain.name} to cloud!`);
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Failed to upload villain portrait to cloud.'}`);
    } finally {
      setIsUploadingPortrait(false);
    }
  };

  const handleResetPortrait = async (villain: Villain) => {
    if (!dmUnlocked) return;
    const cloudKey = `villain:${villain.id}`;
    try {
      if (itemImages[cloudKey]) {
        await deleteItemImage(cloudKey);
      }
      if (villain.isHomebrew && villain.portraitImage) {
        const updatedList = customVillains.map((v) =>
          v.id === villain.id ? { ...v, portraitImage: undefined } : v
        );
        await saveCampaign({ customVillains: updatedList });
      } else if (!villain.isHomebrew && villainImages[villain.id]) {
        const nextImages = { ...villainImages };
        delete nextImages[villain.id];
        await saveCampaign({ villainImages: nextImages });
      }
      showToast(`Cleared custom portrait for ${villain.name}`);
    } catch (err: any) {
      showToast(`⚠️ ${err?.message || 'Could not clear villain portrait from cloud.'}`);
    }
  };

  const handleUpdateThreatLevel = async (villain: Villain, nextLevel: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextLevel)));
    const nextMap = { ...villainThreatLevels, [villain.id]: clamped };
    await saveCampaign({ villainThreatLevels: nextMap });
  };

  const handleResetThreatLevel = async (villain: Villain) => {
    const nextMap = { ...villainThreatLevels };
    delete nextMap[villain.id];
    await saveCampaign({ villainThreatLevels: nextMap });
    showToast(`Reset ${villain.name}'s Threat Level to default (${getDefaultVillainThreatLevel(villain)}%)`);
  };

  const handleCopyStatBlock = (v: Villain) => {
    const lines = [
      `${v.name} — ${v.epithet}`,
      `${v.region} | ${v.faction} | ${v.archetype} | ${v.threatTier} | ${v.alignment}`,
      `CR: ${v.cr} | HP: ${v.hp} | AC: ${v.ac} | Speed: ${v.speed}`,
      `STR ${v.stats.str} (${formatMod(v.stats.str)}) | DEX ${v.stats.dex} (${formatMod(v.stats.dex)}) | CON ${v.stats.con} (${formatMod(v.stats.con)}) | INT ${v.stats.int} (${formatMod(v.stats.int)}) | WIS ${v.stats.wis} (${formatMod(v.stats.wis)}) | CHA ${v.stats.cha} (${formatMod(v.stats.cha)})`,
      `Resistances: ${v.resistances}`,
      `Weaknesses: ${v.weaknesses}`,
      '',
      'ABILITIES:',
      ...v.abilities.map((a) => `- [${a.slot}] ${a.name} (${a.type}): ${a.mechanics} — ${a.description}`),
      '',
      `LORE: ${v.backstory}`,
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    showToast(`Copied ${v.name} dossier & stat block`);
  };

  const handleAddToInitiative = async (e: React.MouseEvent, v: Villain) => {
    triggerBurst(e.clientX, e.clientY, { count: 10, spread: 36, colors: ['#dc2626', '#c89b3c', '#f0e6d2'] });
    const dexMod = Math.floor((v.stats.dex - 10) / 2);
    const initRoll = Math.floor(Math.random() * 20) + 1 + dexMod;
    const entry = {
      id: 'init_vil_' + Math.random().toString(36).substring(2, 8),
      name: `${v.name} (${v.cr})`,
      init: initRoll,
      hp: v.hp,
      maxHp: v.hp,
    };
    const nextInit = [...(campaign.initiative || []), entry].sort((a, b) => b.init - a.init);
    await saveCampaign({ initiative: nextInit });
    showToast(`Added ${v.name} to Initiative (Rolled ${initRoll})`);
  };

  const accent = ACCENT_STYLES[activeVillain?.accentColor || 'crimson'];
  const activePortrait = activeVillain ? resolvePortrait(activeVillain) : undefined;

  return (
    <div className="space-y-4 animate-fade-in" id="section-villains">
      {/* Hidden Admin Portrait Upload Input */}
      <input
        ref={portraitInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleAdminPortraitUpload}
        className="hidden"
        aria-label="Upload villain portrait image"
      />

      {/* Header Row */}
      <div className="hextech-panel px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 hextech-chamfer bg-[#091428] border border-[#c89b3c]/70 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(200,155,60,0.2)]">
            <Skull className="w-5 h-5 text-red-400" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xl text-[#f0e6d2] tracking-wide truncate">
              Villains of Runeterra
            </h2>
            <p className="text-xs text-[#a0b0c8]">
              Inspect wicked League champions, read full lore &amp; abilities, or forge custom bosses for your campaign.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5 text-xs text-[#a0b0c8] font-mono tabular-nums pr-1">
            <span>{CANON_VILLAINS.length} Canon</span>
            <span aria-hidden="true" className="text-[#785a28]">·</span>
            <span>{customVillains.length} Homebrew</span>
          </div>
          <button
            type="button"
            id="create-homebrew-villain-btn"
            onClick={handleOpenCreate}
            className="hextech-btn-gold px-4 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Homebrew Villain</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="hextech-panel p-3 flex flex-wrap items-center gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#a0b0c8] absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search villains by name, region, faction, ability, or lore..."
            className="w-full bg-[#010a13] border border-[#1e3550] text-[#f0e6d2] pl-9 pr-3 py-1.5 rounded text-xs focus:border-[#0ac8b9] focus:outline-none"
          />
        </div>

        {/* Source Segmented Filter */}
        <div className="flex items-center p-0.5 bg-[#010a13] border border-[#1e3550] rounded shrink-0">
          {(
            [
              { id: 'all', label: `All (${allVillains.length})` },
              { id: 'canon', label: `Canon (${CANON_VILLAINS.length})` },
              { id: 'homebrew', label: `Homebrew (${customVillains.length})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSourceFilter(opt.id)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                sourceFilter === opt.id
                  ? 'bg-[#091428] text-[#0ac8b9] border border-[#0ac8b9]/50'
                  : 'text-[#a0b0c8] hover:text-[#f0e6d2] border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Region Filter */}
        <select
          aria-label="Filter by region"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="bg-[#010a13] border border-[#1e3550] text-[#f0e6d2] px-2.5 py-1.5 rounded text-xs focus:border-[#c89b3c] focus:outline-none"
        >
          <option value="All">All Regions</option>
          {VILLAIN_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        {/* Threat Tier Filter */}
        <select
          aria-label="Filter by threat tier"
          value={threatFilter}
          onChange={(e) => setThreatFilter(e.target.value)}
          className="bg-[#010a13] border border-[#1e3550] text-[#f0e6d2] px-2.5 py-1.5 rounded text-xs focus:border-[#c89b3c] focus:outline-none"
        >
          <option value="All">All Threats</option>
          {VILLAIN_THREAT_TIERS.map((tier) => (
            <option key={tier} value={tier}>
              {tier}
            </option>
          ))}
        </select>

        {/* Sort */}
        <select
          aria-label="Sort villains"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="bg-[#010a13] border border-[#1e3550] text-[#f0e6d2] px-2.5 py-1.5 rounded text-xs focus:border-[#c89b3c] focus:outline-none"
        >
          <option value="threat">Sort: Threat Tier</option>
          <option value="impact">Sort: Threat Level (%)</option>
          <option value="cr">Sort: Highest CR</option>
          <option value="hp">Sort: Highest HP</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
      </div>

      {/* Main Master-Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Villain Roster Directory */}
        <div className="lg:col-span-4 hextech-panel overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#785a28]/40 bg-[#010a13]/70 flex items-center justify-between text-xs text-[#a0b0c8]">
            <span className="font-display font-semibold text-[#f0e6d2] tracking-wide">Villain Codex</span>
            <span className="font-mono tabular-nums text-[#c89b3c]">{filteredVillains.length} shown</span>
          </div>

          {filteredVillains.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-[#f0e6d2]">No villains match your filters</p>
              <p className="text-xs text-[#a0b0c8]">
                {sourceFilter === 'homebrew'
                  ? 'You have not created a custom homebrew villain yet.'
                  : 'Try clearing your search query or switching regions.'}
              </p>
              {sourceFilter === 'homebrew' ? (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="hextech-btn-gold px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First Villain</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSourceFilter('all');
                    setRegionFilter('All');
                    setThreatFilter('All');
                  }}
                  className="px-3 py-1.5 rounded text-xs font-medium bg-[#091428] hover:bg-[#122645] border border-[#785a28]/60 text-[#f0e6d2] cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#1e3550]/60 max-h-[680px] overflow-y-auto">
              {filteredVillains.map((v) => {
                const isSelected = activeVillain?.id === v.id;
                const rowAccent = ACCENT_STYLES[v.accentColor || 'crimson'];
                const rowPortrait = resolvePortrait(v);
                const threatLevel = resolveThreatLevel(v);
                const threatMeta = getThreatLevelMeta(threatLevel);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(v.id);
                      setConfirmDeleteId(null);
                    }}
                    className={`w-full text-left px-3.5 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0f223d] shadow-[inset_0_0_16px_rgba(10,200,185,0.12)]'
                        : 'hover:bg-[#0d1c33]'
                    }`}
                  >
                    {/* Crest or Uploaded Portrait */}
                    <div
                      className={`w-10 h-10 mt-0.5 rounded border ${isSelected ? 'border-[#0ac8b9]' : rowAccent.subtleBorder} ${rowAccent.crestBg} overflow-hidden flex items-center justify-center shrink-0`}
                    >
                      {rowPortrait ? (
                        <img
                          src={rowPortrait}
                          alt={v.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className={`font-display font-bold text-sm ${rowAccent.crestText}`}>
                          {v.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold truncate ${
                            isSelected ? 'text-[#0ac8b9]' : 'text-[#f0e6d2]'
                          }`}
                        >
                          {v.name}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[#c89b3c] shrink-0">
                          {v.cr}
                        </span>
                      </div>
                      <p className="text-xs text-[#a0b0c8] truncate">{v.epithet}</p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8a9cb5] mt-0.5 truncate">
                        <span>{v.region}</span>
                        <span aria-hidden="true">·</span>
                        <span className={rowAccent.text}>{v.threatTier}</span>
                        {v.isHomebrew && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#c89b3c] font-medium">Homebrew</span>
                          </>
                        )}
                      </div>

                      {/* Threat Level Campaign Impact Progress Bar */}
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                          <span className="text-[#8a9cb5] uppercase tracking-wider">Threat Level</span>
                          <span className={`font-semibold ${threatMeta.textClass}`}>
                            {threatLevel}% · {threatMeta.label}
                          </span>
                        </div>
                        <div
                          className="w-full h-1.5 rounded-full bg-[#010a13] border border-[#1e3550]/80 overflow-hidden"
                          role="progressbar"
                          aria-label={`${v.name} Threat Level`}
                          aria-valuenow={threatLevel}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${threatMeta.barClass} ${threatMeta.glowClass}`}
                            style={{ width: `${Math.max(4, threatLevel)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Full Villain Dossier */}
        <div className="lg:col-span-8 hextech-panel overflow-hidden">
          {!activeVillain ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-base font-display text-[#f0e6d2]">Select a villain to inspect their dossier</p>
              <p className="text-xs text-[#a0b0c8]">
                Browse canon League of Legends villains or build your own homebrew boss.
              </p>
            </div>
          ) : (
            <div>
              {/* Dossier Hero Header */}
              <div className="p-5 sm:p-6 border-b border-[#785a28]/40 bg-gradient-to-b from-[#0c1a30]/90 to-[#091428]/70 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="relative shrink-0 group">
                      <div
                        className={`w-20 h-20 sm:w-24 sm:h-24 rounded-lg border-2 ${activePortrait ? 'border-[#c89b3c]' : accent.subtleBorder} ${accent.crestBg} overflow-hidden flex items-center justify-center shadow-[0_0_20px_rgba(1,10,19,0.7)]`}
                      >
                        {activePortrait ? (
                          <img
                            src={activePortrait}
                            alt={activeVillain.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className={`font-display font-bold text-2xl ${accent.crestText}`}>
                            {activeVillain.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      {dmUnlocked && (
                        <button
                          type="button"
                          onClick={() => portraitInputRef.current?.click()}
                          disabled={isUploadingPortrait}
                          title="Admin: Upload or replace villain portrait image"
                          className="absolute inset-0 bg-[#010a13]/75 opacity-0 group-hover:opacity-100 focus:opacity-100 rounded-lg flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#0ac8b9] transition-opacity cursor-pointer"
                        >
                          <ImagePlus className="w-4 h-4" />
                          <span>{isUploadingPortrait ? 'Saving...' : 'Upload'}</span>
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#f0e6d2] tracking-tight">
                          {activeVillain.name}
                        </h3>
                        <span className="text-sm text-[#c89b3c] font-medium">
                          {activeVillain.epithet}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#a0b0c8]">
                        <span>{activeVillain.region}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeVillain.faction}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeVillain.archetype}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${accent.text}`}>{activeVillain.threatTier}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeVillain.alignment}</span>
                        {activeVillain.isHomebrew && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#c89b3c] font-medium">
                              Homebrew{activeVillain.createdBy ? ` by ${activeVillain.createdBy}` : ''}
                            </span>
                          </>
                        )}
                      </div>

                      {activeVillain.quote && (
                        <p className="text-sm italic text-[#f0e6d2]/85 pt-1">
                          “{activeVillain.quote}”
                        </p>
                      )}

                      {/* Admin Portrait Controls */}
                      {dmUnlocked && (
                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          <button
                            type="button"
                            id="admin-upload-villain-portrait-btn"
                            disabled={isUploadingPortrait}
                            onClick={() => portraitInputRef.current?.click()}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#010a13] hover:bg-[#0f223d] border border-[#0ac8b9]/60 text-[#0ac8b9] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>
                              {isUploadingPortrait
                                ? 'Uploading...'
                                : activePortrait
                                ? 'Change Portrait'
                                : 'Upload Portrait'}
                            </span>
                          </button>
                          {activePortrait && (
                            <button
                              type="button"
                              onClick={() => handleResetPortrait(activeVillain)}
                              className="px-2 py-1 rounded text-[11px] font-medium bg-[#010a13] hover:bg-red-950/50 border border-[#1e3550] hover:border-red-700/60 text-[#a0b0c8] hover:text-red-300 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              title="Remove custom portrait"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dossier Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleAddToInitiative(e, activeVillain)}
                      className="px-3 py-1.5 rounded text-xs font-medium bg-[#010a13] hover:bg-[#132642] border border-[#785a28]/70 text-[#f0e6d2] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5 text-red-400" />
                      <span>Add to Initiative</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyStatBlock(activeVillain)}
                      className="px-3 py-1.5 rounded text-xs font-medium bg-[#010a13] hover:bg-[#132642] border border-[#1e3550] hover:border-[#c89b3c]/70 text-[#f0e6d2] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#c89b3c]" />
                      <span>Copy</span>
                    </button>

                    {!activeVillain.isHomebrew ? (
                      <button
                        type="button"
                        onClick={() => handleCloneToHomebrew(activeVillain)}
                        className="px-3 py-1.5 rounded text-xs font-medium bg-[#010a13] hover:bg-[#132642] border border-[#1e3550] hover:border-[#c89b3c]/70 text-[#f0e6d2] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CopyPlus className="w-3.5 h-3.5 text-[#c89b3c]" />
                        <span>Clone to Homebrew</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(activeVillain)}
                          className="px-3 py-1.5 rounded text-xs font-medium bg-[#010a13] hover:bg-[#132642] border border-[#1e3550] hover:border-[#c89b3c]/70 text-[#f0e6d2] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#c89b3c]" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === activeVillain.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteHomebrew(activeVillain.id)}
                            className="px-3 py-1.5 rounded text-xs font-semibold bg-red-700 hover:bg-red-600 text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Confirm Delete</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(activeVillain.id)}
                            className="px-3 py-1.5 rounded text-xs font-medium text-red-300 hover:text-red-200 hover:bg-red-950/40 border border-transparent hover:border-red-900/50 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Compact Combat Metric Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#785a28]/35">
                  <div>
                    <div className="text-[11px] text-[#a0b0c8]">Challenge Rating</div>
                    <div className="text-sm font-mono font-bold tabular-nums text-[#f0e6d2] mt-0.5">
                      {activeVillain.cr}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#a0b0c8]">Hit Points</div>
                    <div className="text-sm font-mono font-bold tabular-nums text-red-300 mt-0.5">
                      {activeVillain.hp} HP
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#a0b0c8]">Armor Class</div>
                    <div className="text-sm font-mono font-bold tabular-nums text-[#c89b3c] mt-0.5">
                      AC {activeVillain.ac}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#a0b0c8]">Movement Speed</div>
                    <div className="text-sm font-medium text-[#f0e6d2] mt-0.5 truncate" title={activeVillain.speed}>
                      {activeVillain.speed}
                    </div>
                  </div>
                </div>

                {/* Campaign Threat Level Impact Bar */}
                {(() => {
                  const activeThreat = resolveThreatLevel(activeVillain);
                  const activeThreatMeta = getThreatLevelMeta(activeThreat);
                  const hasOverride = typeof villainThreatLevels[activeVillain.id] === 'number';
                  return (
                    <div className="pt-3 border-t border-[#785a28]/35 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <Flame className={`w-3.5 h-3.5 ${activeThreatMeta.textClass}`} />
                          <span className="font-mono uppercase tracking-wider text-[11px] text-[#a0b0c8]">
                            Campaign Threat Level
                          </span>
                          <span className={`font-mono font-bold tabular-nums ${activeThreatMeta.textClass}`}>
                            {activeThreat}% · {activeThreatMeta.label}
                          </span>
                        </div>

                        {dmUnlocked && (
                          <div className="flex items-center gap-1.5 text-[11px] font-mono">
                            <button
                              type="button"
                              onClick={() => handleUpdateThreatLevel(activeVillain, activeThreat - 10)}
                              className="px-2 py-0.5 rounded bg-[#010a13] hover:bg-[#132642] border border-[#1e3550] text-[#a0b0c8] hover:text-[#f0e6d2] cursor-pointer"
                              title="Reduce campaign impact by 10%"
                            >
                              -10%
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={activeThreat}
                              aria-label="Adjust villain campaign threat level"
                              onChange={(e) => handleUpdateThreatLevel(activeVillain, Number(e.target.value))}
                              className="w-24 sm:w-28 accent-[#c89b3c] cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateThreatLevel(activeVillain, activeThreat + 10)}
                              className="px-2 py-0.5 rounded bg-[#010a13] hover:bg-red-950/50 border border-[#785a28]/70 text-[#f0e6d2] cursor-pointer"
                              title="Escalate campaign impact by 10%"
                            >
                              +10%
                            </button>
                            {hasOverride && (
                              <button
                                type="button"
                                onClick={() => handleResetThreatLevel(activeVillain)}
                                className="p-1 rounded bg-[#010a13] hover:bg-[#132642] border border-[#1e3550] text-[#a0b0c8] hover:text-[#0ac8b9] cursor-pointer"
                                title="Reset Threat Level to baseline"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        className="w-full h-2 rounded-full bg-[#010a13] border border-[#1e3550] overflow-hidden"
                        role="progressbar"
                        aria-label={`${activeVillain.name} Campaign Threat Level`}
                        aria-valuenow={activeThreat}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${activeThreatMeta.barClass} ${activeThreatMeta.glowClass}`}
                          style={{ width: `${Math.max(3, activeThreat)}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Dossier Sub-Navigation */}
              <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-[#785a28]/35 bg-[#010a13]/85 overflow-x-auto">
                {(
                  [
                    { id: 'lore', label: 'Lore & Backstory', icon: BookOpen },
                    { id: 'abilities', label: `Powers & Abilities (${activeVillain.abilities.length})`, icon: Flame },
                    { id: 'stats', label: 'Combat Stat Block', icon: Shield },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = dossierTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDossierTab(t.id)}
                      className={`px-3.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#091428] text-[#0ac8b9] border border-[#0ac8b9]/60 shadow-[0_0_12px_rgba(10,200,185,0.18)]'
                          : 'text-[#a0b0c8] hover:text-[#f0e6d2] hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dossier Body Content */}
              <div className="p-5 sm:p-6 space-y-6">
                {/* TAB 1: LORE & BACKSTORY */}
                {dossierTab === 'lore' && (
                  <div className="space-y-6">
                    {/* Summary */}
                    <p className="text-sm sm:text-[15px] text-[#f0e6d2] leading-relaxed font-medium">
                      {activeVillain.summary}
                    </p>

                    {/* Backstory */}
                    <section className="space-y-2.5 pt-4 border-t border-[var(--line)]">
                      <h4 className="font-display font-semibold text-base text-[var(--gold-bright)]">
                        Backstory &amp; Runeterra Origins
                      </h4>
                      <div className="space-y-3 text-sm text-[#f0e6d2]/90 leading-relaxed max-w-prose">
                        {activeVillain.backstory.split(/\n\n+/).map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                    </section>

                    {/* Motives & Campaign Hooks */}
                    <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--line)]">
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold text-[#c89b3c] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Motives, Schemes &amp; Campaign Hooks</span>
                        </h4>
                        <p className="text-sm text-[#f0e6d2]/85 leading-relaxed">
                          {activeVillain.motivesAndSchemes}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold text-[#c89b3c] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          <span>Allies, Thralls &amp; Sworn Rivals</span>
                        </h4>
                        <p className="text-sm text-[#f0e6d2]/85 leading-relaxed">
                          {activeVillain.alliesAndRivals}
                        </p>
                      </div>
                    </section>

                    {/* Stronghold / Lair */}
                    <section className="pt-4 border-t border-[var(--line)] space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#c89b3c] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Known Domain &amp; Lair</span>
                      </h4>
                      <p className="text-sm text-[#f0e6d2]/90">{activeVillain.lair}</p>
                    </section>

                    {/* Signature Artifacts & Loot Drops */}
                    <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--line)]">
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-[#c89b3c]">Signature Weapons &amp; Relics</h4>
                        {activeVillain.signatureItems.length > 0 ? (
                          <ul className="space-y-1.5 text-sm text-[#f0e6d2]/85">
                            {activeVillain.signatureItems.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-[#c89b3c]" aria-hidden="true">–</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-[var(--parchment-dim)]">None listed.</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-[#c89b3c]">Defeat Spoils &amp; Loot Drops</h4>
                        {activeVillain.lootDrops.length > 0 ? (
                          <ul className="space-y-1.5 text-sm text-[#f0e6d2]/85">
                            {activeVillain.lootDrops.map((drop, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-[#c89b3c]" aria-hidden="true">–</span>
                                <span>{drop}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-[var(--parchment-dim)]">DM discretion.</p>
                        )}
                      </div>
                    </section>
                  </div>
                )}

                {/* TAB 2: POWERS & ABILITIES */}
                {dossierTab === 'abilities' && (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <h4 className="font-display font-semibold text-base text-[var(--gold-bright)]">
                        Dark Powers &amp; Fighting Style
                      </h4>
                      <p className="text-sm text-[#f0e6d2]/90 leading-relaxed max-w-prose">
                        {activeVillain.powersSummary}
                      </p>
                    </div>

                    <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                      {activeVillain.abilities.map((ab) => (
                        <div key={ab.id} className="py-4 space-y-1.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className={`font-mono text-xs font-bold ${accent.text}`}>
                                [{ab.slot}]
                              </span>
                              <h5 className="text-base font-semibold text-[#f0e6d2]">{ab.name}</h5>
                              <span className="text-xs text-[var(--parchment-dim)]">
                                · {ab.type}
                              </span>
                            </div>
                          </div>

                          <p className="text-xs font-mono text-amber-200/95 leading-relaxed">
                            {ab.mechanics}
                          </p>

                          <p className="text-sm text-[#f0e6d2]/85 leading-relaxed max-w-prose">
                            {ab.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 3: COMBAT STAT BLOCK */}
                {dossierTab === 'stats' && (
                  <div className="space-y-6">
                    {/* Ability Scores Grid */}
                    <div>
                      <h4 className="font-display font-semibold text-base text-[var(--gold-bright)] mb-3">
                        Ability Scores
                      </h4>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                        {(
                          [
                            ['str', 'STR'],
                            ['dex', 'DEX'],
                            ['con', 'CON'],
                            ['int', 'INT'],
                            ['wis', 'WIS'],
                            ['cha', 'CHA'],
                          ] as const
                        ).map(([key, label]) => {
                          const score = activeVillain.stats[key];
                          return (
                            <div
                              key={key}
                              className="bg-[#090d14] border border-[var(--line)] rounded-lg p-3 text-center"
                            >
                              <div className="text-[11px] font-mono text-[var(--parchment-dim)]">
                                {label}
                              </div>
                              <div className="text-lg font-mono font-bold tabular-nums text-[#f0e6d2] mt-0.5">
                                {score}
                              </div>
                              <div className="text-xs font-mono tabular-nums text-[#c89b3c]">
                                {formatMod(score)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Resistances & Weaknesses */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--line)]">
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold text-[#c89b3c]">
                          Resistances, Immunities &amp; Traits
                        </h4>
                        <p className="text-sm text-[#f0e6d2]/90 leading-relaxed">
                          {activeVillain.resistances}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold text-red-300">
                          Weaknesses &amp; Tactical Counterplay
                        </h4>
                        <p className="text-sm text-[#f0e6d2]/90 leading-relaxed">
                          {activeVillain.weaknesses}
                        </p>
                      </div>
                    </div>

                    {/* Quick Ability Reference Table */}
                    <div className="pt-4 border-t border-[var(--line)] space-y-2.5">
                      <h4 className="text-xs font-semibold text-[#c89b3c]">
                        Quick Combat Action Reference
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[var(--line)] text-[var(--parchment-dim)]">
                              <th className="py-2 pr-3 font-medium">Slot</th>
                              <th className="py-2 pr-3 font-medium">Ability</th>
                              <th className="py-2 font-medium">Tabletop Mechanics</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--line)]/60">
                            {activeVillain.abilities.map((ab) => (
                              <tr key={ab.id}>
                                <td className={`py-2 pr-3 font-mono font-semibold whitespace-nowrap ${accent.text}`}>
                                  {ab.slot}
                                </td>
                                <td className="py-2 pr-3 font-medium text-[#f0e6d2] whitespace-nowrap">
                                  {ab.name}
                                </td>
                                <td className="py-2 font-mono text-amber-200/90 leading-relaxed">
                                  {ab.mechanics}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Homebrew Villain Creator / Editor Modal */}
      {isCreatorOpen && (
        <HomebrewVillainModal
          initialVillain={editingVillain}
          onSave={handleSaveHomebrew}
          onClose={() => {
            setIsCreatorOpen(false);
            setEditingVillain(null);
          }}
        />
      )}
    </div>
  );
};
