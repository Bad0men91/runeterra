import React from 'react';
import { Character, SoloStoryProgress } from '../../types';
import { computeCharacterGearStats } from '../../utils/equipmentStats';
import {
  getXpThresholdForCurrentLevel,
  getXpThresholdForNextLevel,
  IRON_RUNESTONES,
} from '../../data/soloStoryData';
import {
  Shield,
  Heart,
  Sparkles,
  Swords,
  Coins,
  Backpack,
  ExternalLink,
  Award,
  Zap,
} from 'lucide-react';

interface SoloCharacterViewProps {
  character: Character;
  progress: SoloStoryProgress;
  onOpenFullSheet: () => void;
}

const STAT_META: Array<{ key: keyof Character['stats']; label: string }> = [
  { key: 'str', label: 'STR' },
  { key: 'dex', label: 'DEX' },
  { key: 'con', label: 'CON' },
  { key: 'int', label: 'INT' },
  { key: 'wis', label: 'WIS' },
  { key: 'cha', label: 'CHA' },
];

export const SoloCharacterView: React.FC<SoloCharacterViewProps> = ({
  character,
  progress,
  onOpenFullSheet,
}) => {
  const gear = computeCharacterGearStats(character);
  const curLevelXpFloor = getXpThresholdForCurrentLevel(character.level || 1);
  const nextXp = getXpThresholdForNextLevel(character.level || 1);
  const xpIntoLevel = Math.max(0, (character.xp || 0) - curLevelXpFloor);
  const xpLevelSpan = Math.max(1, nextXp - curLevelXpFloor);
  const xpPct = Math.min(100, Math.round((xpIntoLevel / xpLevelSpan) * 100));
  const hpPct = Math.min(100, Math.round(((character.hp || 0) / Math.max(1, gear.effectiveMaxHp)) * 100));
  const manaPct = Math.min(100, Math.round(((character.mana || 0) / Math.max(1, gear.effectiveMaxMana)) * 100));

  // Group duplicate loot items cleanly (e.g., "Refillable Health Potion ×2") so every enemy drop is clearly visible
  const groupedInventory = React.useMemo(() => {
    const counts = new Map<string, number>();
    (character.inventory || []).forEach((raw) => {
      const name = String(raw || '').trim();
      if (!name) return;
      counts.set(name, (counts.get(name) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, qty]) => ({ name, qty }));
  }, [character.inventory]);

  const proficientSkills = Object.entries(character.skills || {})
    .filter(([, val]) => Boolean(val))
    .map(([k]) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* LEFT COLUMN: Champion Portrait, Vitals, Core Stats */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-[#07111e]/92 border border-[#c89b3c]/50 rounded-xl p-4 shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
          <div className="flex items-start gap-4">
            <div className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-[#c89b3c] bg-[#010a13] shrink-0 shadow-[0_0_24px_rgba(200,155,60,0.3)]">
              {character.portrait ? (
                <img
                  src={character.portrait}
                  alt={character.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl font-display text-[#c89b3c]">
                  {character.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="absolute bottom-0 inset-x-0 bg-[#010a13]/85 text-center text-[10px] font-mono font-bold text-[#facc15] py-0.5 tabular-nums">
                LV {character.level || 1}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#f0e6d2] truncate">
                  {character.name}
                </h2>
                <button
                  type="button"
                  onClick={onOpenFullSheet}
                  className="px-2.5 py-1.5 rounded bg-[#0c1c30] hover:bg-[#132c4a] border border-[#0ac8b9]/60 text-[#0ac8b9] text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Full Sheet</span>
                </button>
              </div>
              <p className="text-xs text-[#a0b0c8] mt-0.5 truncate">
                {character.race} · {character.className}
                {character.equippedTitle ? ` · ${character.equippedTitle}` : ''}
              </p>

              {/* HP / Mana / XP Bars */}
              <div className="mt-3 space-y-2">
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-0.5">
                    <span className="text-emerald-300 flex items-center gap-1">
                      <Heart className="w-3 h-3" /> HP
                    </span>
                    <span className="tabular-nums text-[#f0e6d2]">
                      {character.hp} / {gear.effectiveMaxHp}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#010a13] border border-emerald-500/30 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-0.5">
                    <span className="text-cyan-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> MANA
                    </span>
                    <span className="tabular-nums text-[#f0e6d2]">
                      {character.mana} / {gear.effectiveMaxMana}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#010a13] border border-cyan-500/30 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-600 to-[#0ac8b9] transition-all duration-300"
                      style={{ width: `${manaPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-0.5">
                    <span className="text-amber-300 flex items-center gap-1">
                      <Zap className="w-3 h-3" /> XP TO LV {(character.level || 1) + 1}
                    </span>
                    <span className="tabular-nums text-[#f0e6d2]">
                      {character.xp || 0} / {nextXp}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#010a13] border border-[#c89b3c]/35 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#c89b3c] to-[#facc15] transition-all duration-300"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Combat Ratings Strip */}
          <div className="grid grid-cols-4 gap-2 mt-4 pt-3 border-t border-[#1e3550]">
            <div className="bg-[#040b14] border border-[#1e3550] rounded-lg p-2 text-center">
              <div className="text-[10px] font-mono text-[#7e91ab]">ARMOR AC</div>
              <div className="text-lg font-display font-bold text-[#f0e6d2] tabular-nums">{gear.effectiveAc}</div>
            </div>
            <div className="bg-[#040b14] border border-[#1e3550] rounded-lg p-2 text-center">
              <div className="text-[10px] font-mono text-[#7e91ab]">MAGIC RES</div>
              <div className="text-lg font-display font-bold text-cyan-300 tabular-nums">{gear.magicResist}</div>
            </div>
            <div className="bg-[#040b14] border border-[#1e3550] rounded-lg p-2 text-center">
              <div className="text-[10px] font-mono text-[#7e91ab]">ATK BONUS</div>
              <div className="text-lg font-display font-bold text-amber-300 tabular-nums">+{gear.attackBonus}</div>
            </div>
            <div className="bg-[#040b14] border border-[#1e3550] rounded-lg p-2 text-center">
              <div className="text-[10px] font-mono text-[#7e91ab]">ABILITY PWR</div>
              <div className="text-lg font-display font-bold text-fuchsia-300 tabular-nums">{gear.abilityPower}</div>
            </div>
          </div>

          {/* 6 Ability Scores */}
          <div className="grid grid-cols-6 gap-1.5 mt-3">
            {STAT_META.map((st) => {
              const score = Number(character.stats?.[st.key] ?? 10);
              const mod = Math.floor((score - 10) / 2);
              return (
                <div
                  key={st.key}
                  className="bg-[#091428] border border-[#785a28]/50 rounded-lg py-2 px-1 text-center"
                >
                  <div className="text-[10px] font-mono text-[#c89b3c]">{st.label}</div>
                  <div className="text-sm font-bold text-white tabular-nums">{score}</div>
                  <div className="text-[11px] font-mono text-[#0ac8b9] tabular-nums">
                    {mod >= 0 ? `+${mod}` : mod}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Synced Wallet */}
        <div className="bg-[#07111e]/92 border border-[#785a28]/60 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#c89b3c] flex items-center gap-2">
              <Coins className="w-4 h-4" />
              Live Synced Coin Purse
            </h3>
            <span className="text-[10px] font-mono text-emerald-300">Firestore Synced</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#040b14] border border-amber-500/35 rounded-lg p-2.5">
              <div className="text-[10px] font-mono text-amber-300/80">GOLD GEARS</div>
              <div className="text-lg font-mono font-bold text-[#facc15] tabular-nums">
                {character.wallet?.goldGears || 0}
              </div>
            </div>
            <div className="bg-[#040b14] border border-sky-500/35 rounded-lg p-2.5">
              <div className="text-[10px] font-mono text-sky-300/80">SILVER SERPENTS</div>
              <div className="text-lg font-mono font-bold text-sky-200 tabular-nums">
                {character.wallet?.silverSerpents || 0}
              </div>
            </div>
            <div className="bg-[#040b14] border border-cyan-500/35 rounded-lg p-2.5">
              <div className="text-[10px] font-mono text-cyan-300/80">HEX CRYSTALS</div>
              <div className="text-lg font-mono font-bold text-[#0ac8b9] tabular-nums">
                {character.wallet?.hexCrystals || 0}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Equipped Gear, Skills, Runestone Progress & Inventory */}
      <div className="lg:col-span-7 space-y-4">
        {/* Iron Return Runestone Tracker */}
        <div className="bg-[#07111e]/92 border border-emerald-500/45 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-2">
              <Award className="w-4 h-4" />
              Campaign I: The Iron Return · Runestones ({progress.runestonesCollected.length}/5)
            </h3>
            <span className="text-xs font-mono text-[#a0b0c8] tabular-nums">
              Chapter {progress.chapter} · {progress.battlesWonSolo || 0} Solo Wins
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {IRON_RUNESTONES.map((rs) => {
              const shattered = progress.runestonesCollected.includes(rs.id);
              return (
                <div
                  key={rs.id}
                  className={`rounded-lg p-2 border text-center transition-colors ${
                    shattered
                      ? 'bg-emerald-950/55 border-emerald-400/75 text-emerald-100'
                      : 'bg-[#040b14] border-[#1e3550] text-[#7e91ab]'
                  }`}
                >
                  <div className="text-lg leading-none mb-1">{rs.icon}</div>
                  <div className="text-[10px] font-semibold truncate">{rs.name.replace(' Anchor', '')}</div>
                  <div className="text-[9px] font-mono mt-0.5 uppercase">
                    {shattered ? 'Shattered' : 'Active'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Equipped Weapons & Armor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#07111e]/92 border border-[#1e3550] rounded-xl p-4">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#c89b3c] flex items-center gap-2 mb-2.5">
              <Swords className="w-4 h-4" />
              Equipped Weapons ({(character.equippedWeapons || []).length})
            </h3>
            {(character.equippedWeapons || []).length === 0 ? (
              <p className="text-xs text-[#7e91ab]">No weapons equipped yet. Visit the Solo Shop or defeat Story Bosses!</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {(character.equippedWeapons || []).map((w, idx) => (
                  <div
                    key={`${w.name}-${idx}`}
                    className="p-2.5 rounded-lg bg-[#040b14] border border-[#785a28]/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f0e6d2] truncate">{w.name}</div>
                      <div className="text-[10px] text-[#7e91ab] truncate">
                        {w.damageType} {w.properties ? `· ${w.properties}` : ''}
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-amber-300 shrink-0 tabular-nums">
                      {w.damageDice}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#07111e]/92 border border-[#1e3550] rounded-xl p-4">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#0ac8b9] flex items-center gap-2 mb-2.5">
              <Shield className="w-4 h-4" />
              Armor &amp; Trained Skills
            </h3>
            <div className="text-xs text-[#f0e6d2] bg-[#040b14] border border-[#1e3550] rounded-lg p-2.5 mb-2.5">
              <span className="text-[#7e91ab] font-mono text-[10px] uppercase block">Active Protection</span>
              <span className="font-semibold">{gear.armorName}</span>
              <span className="text-[#0ac8b9] font-mono ml-2">AC {gear.effectiveAc}</span>
              {gear.shieldName && <span className="text-amber-300 ml-2">+ {gear.shieldName}</span>}
            </div>
            <div className="text-[10px] font-mono uppercase text-[#7e91ab] mb-1.5">
              Proficient Skills ({proficientSkills.length})
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {proficientSkills.length === 0 ? (
                <span className="text-xs text-[#7e91ab]">No skill proficiencies selected yet.</span>
              ) : (
                proficientSkills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2 py-0.5 rounded bg-[#0c1c30] border border-[#0ac8b9]/35 text-[10px] text-[#f0e6d2]"
                  >
                    {sk}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Inventory Pack */}
        <div className="bg-[#07111e]/92 border border-[#1e3550] rounded-xl p-4">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#f0e6d2] flex items-center gap-2 mb-2.5">
            <Backpack className="w-4 h-4 text-[#c89b3c]" />
            Adventurer Pack &amp; Relics ({(character.inventory || []).length})
          </h3>
          {groupedInventory.length === 0 ? (
            <p className="text-xs text-[#7e91ab]">Your pack is empty. Earn loot from Story Mode, Arena Battles, or the Shop.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {groupedInventory.map(({ name, qty }, idx) => (
                <div
                  key={`${name}-${idx}`}
                  className="px-2.5 py-2 rounded bg-[#040b14] border border-[#1e3550] text-xs text-[#f0e6d2] flex items-center justify-between gap-1.5"
                  title={name}
                >
                  <span className="truncate">{name}</span>
                  {qty > 1 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#14253b] border border-[#c89b3c]/50 text-[10px] font-mono font-bold text-[#facc15] shrink-0 tabular-nums">
                      ×{qty}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
