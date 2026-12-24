import React, { useMemo, useState } from 'react';
import { Character, ItemEvolutionProgress } from '../types';
import {
  ITEM_EVOLUTION_TEMPLATES,
  advanceCharacterItemEvolutions,
  getEvolutionKey,
  matchEvolutionTemplate,
} from '../data/itemEvolutionData';
import { GENERATED_ART } from '../data/visualAssets';
import { Flame, Hammer, Plus, Sparkles, CheckCircle2 } from 'lucide-react';

interface OrnnMasterworkPanelProps {
  character: Character;
  onUpdateCharacter: (updated: Character) => void;
  onNotify?: (msg: string) => void;
}

export const OrnnMasterworkPanel: React.FC<OrnnMasterworkPanelProps> = ({
  character,
  onUpdateCharacter,
  onNotify,
}) => {
  const [selectedAttachItem, setSelectedAttachItem] = useState<string>('');

  const trackedEntries = useMemo(() => {
    const map: Record<string, ItemEvolutionProgress> = { ...(character.itemEvolutions || {}) };

    // Always display primary equipped weapon as ready for Ornn evolution
    if ((character.equippedWeapons || []).length > 0) {
      const primary = character.equippedWeapons[0];
      const key = getEvolutionKey(primary.name);
      if (!map[key]) {
        const tpl = matchEvolutionTemplate(primary.name);
        map[key] = {
          itemName: primary.name,
          templateId: tpl.id,
          currentStacks: primary.isMasterwork ? tpl.targetStacks : 0,
          targetStacks: tpl.targetStacks,
          isMasterwork: Boolean(primary.isMasterwork),
          masterworkName: primary.isMasterwork ? primary.name : tpl.masterworkName,
        };
      }
    }

    return Object.entries(map).map(([key, progress]) => {
      const template =
        ITEM_EVOLUTION_TEMPLATES.find((t) => t.id === progress.templateId) ||
        matchEvolutionTemplate(progress.itemName);
      return { key, progress, template };
    });
  }, [character.itemEvolutions, character.equippedWeapons]);

  const attachableCandidates = useMemo(() => {
    const existingKeys = new Set(trackedEntries.map((e) => e.key));
    const names: string[] = [];

    (character.equippedWeapons || []).forEach((w) => {
      if (w.name && !existingKeys.has(getEvolutionKey(w.name))) {
        names.push(w.name);
      }
    });
    (character.inventory || []).forEach((item) => {
      if (item && !existingKeys.has(getEvolutionKey(item)) && !names.includes(item)) {
        names.push(item);
      }
    });

    // Also include iconic League relics so players can quickly attune classics like Tear of the Goddess
    ['Tear of the Goddess', 'Infinity Edge', 'Trinity Force', "Luden's Tempest", 'Sunfire Aegis'].forEach(
      (classic) => {
        if (!existingKeys.has(getEvolutionKey(classic)) && !names.includes(classic)) {
          names.push(classic);
        }
      }
    );

    return names;
  }, [character.equippedWeapons, character.inventory, trackedEntries]);

  const handleAttuneItem = (itemName: string) => {
    const clean = itemName.trim();
    if (!clean) return;
    const key = getEvolutionKey(clean);
    const tpl = matchEvolutionTemplate(clean);
    const nextEvolutions: Record<string, ItemEvolutionProgress> = {
      ...(character.itemEvolutions || {}),
      [key]: {
        itemName: clean,
        templateId: tpl.id,
        currentStacks: 0,
        targetStacks: tpl.targetStacks,
        isMasterwork: false,
        masterworkName: tpl.masterworkName,
      },
    };
    onUpdateCharacter({
      ...character,
      itemEvolutions: nextEvolutions,
    });
    setSelectedAttachItem('');
    onNotify?.(`Attuned "${clean}" to Ornn's Living Forge (${tpl.conditionLabel}).`);
  };

  const handleAddStack = (key: string, triggerKind: 'crit' | 'attack' | 'spell' | 'round' | 'kill') => {
    const existing = character.itemEvolutions?.[key];
    let seededChar = character;
    if (!existing) {
      const entry = trackedEntries.find((e) => e.key === key);
      if (entry) {
        seededChar = {
          ...character,
          itemEvolutions: {
            ...(character.itemEvolutions || {}),
            [key]: entry.progress,
          },
        };
      }
    }

    const { updatedChar, newlyMasterworked } = advanceCharacterItemEvolutions(
      seededChar,
      triggerKind,
      1
    );
    onUpdateCharacter(updatedChar);

    if (newlyMasterworked.length > 0) {
      const forged = newlyMasterworked[0];
      onNotify?.(
        `ORNN MASTERWORK FORGED! ${forged.baseName} evolved into ${forged.masterworkName}!`
      );
    } else {
      onNotify?.(`Forge stack advanced! Progress saved to ${character.name}'s sheet.`);
    }
  };

  return (
    <div className="rounded-lg border border-orange-500/45 bg-[#050c17] overflow-hidden">
      {/* Illustrated Ornn Living Forge Header Banner */}
      <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-orange-500/40">
        <img
          src={GENERATED_ART.ornnMasterworkForge}
          alt="Ornn's subterranean Hearth-Home volcanic Masterwork forge"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040912]/95 via-[#070f1d]/75 to-[#160b07]/60" />
        <div className="absolute inset-0 p-4 flex flex-col justify-end">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-orange-300">
            <Hammer className="w-3.5 h-3.5 text-orange-400" />
            <span>Ornn’s Living Forge · Automatic Item Evolution</span>
          </div>
          <h4 className="font-display font-bold text-base sm:text-lg text-[#f0e6d2] mt-0.5">
            Item Evolution &amp; Ornn Masterworks
          </h4>
          <p className="text-[11px] text-[#cbd5e1] max-w-xl">
            Weapons &amp; relics stack automatically during Battle Arena strikes, crits, and spells—or tap +1 Stack during tabletop play to forge a Masterwork upgrade.
          </p>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Tracked Evolution Cards */}
        {trackedEntries.length > 0 ? (
          <div className="space-y-2.5">
            {trackedEntries.map(({ key, progress, template }) => {
              const pct = Math.min(
                100,
                Math.round((progress.currentStacks / Math.max(1, progress.targetStacks)) * 100)
              );

              return (
                <div
                  key={key}
                  className={`rounded-md border p-3 transition-colors ${
                    progress.isMasterwork
                      ? 'bg-gradient-to-r from-[#1c1008]/95 via-[#130d12]/90 to-[#091428]/90 border-[#c89b3c] shadow-[0_0_16px_rgba(249,115,22,0.2)]'
                      : 'bg-[#010a13]/90 border-[#1e3550]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {progress.isMasterwork ? (
                          <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-[#0ac8b9] shrink-0" />
                        )}
                        <span className="font-display font-bold text-sm text-[#f0e6d2]">
                          {progress.isMasterwork ? progress.masterworkName : progress.itemName}
                        </span>
                        {progress.isMasterwork ? (
                          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                            Masterwork Forged
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-orange-300">
                            → {template.masterworkName}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-mono text-[#a0b0c8] mt-1">
                        {progress.isMasterwork ? (
                          <span className="text-amber-200">
                            +{template.bonusAttack} Attack · {template.bonusDamageDice} · {template.masterworkPassive}
                          </span>
                        ) : (
                          <>
                            Goal: {template.conditionLabel} · Reward: +{template.bonusAttack} Atk,{' '}
                            {template.bonusDamageDice}
                          </>
                        )}
                      </div>
                    </div>

                    {!progress.isMasterwork ? (
                      <button
                        type="button"
                        onClick={() => handleAddStack(key, template.triggerKind)}
                        className="px-2.5 py-1 rounded bg-[#18100a] border border-orange-500/70 hover:border-amber-300 text-orange-200 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shrink-0"
                        title="Record +1 evolution stack"
                      >
                        <Plus className="w-3 h-3" />1 Stack
                      </button>
                    ) : (
                      <span className="text-xs font-mono text-emerald-300 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> Complete
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[10px] font-mono mb-1 tabular-nums">
                      <span className="text-[#a0b0c8]">
                        {progress.isMasterwork ? template.flavor : `Forge Charge: ${progress.currentStacks} / ${progress.targetStacks}`}
                      </span>
                      <span className={progress.isMasterwork ? 'text-amber-300 font-bold' : 'text-orange-300 font-bold'}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#091428] border border-[#1e3550] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          background: progress.isMasterwork
                            ? 'linear-gradient(90deg, #c89b3c, #f97316, #facc15)'
                            : 'linear-gradient(90deg, #0ac8b9, #f97316)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-xs font-mono text-[#a0b0c8] py-3 text-center border border-dashed border-[#1e3550] rounded">
            Equip a weapon or attune a relic below to begin forging an Ornn Masterwork.
          </div>
        )}

        {/* Attune Another Weapon or Relic */}
        {attachableCandidates.length > 0 && (
          <div className="pt-2 border-t border-[#1e3550]/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={selectedAttachItem}
              onChange={(e) => setSelectedAttachItem(e.target.value)}
              className="flex-1 bg-[#010a13] border border-[#1e3550] rounded px-2.5 py-1.5 text-xs text-[#f0e6d2] focus:border-orange-400 focus:outline-none"
            >
              <option value="">Select weapon or relic to attune to Ornn’s Forge...</option>
              {attachableCandidates.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedAttachItem}
              onClick={() => handleAttuneItem(selectedAttachItem)}
              className="px-3 py-1.5 rounded bg-orange-950/80 border border-orange-500/75 text-orange-200 text-xs font-mono font-bold hover:bg-orange-900/80 disabled:opacity-40 cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
            >
              <Hammer className="w-3.5 h-3.5" />
              Attune to Forge
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
