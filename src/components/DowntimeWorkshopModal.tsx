import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { Character, CraftingRecipe, DowntimeProfession } from '../types';
import { PROFESSIONS_DATA } from '../data/professionsData';
import { triggerSpellVfx } from '../utils/vfxTriggers';
import { X, Sparkles, Hammer, Beaker, Wand2, Leaf, Award, CheckCircle2, AlertCircle, ArrowRight, Dices, Package, Shield } from 'lucide-react';

interface DowntimeWorkshopModalProps {
  isOpen: boolean;
  onClose: () => void;
  character?: Character | null;
  onUpdateCharacter?: (updated: Character) => Promise<void> | void;
  showToast?: (msg: string) => void;
  initialProfessionId?: string;
}

export const DowntimeWorkshopModal: React.FC<DowntimeWorkshopModalProps> = ({
  isOpen,
  onClose,
  character,
  onUpdateCharacter,
  showToast: propShowToast,
  initialProfessionId = 'alchemy',
}) => {
  const { characters, saveCharacters, campaign, saveCampaign, showToast: contextShowToast, triggerBurst } = useCampaign();
  const showToast = propShowToast || contextShowToast;

  const [selectedProfId, setSelectedProfId] = useState<string>(initialProfessionId);
  const [selectedCharId, setSelectedCharId] = useState<string>(character?.id || characters[0]?.id || '');
  const [selectedRecipe, setSelectedRecipe] = useState<CraftingRecipe | null>(null);
  const [craftingResult, setCraftingResult] = useState<{
    success: boolean;
    roll: number;
    total: number;
    dc: number;
    message: string;
    item?: any;
  } | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  // Sync with prop when character changes
  React.useEffect(() => {
    if (character?.id) {
      setSelectedCharId(character.id);
    }
  }, [character?.id]);

  if (!isOpen) return null;

  const currentProf = PROFESSIONS_DATA.find((p) => p.id === selectedProfId) || PROFESSIONS_DATA[0];
  const activeChar = characters.find((c) => c.id === selectedCharId) || characters[0];

  const getCharRank = (char: Character | undefined, profId: string) => {
    if (!char?.profession || char.profession.id !== profId) {
      return { rank: 'Apprentice' as const, exp: 0, name: currentProf.name };
    }
    return char.profession;
  };

  const activeCharProf = getCharRank(activeChar, selectedProfId);

  const handleCraft = (e: React.MouseEvent, recipe: CraftingRecipe) => {
    if (!activeChar) {
      showToast('Please select an adventurer for this downtime task.');
      return;
    }

    // Check gold
    const charGold = activeChar.wallet?.goldGears || 0;
    if (charGold < recipe.costGold) {
      showToast(`Not enough Gold Gears! ${activeChar.name} needs ${recipe.costGold} GG (has ${charGold} GG).`);
      return;
    }

    setIsRolling(true);
    triggerSpellVfx(e.clientX, e.clientY, activeChar.spellVfxStyle || 'arcane_runes', triggerBurst);

    setTimeout(() => {
      setIsRolling(false);
      const d20 = Math.floor(Math.random() * 20) + 1;
      const abilityScore = activeChar.stats?.[recipe.ability] || 10;
      const modifier = Math.floor((abilityScore - 10) / 2);
      const total = d20 + modifier;
      const isSuccess = d20 === 20 || total >= recipe.dcCheck;

      // Deduct gold
      const updatedChars = characters.map((c) => {
        if (c.id === activeChar.id) {
          const newWallet = {
            ...c.wallet,
            goldGears: Math.max(0, (c.wallet?.goldGears || 0) - recipe.costGold),
          };

          const newInventory = isSuccess
            ? [...(c.inventory || []), recipe.outputItem.name]
            : (c.inventory || []);

          // Profession EXP
          const prevExp = c.profession?.id === selectedProfId ? c.profession.exp : 0;
          const gainedExp = isSuccess ? 25 : 10;
          const totalExp = prevExp + gainedExp;

          let newRank: 'Apprentice' | 'Journeyman' | 'Artisan' | 'Master' = 'Apprentice';
          if (totalExp >= 150) newRank = 'Master';
          else if (totalExp >= 80) newRank = 'Artisan';
          else if (totalExp >= 35) newRank = 'Journeyman';

          return {
            ...c,
            wallet: newWallet,
            inventory: newInventory,
            profession: {
              id: selectedProfId,
              name: currentProf.name,
              rank: newRank,
              exp: totalExp,
              unlockedRecipes: Array.from(new Set([...(c.profession?.unlockedRecipes || []), recipe.id])),
            },
          };
        }
        return c;
      });

      saveCharacters(updatedChars);
      const updatedChar = updatedChars.find(c => c.id === activeChar.id);
      if (updatedChar && onUpdateCharacter) {
        onUpdateCharacter(updatedChar);
      }

      // Also add to Party Stash log
      if (isSuccess && campaign.partyStash) {
        const newStashItem: import('../types').StashItem = {
          id: `stash-${Date.now()}`,
          name: recipe.outputItem.name,
          quantity: 1,
          category: recipe.outputItem.type === 'potion' ? 'Consumable' : 'Gear',
          weightLbs: 1,
          value: `${recipe.costGold * 2} Gold`,
          notes: `Crafted by ${activeChar.name} via ${currentProf.name}: ${recipe.outputItem.description}`,
          container: 'Bag of Holding',
          addedBy: activeChar.name,
          dateAdded: new Date().toISOString().slice(0, 10),
        };
        saveCampaign({
          partyStash: [newStashItem, ...campaign.partyStash],
        });
      }

      setCraftingResult({
        success: isSuccess,
        roll: d20,
        total,
        dc: recipe.dcCheck,
        message: isSuccess
          ? `Masterwork Creation! ${activeChar.name} crafted ${recipe.outputItem.name} and gained 25 Crafting EXP.`
          : `Crafting Attempt Flawed. The materials were spent, but ${activeChar.name} gained 10 study EXP for the attempt.`,
        item: isSuccess ? recipe.outputItem : undefined,
      });

      showToast(isSuccess ? `✨ Crafted ${recipe.outputItem.name}!` : `Crafting failed (Rolled ${total} vs DC ${recipe.dcCheck})`);
    }, 800);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[var(--bg-elev)] border-2 border-[var(--gold)] rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto animate-fade-in flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--line)] bg-[var(--bg-elev-2)]">
          <div className="flex items-center gap-3">
            <span className="text-2xl p-2 bg-[var(--gold)]/20 border border-[var(--gold)]/50 rounded-lg">
              {currentProf.icon}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-[var(--gold-bright)]">
                  Downtime Crafting Workshop
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-[var(--gold)]/20 border border-[var(--gold)]/40 rounded text-[var(--gold-bright)]">
                  Arcane Trades v2.0
                </span>
              </div>
              <p className="text-xs text-[var(--parchment-dim)]">
                Spend resting hours brewing potions, reforging steel weapons, and infusing magical relics.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[var(--parchment-dim)] hover:text-white rounded-lg hover:bg-[var(--line)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Controls: Profession Picker & Adventurer Assignment */}
        <div className="p-4 border-b border-[var(--line)] bg-[var(--bg)] flex flex-wrap gap-4 items-center justify-between">
          {/* Profession Selection */}
          <div className="flex flex-wrap gap-1.5">
            {PROFESSIONS_DATA.map((p) => {
              const isActive = p.id === selectedProfId;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedProfId(p.id);
                    setSelectedRecipe(null);
                    setCraftingResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-display flex items-center gap-1.5 transition-all ${
                    isActive
                      ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold-bright)] shadow-md'
                      : 'bg-[var(--bg-elev-2)] text-[var(--parchment)] border-[var(--line)] hover:border-[var(--gold)]'
                  }`}
                >
                  <span>{p.icon}</span>
                  <span>{p.name.split('&')[0].trim()}</span>
                </button>
              );
            })}
          </div>

          {/* Active Adventurer Selection */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--parchment-dim)] font-mono">Craftsman:</span>
            <select
              value={activeChar?.id || ''}
              onChange={(e) => {
                setSelectedCharId(e.target.value);
                setCraftingResult(null);
              }}
              className="bg-[var(--bg-elev-2)] border border-[var(--gold)]/60 text-[var(--gold-bright)] text-xs font-display px-2.5 py-1.5 rounded-lg focus:outline-none"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.className} Lv {c.level}) — {c.wallet?.goldGears || 0} GG
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Artisan Status Strip */}
        {activeChar && (
          <div className="px-4 py-2.5 bg-[var(--bg-elev-2)]/60 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-[var(--gold-bright)]">
                {activeChar.name}
              </span>
              <span className="px-2 py-0.5 bg-[var(--gold)]/20 border border-[var(--gold)]/40 rounded text-[11px] font-mono text-[var(--gold)]">
                Rank: {activeCharProf.rank} ({activeCharProf.exp} EXP)
              </span>
              <span className="text-[var(--parchment-dim)] font-mono text-[11px]">
                Ability: {currentProf.ability.toUpperCase()} (+{Math.floor(((activeChar.stats?.[currentProf.ability] || 10) - 10) / 2)})
              </span>
            </div>

            <div className="text-[11px] font-mono text-[var(--parchment-dim)]">
              Workbench: <span className="text-[var(--parchment)]">{currentProf.tools}</span>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Crafting Result Banner */}
          {craftingResult && (
            <div
              className={`p-4 rounded-xl border-2 flex items-start gap-3 animate-fade-in ${
                craftingResult.success
                  ? 'bg-emerald-950/40 border-emerald-500/80 text-emerald-200'
                  : 'bg-rose-950/40 border-rose-500/80 text-rose-200'
              }`}
            >
              {craftingResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="font-display font-bold text-sm">
                  {craftingResult.success ? 'Crafting Succeeded!' : 'Crafting Failed'}
                  <span className="ml-2 font-mono text-xs opacity-80">
                    [d20 Roll {craftingResult.roll} + Mod = {craftingResult.total} vs DC {craftingResult.dc}]
                  </span>
                </div>
                <p className="text-xs leading-relaxed">{craftingResult.message}</p>
                {craftingResult.item && (
                  <div className="mt-2 p-2 bg-black/40 rounded border border-emerald-500/40 text-xs">
                    <span className="font-bold text-emerald-300">📦 Added to Inventory & Stash:</span>{' '}
                    <span>{craftingResult.item.description}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recipes List */}
          <div className="space-y-3">
            <h3 className="font-display font-bold text-sm text-[var(--gold)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--gold)]" />
              <span>Available Recipes & Formulae for {currentProf.name.split('&')[0]}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentProf.recipes.map((rec) => {
                const charGold = activeChar?.wallet?.goldGears || 0;
                const canAfford = charGold >= rec.costGold;
                const isSelected = selectedRecipe?.id === rec.id;

                return (
                  <div
                    key={rec.id}
                    className={`bg-[var(--bg-elev-2)] border rounded-lg p-3.5 space-y-2.5 transition-all ${
                      isSelected
                        ? 'border-[var(--gold-bright)] ring-1 ring-[var(--gold)] shadow-lg'
                        : 'border-[var(--line)] hover:border-[var(--gold)]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-display font-bold text-sm text-[var(--parchment)]">
                            {rec.name}
                          </h4>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[var(--gold)]/10 border border-[var(--gold)]/30 rounded text-[var(--gold-bright)]">
                            {rec.requiredRank}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--parchment-dim)] italic mt-0.5">
                          {rec.desc}
                        </p>
                      </div>

                      <span className="px-2 py-0.5 bg-[var(--bg)] border border-[var(--line)] rounded text-xs font-mono text-[var(--gold-bright)] whitespace-nowrap">
                        DC {rec.dcCheck} ({rec.ability.toUpperCase()})
                      </span>
                    </div>

                    {/* Ingredients & Requirements */}
                    <div className="bg-[var(--bg)] p-2 rounded border border-[var(--line)] text-xs space-y-1">
                      <div className="text-[10px] font-mono uppercase text-[var(--gold)]">
                        Reagents & Work Time:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rec.ingredients.map((ing, i) => (
                          <span
                            key={i}
                            className="text-[11px] font-mono px-1.5 py-0.5 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded text-[var(--parchment)]"
                          >
                            {ing.count}x {ing.name}
                          </span>
                        ))}
                        <span className="text-[11px] font-mono px-1.5 py-0.5 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded text-[var(--parchment-dim)]">
                          ⏱️ {rec.craftTime}
                        </span>
                      </div>
                    </div>

                    {/* Output Description */}
                    <div className="text-xs text-[var(--parchment)] bg-[var(--gold)]/5 p-2 rounded border border-[var(--gold)]/20">
                      <span className="font-bold text-[var(--gold-bright)]">Output: </span>
                      {rec.outputItem.description}
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center justify-between pt-1 border-t border-[var(--line)]">
                      <span className={`text-xs font-mono font-bold ${canAfford ? 'text-[var(--gold-bright)]' : 'text-rose-400'}`}>
                        Cost: {rec.costGold} Gold {canAfford ? '✓' : '(Not enough gold)'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleCraft(e, rec)}
                        disabled={isRolling || !canAfford}
                        className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition-all shadow-md ${
                          canAfford && !isRolling
                            ? 'bg-[var(--gold)] hover:bg-[var(--gold-bright)] text-[var(--ink)] hover:scale-105 active:scale-95'
                            : 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                        }`}
                      >
                        <Dices className={`w-3.5 h-3.5 ${isRolling ? 'animate-spin' : ''}`} />
                        <span>{isRolling ? 'Crafting...' : 'Begin Crafting'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
