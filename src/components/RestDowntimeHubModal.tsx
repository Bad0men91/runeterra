import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { ActiveRestBuff, Character } from '../types';
import { advanceCharacterItemEvolutions } from '../data/itemEvolutionData';
import { getNormalizedMasteryStats } from '../data/masteryTitlesData';
import {
  Flame,
  Moon,
  Sun,
  X,
  Hammer,
  FlaskConical,
  Eye,
  Swords,
  Heart,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface RestDowntimeHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  focusCharacterId?: string;
}

type CampActionId = ActiveRestBuff['actionId'];

interface CampActionOption {
  id: CampActionId;
  label: string;
  shortBenefit: string;
  longBenefit: string;
  icon: React.ReactNode;
  accentClass: string;
}

const CAMP_ACTIONS: CampActionOption[] = [
  {
    id: 'sharpen',
    label: 'Sharpen & Tune Gear',
    shortBenefit: '+2 Bonus Attack Damage until next rest (+1 Weapon Evolution stack)',
    longBenefit: '+3 Bonus Attack Damage until next rest (+2 Weapon Evolution stacks)',
    icon: <Hammer className="w-4 h-4 text-amber-300" />,
    accentClass: 'border-amber-400/70 bg-amber-950/35 text-amber-100',
  },
  {
    id: 'brew',
    label: 'Brew Consumables',
    shortBenefit: 'Adds 1 Campfire Health Tonic (2d4+2 HP) to inventory',
    longBenefit: 'Adds 1 Campfire Health Tonic + 1 Hextech Mana Draught to inventory',
    icon: <FlaskConical className="w-4 h-4 text-emerald-300" />,
    accentClass: 'border-emerald-400/70 bg-emerald-950/35 text-emerald-100',
  },
  {
    id: 'watch',
    label: 'Keep Watch',
    shortBenefit: 'Grants Advantage on your next Battle Arena Initiative roll',
    longBenefit: 'Grants Advantage on next Initiative + 6 Opening Shield in next fight',
    icon: <Eye className="w-4 h-4 text-sky-300" />,
    accentClass: 'border-sky-400/70 bg-sky-950/35 text-sky-100',
  },
  {
    id: 'spar',
    label: 'Campfire Spar',
    shortBenefit: 'Earns +40 Season 1 Battle Pass XP for the party',
    longBenefit: 'Earns +85 Season 1 Battle Pass XP + Mastery Combat Drill',
    icon: <Swords className="w-4 h-4 text-[#0ac8b9]" />,
    accentClass: 'border-[#0ac8b9]/75 bg-cyan-950/35 text-cyan-100',
  },
  {
    id: 'tend',
    label: 'Tend Wounds & Runes',
    shortBenefit: 'Grants +10 Opening Temp Shield in your next encounter',
    longBenefit: 'Grants +16 Opening Temp Shield & clears lingering conditions',
    icon: <Heart className="w-4 h-4 text-rose-300" />,
    accentClass: 'border-rose-400/70 bg-rose-950/35 text-rose-100',
  },
];

export const RestDowntimeHubModal: React.FC<RestDowntimeHubModalProps> = ({
  isOpen,
  onClose,
  focusCharacterId,
}) => {
  const { characters, campaign, saveCharacters, awardBattlePassXp, showToast, triggerBurst } =
    useCampaign();

  const [restType, setRestType] = useState<'short' | 'long'>('short');
  const [selectedActions, setSelectedActions] = useState<Record<string, CampActionId>>({});
  const [isApplying, setIsApplying] = useState(false);

  const participatingChars = focusCharacterId
    ? characters.filter((c) => c.id === focusCharacterId)
    : characters;

  useEffect(() => {
    if (!isOpen) return;
    setSelectedActions((prev) => {
      const next = { ...prev };
      participatingChars.forEach((c) => {
        if (!next[c.id]) next[c.id] = 'sharpen';
      });
      return next;
    });
  }, [isOpen, focusCharacterId, characters.length]);

  if (!isOpen) return null;

  const handleCompleteRest = async () => {
    if (participatingChars.length === 0) {
      showToast('Create a champion first to take a camp rest.');
      return;
    }
    setIsApplying(true);
    try {
      const now = new Date().toISOString();
      let totalSparBpXp = 0;
      const summaryParts: string[] = [];
      const updatedMap = new Map<string, Character>();

      for (const char of participatingChars) {
        const actionId = selectedActions[char.id] || 'sharpen';
        const hpHeal =
          restType === 'long'
            ? char.maxHp
            : Math.min(char.maxHp, char.hp + Math.max(4, Math.ceil(char.maxHp * 0.5)));
        const manaHeal =
          restType === 'long'
            ? char.maxMana
            : Math.min(char.maxMana, char.mana + Math.max(3, Math.ceil(char.maxMana * 0.5)));

        const nextInventory = [...(char.inventory || [])];
        let restBuff: ActiveRestBuff | null = null;
        let nextConditions = [...(char.conditions || [])];
        if (restType === 'long') {
          nextConditions = nextConditions.filter(
            (c) => !['exhausted', 'poisoned', 'fatigued'].includes(c.toLowerCase())
          );
        }

        if (actionId === 'sharpen') {
          const dmgBonus = restType === 'long' ? 3 : 2;
          restBuff = {
            id: `rest-${Date.now()}-${char.id}`,
            actionId: 'sharpen',
            name: 'Honed & Tuned Edge',
            restType,
            summary: `+${dmgBonus} Attack Damage until next rest`,
            attackDamageBonus: dmgBonus,
            appliedAt: now,
          };
          summaryParts.push(`${char.name}: +${dmgBonus} DMG`);
        } else if (actionId === 'brew') {
          nextInventory.push('Campfire Health Tonic (2d4+2 HP)');
          if (restType === 'long') {
            nextInventory.push('Hextech Mana Draught (+8 MP)');
          }
          restBuff = {
            id: `rest-${Date.now()}-${char.id}`,
            actionId: 'brew',
            name: 'Fresh Camp Brews',
            restType,
            summary:
              restType === 'long'
                ? 'Brewed Health Tonic & Mana Draught'
                : 'Brewed Campfire Health Tonic',
            appliedAt: now,
          };
          summaryParts.push(`${char.name}: Brewed Tonic`);
        } else if (actionId === 'watch') {
          const shield = restType === 'long' ? 6 : 0;
          restBuff = {
            id: `rest-${Date.now()}-${char.id}`,
            actionId: 'watch',
            name: 'Vigilant Watch',
            restType,
            summary:
              shield > 0
                ? 'Advantage on next Initiative · +6 Opening Shield'
                : 'Advantage on next Initiative roll',
            initiativeAdvantage: true,
            bonusTempHp: shield || undefined,
            appliedAt: now,
          };
          summaryParts.push(`${char.name}: Init Advantage`);
        } else if (actionId === 'spar') {
          const xp = restType === 'long' ? 85 : 40;
          totalSparBpXp += xp;
          restBuff = {
            id: `rest-${Date.now()}-${char.id}`,
            actionId: 'spar',
            name: 'Warm-Up Sparring',
            restType,
            summary: `+${xp} Battle Pass XP earned`,
            appliedAt: now,
          };
          summaryParts.push(`${char.name}: +${xp} Pass XP`);
        } else if (actionId === 'tend') {
          const shield = restType === 'long' ? 16 : 10;
          if (restType === 'long') nextConditions = [];
          restBuff = {
            id: `rest-${Date.now()}-${char.id}`,
            actionId: 'tend',
            name: 'Runic Restoration',
            restType,
            summary: `+${shield} Opening Shield in next combat`,
            bonusTempHp: shield,
            appliedAt: now,
          };
          summaryParts.push(`${char.name}: +${shield} Shield`);
        }

        const prevStats = getNormalizedMasteryStats(char, campaign);
        let nextChar: Character = {
          ...char,
          hp: hpHeal,
          mana: manaHeal,
          inventory: nextInventory,
          conditions: nextConditions,
          activeRestBuff: restBuff,
          mastery: {
            ...prevStats,
            restsTaken: prevStats.restsTaken + 1,
            masteryPoints: prevStats.masteryPoints + (actionId === 'spar' ? 35 : 18),
          },
        };

        // Sharpen/Tune Gear also advances weapon evolution progress!
        if (actionId === 'sharpen') {
          const evo = advanceCharacterItemEvolutions(nextChar, 'attack', restType === 'long' ? 2 : 1);
          nextChar = evo.updatedChar;
          if (evo.newlyMasterworked.length > 0) {
            summaryParts.push(`ORNN MASTERWORK: ${evo.newlyMasterworked[0].masterworkName}`);
          }
        }

        updatedMap.set(char.id, nextChar);
      }

      const nextAllCharacters = characters.map((c) => updatedMap.get(c.id) || c);
      await saveCharacters(nextAllCharacters);

      if (totalSparBpXp > 0) {
        await awardBattlePassXp(
          totalSparBpXp,
          `${restType === 'long' ? 'Long' : 'Short'} Rest Campfire Sparring`
        );
      }

      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, {
        count: 22,
        colors: ['#facc15', '#0ac8b9', '#fb923c'],
      });
      showToast(
        `${restType === 'long' ? 'Long Rest' : 'Short Rest'} complete — ${summaryParts.slice(0, 3).join(' · ')}`
      );
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Could not complete camp rest.');
    } finally {
      setIsApplying(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[105] bg-[#010a13]/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Rest and Downtime Hub"
    >
      <div
        className="hextech-panel max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border-[#c89b3c] shadow-[0_0_50px_rgba(1,10,19,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-[#1a1208] via-[#091428] to-[#071a26] border-b border-[#785a28]/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#010a13] border border-[#c89b3c] flex items-center justify-center text-amber-300 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#f0e6d2] truncate">
                Campfire Rest &amp; Downtime Hub
              </h2>
              <p className="text-xs text-[#a0b0c8] truncate">
                Choose a Short or Long Rest and assign one camp action per champion.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#010a13] border border-[#1e3550] text-[#a0b0c8] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Rest Hub"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Rest Type Segmented Switch */}
        <div className="px-5 pt-4 pb-3 border-b border-[#1e3550] bg-[#06101f] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#010a13] border border-[#1e3550]">
            <button
              type="button"
              onClick={() => setRestType('short')}
              className={`min-h-[40px] px-4 py-2 rounded-md text-xs font-display font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                restType === 'short'
                  ? 'bg-[#0f223d] text-[#0ac8b9] border border-[#0ac8b9]/70'
                  : 'text-[#a0b0c8] hover:text-white'
              }`}
            >
              <Sun className="w-4 h-4 shrink-0" />
              <span>Short Rest (1 Hr · 50% HP/MP)</span>
            </button>
            <button
              type="button"
              onClick={() => setRestType('long')}
              className={`min-h-[40px] px-4 py-2 rounded-md text-xs font-display font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                restType === 'long'
                  ? 'bg-[#1c1408] text-[#facc15] border border-[#c89b3c]'
                  : 'text-[#a0b0c8] hover:text-white'
              }`}
            >
              <Moon className="w-4 h-4 shrink-0" />
              <span>Long Rest (8 Hrs · Full HP/MP)</span>
            </button>
          </div>

          <div className="text-xs font-mono text-[#a0b0c8]">
            {participatingChars.length} Champion{participatingChars.length === 1 ? '' : 's'} at Camp
          </div>
        </div>

        {/* Per-Champion Camp Action Picker */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {participatingChars.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#a0b0c8]">
              No party champions found. Create a character in the Roster first.
            </div>
          ) : (
            participatingChars.map((char) => {
              const chosen = selectedActions[char.id] || 'sharpen';
              return (
                <div
                  key={char.id}
                  className="rounded-lg border border-[#1e3550] bg-[#071324]/90 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {char.portrait ? (
                        <img
                          src={char.portrait}
                          alt={char.name}
                          className="w-10 h-10 rounded-full object-cover border-2 border-[#c89b3c] shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#010a13] border-2 border-[#c89b3c] flex items-center justify-center font-display font-bold text-[#c89b3c] shrink-0">
                          {char.name.slice(0, 1)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[#f0e6d2] truncate">
                          {char.name}
                        </div>
                        <div className="text-xs font-mono text-[#a0b0c8] tabular-nums">
                          HP {char.hp}/{char.maxHp} · MP {char.mana}/{char.maxMana}
                        </div>
                      </div>
                    </div>

                    {char.activeRestBuff && (
                      <span className="text-[11px] font-mono text-[#0ac8b9]">
                        Current Buff: {char.activeRestBuff.name}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {CAMP_ACTIONS.map((act) => {
                      const active = chosen === act.id;
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() =>
                            setSelectedActions((prev) => ({ ...prev, [char.id]: act.id }))
                          }
                          className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                            active
                              ? act.accentClass
                              : 'bg-[#010a13]/75 border-[#1e3550] text-[#a0b0c8] hover:border-[#785a28] hover:text-[#f0e6d2]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            {act.icon}
                            {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <div className="font-display font-bold text-xs leading-snug">
                            {act.label}
                          </div>
                          <div className="text-[11px] leading-snug opacity-85">
                            {restType === 'long' ? act.longBenefit : act.shortBenefit}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 border-t border-[#1e3550] bg-[#06101f] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#a0b0c8] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#c89b3c] shrink-0" />
            <span>Buffs apply automatically in the Battle Arena and sync to cloud sheets.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded bg-[#010a13] border border-[#1e3550] text-xs font-semibold text-[#a0b0c8] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isApplying || participatingChars.length === 0}
              onClick={handleCompleteRest}
              className="min-h-[40px] hextech-btn-gold px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span>
                {isApplying
                  ? 'Applying Rest...'
                  : restType === 'long'
                    ? 'Complete Long Rest'
                    : 'Complete Short Rest'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
