import React, { useState, useMemo, useEffect } from 'react';
import { Character } from '../types';
import {
  ALL_ARCHETYPES,
  ALL_RUNETERRA_REGIONS,
  ChampionArchetype,
  RuneterraRegion,
  SAMPLE_SYNERGY_CHARACTERS,
  evaluatePartySynergies,
  inferChampionArchetype,
  inferChampionRegion,
  suggestRosterAdditions,
} from '../data/synergyData';
import {
  Check,
  Copy,
  Layers,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Users,
  Wand2,
} from 'lucide-react';

interface SynergyBuilderViewProps {
  characters: Character[];
  onCreateCharacter: () => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opts?: any) => void;
}

export const SynergyBuilderView: React.FC<SynergyBuilderViewProps> = ({
  characters,
  onCreateCharacter,
  showToast,
  triggerBurst,
}) => {
  const [useSamplePreview, setUseSamplePreview] = useState<boolean>(characters.length < 2);
  const rosterPool = useMemo(
    () => (useSamplePreview ? SAMPLE_SYNERGY_CHARACTERS : characters),
    [useSamplePreview, characters]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    (characters.length >= 2 ? characters : SAMPLE_SYNERGY_CHARACTERS)
      .slice(0, 4)
      .map((c) => c.id)
  );
  const [regionOverrides, setRegionOverrides] = useState<Record<string, RuneterraRegion>>({});
  const [archetypeOverrides, setArchetypeOverrides] = useState<Record<string, ChampionArchetype>>({});
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Sync sample preview toggle automatically if party grows from <2 to >=2
  useEffect(() => {
    if (characters.length >= 2 && useSamplePreview) {
      setUseSamplePreview(false);
    }
  }, [characters.length]);

  // Keep selectedIds valid whenever rosterPool changes
  useEffect(() => {
    const validIds = new Set(rosterPool.map((c) => c.id));
    setSelectedIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      if (kept.length > 0) return kept;
      return rosterPool.slice(0, Math.min(4, rosterPool.length)).map((c) => c.id);
    });
  }, [rosterPool]);

  const selectedSquad = useMemo(() => {
    const idSet = new Set(selectedIds);
    return rosterPool.filter((c) => idSet.has(c.id));
  }, [rosterPool, selectedIds]);

  const evaluation = useMemo(
    () => evaluatePartySynergies(selectedSquad, regionOverrides, archetypeOverrides),
    [selectedSquad, regionOverrides, archetypeOverrides]
  );

  const recommendations = useMemo(
    () => suggestRosterAdditions(rosterPool, selectedIds, regionOverrides, archetypeOverrides),
    [rosterPool, selectedIds, regionOverrides, archetypeOverrides]
  );

  const totalActiveBonuses =
    evaluation.activeRegionalCount +
    evaluation.activeArchetypeSynergies.length +
    evaluation.activeLoreDuos.length;

  const toggleCharacter = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedIds(rosterPool.map((c) => c.id));
  };

  const handleClearSquad = () => {
    setSelectedIds([]);
  };

  const handleAutoBuildBest = (e: React.MouseEvent) => {
    if (rosterPool.length === 0) return;
    triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#c89b3c', '#0ac8b9', '#a855f7'] });

    // For parties up to 4, select all; for larger rosters, search best 4-champion combo
    if (rosterPool.length <= 4) {
      setSelectedIds(rosterPool.map((c) => c.id));
      showToast('Selected full party for maximum synergy coverage.');
      return;
    }

    let bestIds: string[] = rosterPool.slice(0, 4).map((c) => c.id);
    let bestScore = -1;
    const pool = rosterPool.slice(0, 12); // Cap combinatorial search safely

    for (let a = 0; a < pool.length; a++) {
      for (let b = a + 1; b < pool.length; b++) {
        for (let c = b + 1; c < pool.length; c++) {
          for (let d = c + 1; d < pool.length; d++) {
            const combo = [pool[a], pool[b], pool[c], pool[d]];
            const ev = evaluatePartySynergies(combo, regionOverrides, archetypeOverrides);
            const score =
              ev.activeRegionalCount * 3 +
              ev.activeArchetypeSynergies.length * 2 +
              ev.activeLoreDuos.length * 3 +
              ev.regionalSynergies.reduce((sum, r) => sum + (r.activeTier ? r.activeTier.threshold : 0), 0);
            if (score > bestScore) {
              bestScore = score;
              bestIds = combo.map((ch) => ch.id);
            }
          }
        }
      }
    }

    setSelectedIds(bestIds);
    showToast('Loaded optimal 4-champion synergy squad from your roster.');
  };

  const handleCopySummary = () => {
    const lines: string[] = [
      `Runeterra Party Synergy Summary (${selectedSquad.map((c) => c.name).join(', ')})`,
      '',
    ];

    const activeRegional = evaluation.regionalSynergies.filter((r) => r.activeTier);
    if (activeRegional.length > 0) {
      lines.push('Regional Alignments:');
      activeRegional.forEach((r) => {
        lines.push(`- ${r.def.region} (${r.count}) ${r.def.traitName} — ${r.activeTier!.title}: ${r.activeTier!.effect}`);
      });
      lines.push('');
    }

    if (evaluation.activeArchetypeSynergies.length > 0) {
      lines.push('Champion Archetype Doctrines:');
      evaluation.activeArchetypeSynergies.forEach((a) => {
        lines.push(`- ${a.name} (${a.subtitle}): ${a.effect}`);
      });
      lines.push('');
    }

    if (evaluation.activeLoreDuos.length > 0) {
      lines.push('Runeterra Lore Bonds:');
      evaluation.activeLoreDuos.forEach((l) => {
        lines.push(`- ${l.name} (${l.pairLabel}): ${l.effect}`);
      });
    }

    if (totalActiveBonuses === 0) {
      lines.push('No active party bonuses yet. Group at least 2 champions to unlock synergies.');
    }

    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedSummary(true);
    showToast('Copied active party synergy buffs to clipboard.');
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const avgLevel =
    selectedSquad.length > 0
      ? (selectedSquad.reduce((acc, c) => acc + (c.level || 1), 0) / selectedSquad.length).toFixed(1)
      : '0';
  const avgAc =
    selectedSquad.length > 0
      ? Math.round(selectedSquad.reduce((acc, c) => acc + (c.ac || 10), 0) / selectedSquad.length)
      : 0;

  return (
    <div className="space-y-5 animate-fade-in" id="synergy-builder-panel">
      {/* Top Toolbar */}
      <div className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] text-balance">
              Runeterra Party Synergy Builder
            </h3>
            <p className="text-xs text-[var(--parchment-dim)] leading-relaxed max-w-2xl">
              Group characters from your roster to preview tabletop party bonuses unlocked by shared Runeterra regions, complementary champion archetypes, and regional lore alliances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAutoBuildBest}
              className="px-3 py-1.5 rounded-lg bg-[var(--gold)] hover:brightness-110 text-stone-950 font-semibold text-xs flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Best Combo</span>
            </button>
            <button
              type="button"
              onClick={handleSelectAll}
              className="px-3 py-1.5 rounded-lg bg-[var(--bg)] hover:bg-black/60 border border-[var(--line)] text-[var(--parchment)] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleClearSquad}
              className="px-3 py-1.5 rounded-lg bg-[var(--bg)] hover:bg-black/60 border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              disabled={selectedSquad.length === 0}
              className="px-3 py-1.5 rounded-lg bg-[var(--bg)] hover:border-[var(--gold)] border border-[var(--line)] text-[var(--gold-bright)] text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
            >
              {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSummary ? 'Copied' : 'Copy Buffs'}</span>
            </button>
          </div>
        </div>

        {/* Sample Mode Notice when campaign roster has < 2 heroes */}
        {characters.length < 2 && (
          <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--parchment-dim)]">
              {useSamplePreview
                ? 'Showing 5 sample Runeterra champions because your roster currently has fewer than 2 characters.'
                : 'Add at least 2 characters to your party roster to unlock group synergies.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUseSamplePreview((prev) => !prev)}
                className="px-3 py-1 rounded bg-[var(--bg)] border border-[var(--line)] text-cyan-300 hover:border-cyan-400 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {useSamplePreview ? 'View My Roster' : 'Try Sample Squad'}
              </button>
              <button
                type="button"
                onClick={onCreateCharacter}
                className="px-3 py-1 rounded bg-amber-600/20 border border-amber-500/50 text-amber-200 hover:bg-amber-600/30 text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Character</span>
              </button>
            </div>
          </div>
        )}

        {/* Squad Summary Strip (Tabular Numerals, Unboxed Metadata) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[var(--line)]">
          <div>
            <div className="text-[11px] text-[var(--parchment-dim)]">Grouped Champions</div>
            <div className="font-mono tabular-nums text-base font-bold text-[var(--parchment)] mt-0.5">
              {selectedSquad.length} / {rosterPool.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--parchment-dim)]">Active Party Bonuses</div>
            <div className="font-mono tabular-nums text-base font-bold text-[var(--gold-bright)] mt-0.5">
              {totalActiveBonuses} Unlocked
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--parchment-dim)]">Squad Role Balance</div>
            <div className="font-mono tabular-nums text-xs text-[var(--parchment)] mt-1">
              {evaluation.roleCoverage.frontline} Front · {evaluation.roleCoverage.damage} Dmg · {evaluation.roleCoverage.support} Supp
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--parchment-dim)]">Average Power</div>
            <div className="font-mono tabular-nums text-xs text-[var(--parchment)] mt-1">
              Lv {avgLevel} · AC {avgAc}
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5 cols): Character Grouping Selector */}
        <div className="lg:col-span-5 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--line)]">
            <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--gold)]" />
              <span>Select Party Group</span>
            </h4>
            <span className="font-mono tabular-nums text-[11px] text-[var(--parchment-dim)]">
              Click to toggle · Adjust region or role
            </span>
          </div>

          {rosterPool.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-[var(--parchment-dim)]">
                No characters in your campaign roster yet.
              </p>
              <button
                type="button"
                onClick={onCreateCharacter}
                className="btn solid text-xs py-2 px-4 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Character</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]/60">
              {rosterPool.map((char) => {
                const isSelected = selectedIds.includes(char.id);
                const activeRegion = regionOverrides[char.id] || inferChampionRegion(char);
                const activeArchetype = archetypeOverrides[char.id] || inferChampionArchetype(char);
                const initials = (char.name || '?')
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    key={char.id}
                    className={`py-3 first:pt-1 last:pb-1 transition-colors ${
                      isSelected ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleCharacter(char.id)}
                        aria-pressed={isSelected}
                        className={`mt-0.5 w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--gold)] border-[var(--gold)] text-stone-950'
                            : 'bg-[var(--bg)] border-[var(--line)] text-transparent hover:border-[var(--gold)]'
                        }`}
                        title={isSelected ? `Remove ${char.name} from group` : `Add ${char.name} to group`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>

                      <div className="w-9 h-9 rounded-lg bg-[var(--bg)] border border-[var(--line)] overflow-hidden flex items-center justify-center text-xs font-display font-bold text-[var(--gold-bright)] shrink-0">
                        {char.portrait ? (
                          <img
                            src={char.portrait}
                            alt={char.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCharacter(char.id)}
                            className="font-display font-bold text-sm text-[var(--parchment)] hover:text-[var(--gold-bright)] truncate text-left cursor-pointer"
                          >
                            {char.name}
                          </button>
                          <span className="font-mono tabular-nums text-[11px] text-[var(--parchment-dim)] shrink-0">
                            Lv {char.level || 1}
                          </span>
                        </div>

                        <div className="text-[11px] text-[var(--parchment-dim)] truncate">
                          {char.race} · {char.className}
                        </div>

                        {/* Inline Region & Archetype Alignment Selectors */}
                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <label className="block">
                            <span className="sr-only">Regional alignment for {char.name}</span>
                            <select
                              value={activeRegion}
                              onChange={(e) =>
                                setRegionOverrides((prev) => ({
                                  ...prev,
                                  [char.id]: e.target.value as RuneterraRegion,
                                }))
                              }
                              className="w-full bg-[var(--bg)] border border-[var(--line)] rounded px-2 py-1 text-[11px] text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                            >
                              {ALL_RUNETERRA_REGIONS.map((reg) => (
                                <option key={reg} value={reg}>
                                  {reg}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="block">
                            <span className="sr-only">Champion archetype for {char.name}</span>
                            <select
                              value={activeArchetype}
                              onChange={(e) =>
                                setArchetypeOverrides((prev) => ({
                                  ...prev,
                                  [char.id]: e.target.value as ChampionArchetype,
                                }))
                              }
                              className="w-full bg-[var(--bg)] border border-[var(--line)] rounded px-2 py-1 text-[11px] text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                            >
                              {ALL_ARCHETYPES.map((arch) => (
                                <option key={arch} value={arch}>
                                  {arch}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Smart Roster Recommendations */}
          {recommendations.length > 0 && (
            <div className="pt-3 border-t border-[var(--line)] space-y-2.5">
              <div className="text-xs font-display font-bold text-cyan-300">
                Recommended Additions from Roster
              </div>
              <div className="divide-y divide-[var(--line)]/50">
                {recommendations.slice(0, 3).map((rec) => (
                  <div key={rec.character.id} className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-[var(--parchment)] truncate">
                        {rec.character.name}{' '}
                        <span className="font-normal text-[var(--parchment-dim)]">
                          · {rec.region} · {rec.archetype}
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-300/90 leading-snug">
                        Unlocks: {rec.unlockedLabels.slice(0, 2).join(' / ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCharacter(rec.character.id)}
                      className="px-2.5 py-1 rounded bg-[var(--bg)] border border-[var(--line-gold)] text-[var(--gold-bright)] hover:bg-[var(--gold)]/15 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (7 cols): Live Party Bonuses & Synergy Breakdown */}
        <div className="lg:col-span-7 space-y-5">
          {selectedSquad.length < 2 ? (
            <div className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl p-8 text-center space-y-2">
              <Layers className="w-8 h-8 text-[var(--parchment-dim)] mx-auto opacity-60" />
              <h4 className="font-display font-bold text-base text-[var(--parchment)]">
                Select at least 2 champions to evaluate party synergies
              </h4>
              <p className="text-xs text-[var(--parchment-dim)] max-w-md mx-auto leading-relaxed">
                Check two or more characters on the left to unlock Runeterra regional trait tiers, archetype combat doctrines, and cross-regional lore bonds.
              </p>
            </div>
          ) : (
            <>
              {/* 1. Regional Alignments Section */}
              <section className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--line)]">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[var(--gold)]" />
                    <span>Regional Alignments</span>
                  </h4>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--parchment-dim)]">
                    {evaluation.activeRegionalCount} Active · {evaluation.regionalSynergies.length} Represented
                  </span>
                </div>

                <div className="divide-y divide-[var(--line)]/60">
                  {evaluation.regionalSynergies.map((entry) => {
                    const isUnlocked = entry.activeTier !== null;
                    return (
                      <div key={entry.def.region} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className={`font-display font-bold text-sm ${isUnlocked ? entry.def.accentText : 'text-[var(--parchment-dim)]'}`}>
                              {entry.def.region}
                            </span>
                            <span className="text-xs text-[var(--parchment)]">
                              {entry.def.traitName}
                            </span>
                          </div>
                          <div className="font-mono tabular-nums text-xs">
                            <span className={isUnlocked ? 'text-emerald-400 font-bold' : 'text-[var(--parchment-dim)]'}>
                              {entry.count} / {entry.nextTier ? entry.nextTier.threshold : entry.activeTier?.threshold}
                            </span>
                            <span className="text-[var(--parchment-dim)]">
                              {' '}· {isUnlocked ? `Active (${entry.activeTier!.title})` : 'Inactive'}
                            </span>
                          </div>
                        </div>

                        <div className="text-[11px] text-[var(--parchment-dim)]">
                          Members: {entry.members.join(', ')}
                        </div>

                        {entry.activeTier ? (
                          <p className="text-xs text-[var(--parchment)] leading-relaxed">
                            <strong className="text-[var(--gold-bright)]">{entry.activeTier.title}:</strong> {entry.activeTier.effect}
                          </p>
                        ) : (
                          entry.nextTier && (
                            <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                              At {entry.nextTier.threshold} champions ({entry.nextTier.title}): {entry.nextTier.effect}
                            </p>
                          )
                        )}

                        {entry.activeTier && entry.nextTier && (
                          <div className="text-[11px] text-cyan-300/90 font-mono tabular-nums">
                            Next tier at {entry.nextTier.threshold} ({entry.nextTier.title}): {entry.nextTier.effect}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2. Champion Archetype Doctrines */}
              <section className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--line)]">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Swords className="w-4 h-4 text-cyan-400" />
                    <span>Champion Archetype Doctrines</span>
                  </h4>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--parchment-dim)]">
                    {evaluation.activeArchetypeSynergies.length} Active
                  </span>
                </div>

                {evaluation.activeArchetypeSynergies.length === 0 ? (
                  <p className="text-xs text-[var(--parchment-dim)] py-2">
                    No archetype combo unlocked yet. Pair complementary roles like Vanguard + Enchanter, Vanguard + Marksman, or Arcane Mage + Assassin.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--line)]/60">
                    {evaluation.activeArchetypeSynergies.map((doctrine) => (
                      <div key={doctrine.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-display font-bold text-sm text-[var(--parchment)]">
                            {doctrine.name}
                          </span>
                          <span className="font-mono text-[11px] text-cyan-300">
                            {doctrine.subtitle}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--parchment)] leading-relaxed">
                          {doctrine.effect}
                        </p>
                        <p className="text-[11px] text-[var(--parchment-dim)]">
                          Tactical Note: {doctrine.tacticalTip}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Almost Unlocked Hints */}
                {evaluation.nearlyActiveArchetypeSynergies.length > 0 && (
                  <div className="pt-3 border-t border-[var(--line)] space-y-1.5">
                    <div className="text-[11px] font-semibold text-[var(--parchment-dim)]">
                      One Champion Away From Unlocking
                    </div>
                    <div className="space-y-1">
                      {evaluation.nearlyActiveArchetypeSynergies.map(({ def, missingLabel }) => (
                        <div key={def.id} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                          <span className="text-[var(--parchment-dim)]">
                            <strong className="text-[var(--parchment)]">{def.name}</strong> ({def.subtitle})
                          </span>
                          <span className="font-mono text-[11px] text-amber-300">
                            {missingLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* 3. Runeterra Lore Bonds */}
              <section className="bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--line)]">
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span>Cross-Regional Lore Bonds</span>
                  </h4>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--parchment-dim)]">
                    {evaluation.activeLoreDuos.length} Active
                  </span>
                </div>

                {evaluation.activeLoreDuos.length === 0 ? (
                  <p className="text-xs text-[var(--parchment-dim)] py-2">
                    Combine iconic regional pairs—such as Piltover + Zaun, Demacia + Freljord, Noxus + Ionia, Bilgewater + Shadow Isles, or Shurima + Ixtal—to activate cross-regional lore bonuses.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--line)]/60">
                    {evaluation.activeLoreDuos.map((duo) => (
                      <div key={duo.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-display font-bold text-sm text-purple-300">
                            {duo.name}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--gold-bright)]">
                            {duo.pairLabel}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--parchment)] leading-relaxed">
                          {duo.effect}
                        </p>
                        <p className="text-[11px] italic text-[var(--parchment-dim)]">
                          {duo.flavor}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
