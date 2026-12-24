import React, { useMemo, useState } from 'react';
import { CampaignState, Character, ChampionMasteryStats } from '../types';
import {
  MASTERY_THRESHOLDS,
  TITLE_CATEGORIES,
  TitleCategory,
  TitleRarity,
  UNLOCKABLE_TITLES,
  evaluateUnlockedTitles,
} from '../data/masteryTitlesData';
import { MasteryCrestBadge } from './MasteryCrestBadge';
import {
  Award,
  Check,
  Crown,
  Flame,
  Lock,
  Plus,
  Search,
  Sparkles,
  Swords,
  Compass,
  ScrollText,
  Trophy,
  Hammer,
  X,
} from 'lucide-react';

interface MasteryAndTitlesPanelProps {
  character: Character;
  campaign: CampaignState;
  onUpdateCharacter: (updated: Character) => void;
  onNotify?: (msg: string) => void;
}

const RARITY_STYLES: Record<TitleRarity, { text: string; border: string; glow: string }> = {
  Common: {
    text: 'text-slate-300',
    border: 'border-slate-600/70',
    glow: '',
  },
  Rare: {
    text: 'text-sky-300',
    border: 'border-sky-500/60',
    glow: '',
  },
  Epic: {
    text: 'text-purple-300',
    border: 'border-purple-500/65',
    glow: 'shadow-[0_0_12px_rgba(168,85,247,0.16)]',
  },
  Legendary: {
    text: 'text-amber-300',
    border: 'border-[#c89b3c]/80',
    glow: 'shadow-[0_0_14px_rgba(200,155,60,0.22)]',
  },
  Mythic: {
    text: 'text-[#0ac8b9]',
    border: 'border-[#0ac8b9]/85',
    glow: 'shadow-[0_0_16px_rgba(10,200,185,0.26)]',
  },
};

export const MasteryAndTitlesPanel: React.FC<MasteryAndTitlesPanelProps> = ({
  character,
  campaign,
  onUpdateCharacter,
  onNotify,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | TitleCategory>('All');
  const [filterMode, setFilterMode] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [customRegionInput, setCustomRegionInput] = useState('');

  const { stats, mastery, unlockedIds } = useMemo(
    () => evaluateUnlockedTitles(character, campaign),
    [character, campaign]
  );

  const equippedTitleName = character.equippedTitle || '';

  const filteredTitles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UNLOCKABLE_TITLES.filter((def) => {
      if (selectedCategory !== 'All' && def.category !== selectedCategory) return false;
      const isUnlocked = unlockedIds.has(def.id);
      if (filterMode === 'unlocked' && !isUnlocked) return false;
      if (filterMode === 'locked' && isUnlocked) return false;
      if (
        q &&
        !def.name.toLowerCase().includes(q) &&
        !def.requirementText.toLowerCase().includes(q) &&
        !def.description.toLowerCase().includes(q) &&
        !def.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      const aUnlocked = unlockedIds.has(a.id) ? 1 : 0;
      const bUnlocked = unlockedIds.has(b.id) ? 1 : 0;
      if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
      return 0;
    });
  }, [selectedCategory, filterMode, searchQuery, unlockedIds]);

  const bumpMilestone = (
    field:
      | 'totalCrits'
      | 'bossesSlain'
      | 'enemiesSlain'
      | 'questsFinished'
      | 'battlesWon'
      | 'shutdownsClaimed',
    delta: number,
    label: string
  ) => {
    const nextStats: ChampionMasteryStats = {
      ...stats,
      [field]: Math.max(0, (stats[field] || 0) + delta),
    };
    const nextChar: Character = {
      ...character,
      mastery: nextStats,
    };
    const evaluated = evaluateUnlockedTitles(nextChar, campaign);
    const mergedUnlocked = Array.from(evaluated.unlockedIds);

    onUpdateCharacter({
      ...nextChar,
      mastery: evaluated.stats,
      unlockedTitles: mergedUnlocked,
    });
    if (delta > 0 && onNotify) {
      onNotify(`${character.name}: +${delta} ${label} logged toward Mastery Lv.${evaluated.mastery.level}!`);
    }
  };

  const handleAddVisitedRegion = () => {
    const trimmed = customRegionInput.trim();
    if (!trimmed) return;
    if (stats.regionsVisited.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      setCustomRegionInput('');
      return;
    }
    const nextStats: ChampionMasteryStats = {
      ...stats,
      regionsVisited: [...stats.regionsVisited, trimmed],
    };
    const nextChar: Character = { ...character, mastery: nextStats };
    const evaluated = evaluateUnlockedTitles(nextChar, campaign);
    onUpdateCharacter({
      ...nextChar,
      mastery: evaluated.stats,
      unlockedTitles: Array.from(evaluated.unlockedIds),
    });
    setCustomRegionInput('');
    onNotify?.(`Recorded region "${trimmed}" in ${character.name}'s Mastery Atlas.`);
  };

  const handleEquipTitle = (titleName: string) => {
    const isAlreadyEquipped = equippedTitleName === titleName;
    const nextEquipped = isAlreadyEquipped ? '' : titleName;
    onUpdateCharacter({
      ...character,
      equippedTitle: nextEquipped,
      title: nextEquipped || character.title,
      unlockedTitles: Array.from(unlockedIds),
      mastery: stats,
    });
    onNotify?.(
      nextEquipped
        ? `${character.name} equipped title: "${nextEquipped}"`
        : `${character.name} unequipped active mastery title.`
    );
  };

  const milestoneCards: Array<{
    key:
      | 'totalCrits'
      | 'bossesSlain'
      | 'enemiesSlain'
      | 'questsFinished'
      | 'battlesWon'
      | 'shutdownsClaimed';
    label: string;
    value: number;
    ptsEach: number;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      key: 'totalCrits',
      label: 'Critical Strikes',
      value: stats.totalCrits,
      ptsEach: 28,
      icon: <Sparkles className="w-3.5 h-3.5 text-amber-300" />,
      accent: 'text-amber-300',
    },
    {
      key: 'bossesSlain',
      label: 'Bosses Slain',
      value: stats.bossesSlain,
      ptsEach: 140,
      icon: <Crown className="w-3.5 h-3.5 text-rose-400" />,
      accent: 'text-rose-300',
    },
    {
      key: 'enemiesSlain',
      label: 'Foes Defeated',
      value: stats.enemiesSlain,
      ptsEach: 24,
      icon: <Swords className="w-3.5 h-3.5 text-orange-300" />,
      accent: 'text-orange-200',
    },
    {
      key: 'questsFinished',
      label: 'Quests Finished',
      value: stats.questsFinished,
      ptsEach: 90,
      icon: <ScrollText className="w-3.5 h-3.5 text-[#0ac8b9]" />,
      accent: 'text-[#0ac8b9]',
    },
    {
      key: 'battlesWon',
      label: 'Arena Victories',
      value: stats.battlesWon,
      ptsEach: 70,
      icon: <Trophy className="w-3.5 h-3.5 text-emerald-300" />,
      accent: 'text-emerald-300',
    },
    {
      key: 'shutdownsClaimed',
      label: 'Shutdowns Claimed',
      value: stats.shutdownsClaimed,
      ptsEach: 110,
      icon: <Flame className="w-3.5 h-3.5 text-yellow-300" />,
      accent: 'text-yellow-300',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Mastery Crest Hero Card */}
      <div className="rounded-lg border border-[#c89b3c]/70 bg-gradient-to-br from-[#09182e] via-[#040d1a] to-[#020812] p-4 sm:p-5 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-12 w-48 h-48 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: mastery.accentHex }}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-5">
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-xl bg-[#010a13]/90 border border-[#c89b3c]/60 shadow-[0_0_24px_rgba(10,200,185,0.18)]">
              <MasteryCrestBadge level={mastery.level} size="lg" />
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#c89b3c]">
                Champion Mastery Level {mastery.level} · {mastery.rankName}
              </div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-[#f0e6d2] mt-0.5">
                {character.name}
                {equippedTitleName && (
                  <span className="text-[#0ac8b9] font-normal text-base sm:text-lg ml-2">
                    , {equippedTitleName}
                  </span>
                )}
              </h3>
              <div className="text-xs font-mono text-[#a0b0c8] mt-1 tabular-nums">
                {mastery.points.toLocaleString()} Mastery Points
                {mastery.nextThreshold
                  ? ` · ${(mastery.nextThreshold - mastery.points).toLocaleString()} pts to Mastery ${mastery.level + 1}`
                  : ' · Maximum Mastery Crest Achieved'}
              </div>
            </div>
          </div>

          {/* Right Side Quick Summary */}
          <div className="md:ml-auto flex flex-wrap items-center gap-4 border-t md:border-t-0 md:border-l border-[#1e3550] pt-3 md:pt-0 md:pl-5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                Titles Unlocked
              </div>
              <div className="font-mono font-bold text-xl text-[#f0e6d2] tabular-nums">
                {unlockedIds.size}
                <span className="text-xs text-[#a0b0c8] font-normal"> / {UNLOCKABLE_TITLES.length}</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                Regions Visited
              </div>
              <div className="font-mono font-bold text-xl text-[#0ac8b9] tabular-nums">
                {stats.regionsVisited.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#a0b0c8]">
                Masterworks
              </div>
              <div className="font-mono font-bold text-xl text-amber-300 tabular-nums">
                {stats.masterworksForged}
              </div>
            </div>
          </div>
        </div>

        {/* Mastery Crest Progression Track (Lv 1 -> 7) */}
        <div className="mt-4 pt-3 border-t border-[#1e3550]/80">
          <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
            <span className="text-[#a0b0c8]">Mastery Crest Progression (Lv.1 – Lv.7)</span>
            <span className="text-[#f0e6d2] font-bold tabular-nums">{mastery.progressPct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-[#010a13] border border-[#1e3550] overflow-hidden relative">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${mastery.progressPct}%`,
                background: `linear-gradient(90deg, ${mastery.secondaryHex}, ${mastery.accentHex})`,
              }}
            />
          </div>
          <div className="grid grid-cols-7 gap-1 mt-2">
            {MASTERY_THRESHOLDS.map((tier) => {
              const reached = mastery.level >= tier.level;
              return (
                <div
                  key={tier.level}
                  className={`text-center py-1 rounded border text-[10px] font-mono ${
                    reached
                      ? 'bg-[#0c1d36] border-[#c89b3c]/70 text-[#f0e6d2] font-bold'
                      : 'bg-[#010a13]/70 border-[#1e3550]/60 text-[#64748b]'
                  }`}
                >
                  M{tier.level}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Milestone Counters (Auto-tracked from Arena + Tabletop +1 Controls) */}
      <div className="rounded-lg border border-[#1e3550] bg-[#040c18]/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display font-bold text-sm text-[#f0e6d2] tracking-wide flex items-center gap-2">
              <Award className="w-4 h-4 text-[#c89b3c]" />
              Champion Milestones &amp; Tabletop Tracker
            </h4>
            <p className="text-[11px] text-[#a0b0c8]">
              Battle Arena crits, kills, victories, and shutdowns auto-increment here. Use +1 to log in-person tabletop feats.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {milestoneCards.map((m) => (
            <div
              key={m.key}
              className="rounded border border-[#1e3550] bg-[#010a13]/90 p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#a0b0c8] truncate">
                  {m.icon}
                  <span className="truncate">{m.label}</span>
                </div>
                <div className={`font-mono font-bold text-lg tabular-nums mt-0.5 ${m.accent}`}>
                  {m.value}
                  <span className="text-[10px] font-normal text-[#64748b] ml-1.5">
                    +{m.ptsEach}pt
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => bumpMilestone(m.key, 1, m.label)}
                className="px-2 py-1 rounded bg-[#0c1f38] border border-[#c89b3c]/60 hover:border-[#0ac8b9] text-[#f0e6d2] text-xs font-mono font-bold flex items-center gap-0.5 cursor-pointer shrink-0"
                title={`Log +1 ${m.label}`}
              >
                <Plus className="w-3 h-3" />1
              </button>
            </div>
          ))}
        </div>

        {/* Region Explorer Mini-Row */}
        <div className="pt-2 border-t border-[#1e3550]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#a0b0c8]">
            <Compass className="w-4 h-4 text-[#0ac8b9] shrink-0" />
            <span>
              Regions Visited ({stats.regionsVisited.length}):{' '}
              <span className="text-[#f0e6d2]">
                {stats.regionsVisited.length > 0
                  ? stats.regionsVisited.slice(0, 6).join(' · ') +
                    (stats.regionsVisited.length > 6 ? ` · +${stats.regionsVisited.length - 6} more` : '')
                  : 'Log a region to begin'}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              value={customRegionInput}
              onChange={(e) => setCustomRegionInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddVisitedRegion();
                }
              }}
              placeholder="Log region (e.g. Freljord)"
              className="bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1 text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none w-44"
            />
            <button
              type="button"
              onClick={handleAddVisitedRegion}
              className="px-2.5 py-1 rounded bg-[#0f223d] border border-[#0ac8b9]/70 text-[#0ac8b9] text-xs font-mono font-bold hover:bg-[#153154] cursor-pointer"
            >
              Log
            </button>
          </div>
        </div>
      </div>

      {/* 100 Unlockable Titles Vault */}
      <div className="rounded-lg border border-[#1e3550] bg-[#040c18]/90 p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1e3550] pb-3">
          <div>
            <h4 className="font-display font-bold text-base text-[#f0e6d2] flex items-center gap-2">
              <Hammer className="w-4 h-4 text-[#c89b3c]" />
              Runeterra Title Vault ({UNLOCKABLE_TITLES.length} Unlockable Titles)
            </h4>
            <p className="text-xs text-[#a0b0c8]">
              Equip any unlocked title to display it on your Character Sheet, Party Roster, and Battle Arena combatant card.
            </p>
          </div>

          {equippedTitleName && (
            <button
              type="button"
              onClick={() => handleEquipTitle(equippedTitleName)}
              className="px-2.5 py-1 rounded bg-[#010a13] border border-[#c89b3c]/70 text-xs font-mono text-[#f0e6d2] hover:border-rose-400 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <span>Equipped: {equippedTitleName}</span>
              <X className="w-3.5 h-3.5 text-rose-400" />
            </button>
          )}
        </div>

        {/* Search + Filter Controls */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#a0b0c8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all 100 titles (e.g. Baron Slayer, Hextech Savant, Shadow-Touched)..."
              className="w-full bg-[#010a13] border border-[#1e3550] rounded pl-8 pr-3 py-1.5 text-xs text-[#f0e6d2] focus:border-[#0ac8b9] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {(['all', 'unlocked', 'locked'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`px-2.5 py-1.5 rounded text-xs font-mono uppercase border cursor-pointer ${
                  filterMode === mode
                    ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9] font-bold'
                    : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8] hover:text-[#f0e6d2]'
                }`}
              >
                {mode === 'all'
                  ? `All (${UNLOCKABLE_TITLES.length})`
                  : mode === 'unlocked'
                  ? `Unlocked (${unlockedIds.size})`
                  : `Locked (${UNLOCKABLE_TITLES.length - unlockedIds.size})`}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#132946] border-[#c89b3c] text-[#f0e6d2] font-bold'
                : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8] hover:text-[#f0e6d2]'
            }`}
          >
            All Categories
          </button>
          {TITLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#132946] border-[#c89b3c] text-[#f0e6d2] font-bold'
                  : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8] hover:text-[#f0e6d2]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Title Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredTitles.map((def) => {
            const isUnlocked = unlockedIds.has(def.id);
            const isEquipped = equippedTitleName === def.name;
            const style = RARITY_STYLES[def.rarity];

            return (
              <div
                key={def.id}
                className={`rounded border p-3 flex flex-col justify-between gap-2 transition-colors ${
                  isEquipped
                    ? 'bg-[#0d2238] border-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.22)]'
                    : isUnlocked
                    ? `bg-[#071324] ${style.border} ${style.glow}`
                    : 'bg-[#010a13]/75 border-[#1e3550]/60 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-display font-bold text-sm leading-tight ${isUnlocked ? style.text : 'text-slate-400'}`}>
                      {def.name}
                    </span>
                    <span className="text-[10px] font-mono uppercase text-[#a0b0c8] shrink-0">
                      {def.rarity}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-[#c89b3c] mt-0.5">
                    {def.category}
                  </div>
                  <p className="text-[11px] text-[#a0b0c8] mt-1 leading-snug">
                    {def.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#1e3550]/70 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[#cbd5e1] leading-tight">
                    {def.requirementText}
                  </span>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => handleEquipTitle(def.name)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold shrink-0 flex items-center gap-1 cursor-pointer ${
                        isEquipped
                          ? 'bg-[#0ac8b9] text-[#010a13]'
                          : 'bg-[#0f223d] border border-[#c89b3c]/70 text-[#f0e6d2] hover:border-[#0ac8b9]'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-3 h-3" /> Equipped
                        </>
                      ) : (
                        'Equip'
                      )}
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1 shrink-0">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {filteredTitles.length === 0 && (
            <div className="col-span-full text-center py-8 text-xs font-mono text-[#a0b0c8]">
              No Runeterra titles match your current filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
