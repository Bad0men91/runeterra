import React, { useState, useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Character, CraftingRecipe, DowntimeProfession } from '../types';
import {
  PROFESSIONS_DATA,
  CRAFTING_MATERIALS,
  GATHERING_EXPEDITIONS,
  GatheringExpedition,
  resolveItemSalvage,
} from '../data/professionsData';
import { triggerSpellVfx } from '../utils/vfxTriggers';
import {
  Hammer,
  Search,
  Sparkles,
  Dices,
  CheckCircle2,
  AlertCircle,
  Package,
  Shield,
  Layers,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Compass,
  Scroll,
  Zap,
  Info,
} from 'lucide-react';

export const CraftingWorkshopTab: React.FC = () => {
  const {
    characters,
    saveCharacters,
    campaign,
    saveCampaign,
    showToast,
    triggerBurst,
    setActiveSection,
  } = useCampaign();

  // Active crafter character
  const [selectedCharId, setSelectedCharId] = useState<string>(characters[0]?.id || '');
  const activeChar = characters.find((c) => c.id === selectedCharId) || characters[0];

  // Workshop Sub-Station navigation
  const [activeStation, setActiveStation] = useState<'catalog' | 'salvage' | 'expeditions' | 'stockpile'>('catalog');

  // Recipe catalog filters
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('all');
  const [selectedRarity, setSelectedRarity] = useState<string>('all');
  const [selectedRank, setSelectedRank] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected recipe & roll modal state
  const [inspectRecipe, setInspectRecipe] = useState<CraftingRecipe | null>(null);
  const [destination, setDestination] = useState<'char' | 'stash' | 'estate'>('char');
  const [isRolling, setIsRolling] = useState(false);
  const [craftResult, setCraftResult] = useState<{
    success: boolean;
    isCrit: boolean;
    roll: number;
    modifier: number;
    total: number;
    dc: number;
    outputName: string;
    details: string;
  } | null>(null);

  // Salvage state
  const [selectedSalvageSource, setSelectedSalvageSource] = useState<'char' | 'stash'>('stash');
  const [selectedSalvageIndex, setSelectedSalvageIndex] = useState<number>(0);

  // Expedition state
  const [activeExpedition, setActiveExpedition] = useState<GatheringExpedition | null>(null);
  const [expeditionResult, setExpeditionResult] = useState<{
    success: boolean;
    roll: number;
    total: number;
    dc: number;
    yields: { name: string; count: number }[];
  } | null>(null);
  const [isExpeditionRolling, setIsExpeditionRolling] = useState(false);

  // Aggregate party stash items
  const partyStash = campaign.partyStash || [];

  // Material inventory counter map
  const materialCounts = useMemo(() => {
    const map: Record<string, number> = {};
    // Check party stash
    partyStash.forEach((item) => {
      const name = item.name.trim();
      map[name] = (map[name] || 0) + (item.quantity || 1);
    });
    // Check all characters inventories
    characters.forEach((char) => {
      (char.inventory || []).forEach((invName) => {
        const name = invName.trim();
        map[name] = (map[name] || 0) + 1;
      });
    });
    return map;
  }, [partyStash, characters]);

  // Crafter's profession info
  const crafterProf = activeChar?.profession || {
    id: 'blacksmithing',
    name: 'Apprentice Artisan',
    rank: 'Apprentice' as const,
    exp: 0,
    unlockedRecipes: [],
  };

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    let list: CraftingRecipe[] = [];
    PROFESSIONS_DATA.forEach((prof) => {
      if (selectedDiscipline === 'all' || prof.id === selectedDiscipline) {
        list.push(...prof.recipes);
      }
    });

    if (selectedRarity !== 'all') {
      list = list.filter((r) => r.rarity === selectedRarity);
    }

    if (selectedRank !== 'all') {
      list = list.filter((r) => r.requiredRank === selectedRank);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.desc.toLowerCase().includes(q) ||
          r.outputItem.name.toLowerCase().includes(q) ||
          r.ingredients.some((ing) => ing.name.toLowerCase().includes(q))
      );
    }

    return list;
  }, [selectedDiscipline, selectedRarity, selectedRank, searchQuery]);

  // Crafting Execution
  const handleCraft = (e: React.MouseEvent, recipe: CraftingRecipe) => {
    if (!activeChar) {
      showToast('Select an adventurer crafter first.');
      return;
    }

    const goldCost = recipe.costGold || 0;
    const charGold = activeChar.wallet?.goldGears || 0;
    if (charGold < goldCost) {
      showToast(`Not enough Gold Gears! ${activeChar.name} has ${charGold} GG, but this craft requires ${goldCost} GG.`);
      return;
    }

    setIsRolling(true);
    setCraftResult(null);
    triggerSpellVfx(e.clientX, e.clientY, activeChar.spellVfxStyle || 'arcane_runes', triggerBurst);

    setTimeout(() => {
      setIsRolling(false);
      const d20 = Math.floor(Math.random() * 20) + 1;
      const abilityKey = recipe.ability || 'str';
      const score = activeChar.stats?.[abilityKey] || 10;
      const mod = Math.floor((score - 10) / 2);
      const total = d20 + mod;
      const isCrit = d20 === 20;
      const isSuccess = isCrit || total >= recipe.dcCheck;

      // Profession rank EXP calculation
      const expGained = isCrit ? 40 : isSuccess ? 25 : 10;
      const currentExp = (activeChar.profession?.exp || 0) + expGained;
      let newRank = activeChar.profession?.rank || 'Apprentice';
      if (currentExp >= 300) newRank = 'Grandmaster';
      else if (currentExp >= 180) newRank = 'Master';
      else if (currentExp >= 90) newRank = 'Artisan';
      else if (currentExp >= 40) newRank = 'Journeyman';

      // Deduct gold & update character
      const updatedChars = characters.map((c) => {
        if (c.id === activeChar.id) {
          const newWallet = {
            ...c.wallet,
            goldGears: Math.max(0, (c.wallet?.goldGears || 0) - goldCost),
          };

          const newInventory = [...(c.inventory || [])];
          if (isSuccess && destination === 'char') {
            newInventory.push(recipe.outputItem.name);
            if (isCrit) {
              newInventory.push(`${recipe.outputItem.name} (Bonus Batch)`);
            }
          }

          return {
            ...c,
            wallet: newWallet,
            inventory: newInventory,
            profession: {
              id: recipe.professionId,
              name: PROFESSIONS_DATA.find((p) => p.id === recipe.professionId)?.name || 'Artisan',
              rank: newRank,
              exp: currentExp,
              unlockedRecipes: Array.from(new Set([...(c.profession?.unlockedRecipes || []), recipe.id])),
            },
          };
        }
        return c;
      });

      saveCharacters(updatedChars);

      // Handle stash or estate delivery
      if (isSuccess && destination === 'stash') {
        const newStashItem = {
          id: `craft_${Date.now()}`,
          name: isCrit ? `${recipe.outputItem.name} (Masterwork)` : recipe.outputItem.name,
          quantity: isCrit ? 2 : 1,
          category: (recipe.outputItem.type === 'armor' ? 'Gear' : recipe.outputItem.type === 'weapon' ? 'Gear' : 'Consumable') as any,
          weightLbs: 3,
          value: `${recipe.costGold * 2} Gold`,
          notes: `Crafted by ${activeChar.name} at the Workshop. ${recipe.outputItem.description}`,
          container: 'Bag of Holding' as const,
          addedBy: activeChar.name,
          dateAdded: new Date().toISOString().slice(0, 10),
        };
        saveCampaign({ partyStash: [newStashItem, ...partyStash] });
      }

      setCraftResult({
        success: isSuccess,
        isCrit,
        roll: d20,
        modifier: mod,
        total,
        dc: recipe.dcCheck,
        outputName: recipe.outputItem.name,
        details: isSuccess
          ? isCrit
            ? `Critical Success! Double yield forged and dispatched to ${destination === 'char' ? activeChar.name + "'s bag" : "Party Vault"}. +${expGained} EXP!`
            : `Crafting succeeded! ${recipe.outputItem.name} is ready. +${expGained} EXP!`
          : `Crafting roll failed (${total} vs DC ${recipe.dcCheck}). Components were stressed, but 50% scrap was salvaged. +10 EXP.`,
      });

      showToast(isSuccess ? `✨ ${recipe.outputItem.name} crafted successfully!` : `Crafting check failed.`);
    }, 450);
  };

  // Salvage Execution
  const handleExecuteSalvage = (e: React.MouseEvent) => {
    let itemName = '';
    if (selectedSalvageSource === 'stash') {
      const item = partyStash[selectedSalvageIndex];
      if (!item) return;
      itemName = item.name;

      // Remove 1 quantity or remove item
      let newStash = [...partyStash];
      if (item.quantity > 1) {
        newStash[selectedSalvageIndex] = { ...item, quantity: item.quantity - 1 };
      } else {
        newStash.splice(selectedSalvageIndex, 1);
      }
      saveCampaign({ partyStash: newStash });
    } else {
      const inv = activeChar?.inventory || [];
      if (!inv[selectedSalvageIndex]) return;
      itemName = inv[selectedSalvageIndex];

      const newInv = [...inv];
      newInv.splice(selectedSalvageIndex, 1);
      const updatedChars = characters.map((c) =>
        c.id === activeChar.id ? { ...c, inventory: newInv } : c
      );
      saveCharacters(updatedChars);
    }

    triggerBurst(e.clientX, e.clientY, { count: 10, spread: 35 });
    const components = resolveItemSalvage(itemName);

    // Add components to party stash
    const newItems = components.map((comp) => ({
      id: `salvage_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: comp.name,
      quantity: comp.count,
      category: 'Trade Good' as const,
      weightLbs: 1,
      value: '10 Gold',
      notes: `Salvaged from ${itemName} by ${activeChar.name}.`,
      container: 'Bag of Holding' as const,
      addedBy: activeChar.name,
      dateAdded: new Date().toISOString().slice(0, 10),
    }));

    saveCampaign({ partyStash: [...newItems, ...partyStash] });
    showToast(`Dismantled ${itemName}! Recovered ${components.map((c) => `${c.count}x ${c.name}`).join(', ')}.`);
  };

  // Gathering Expedition Roll
  const handleRollExpedition = (exp: GatheringExpedition) => {
    if (!activeChar) return;
    setIsExpeditionRolling(true);
    setExpeditionResult(null);

    setTimeout(() => {
      setIsExpeditionRolling(false);
      const d20 = Math.floor(Math.random() * 20) + 1;
      const mod = Math.floor(((activeChar.stats?.[exp.ability] || 10) - 10) / 2);
      const total = d20 + mod;
      const isSuccess = d20 === 20 || total >= exp.dc;

      const gatheredYields: { name: string; count: number }[] = [];
      if (isSuccess) {
        exp.possibleYields.forEach((y) => {
          const qty = Math.floor(Math.random() * (y.max - y.min + 1)) + y.min;
          if (qty > 0) {
            gatheredYields.push({ name: y.name, count: qty });
          }
        });
        if (gatheredYields.length === 0 && exp.possibleYields[0]) {
          gatheredYields.push({ name: exp.possibleYields[0].name, count: 1 });
        }

        // Add to Party Stash
        const newStash = gatheredYields.map((gy) => ({
          id: `forage_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          name: gy.name,
          quantity: gy.count,
          category: 'Trade Good' as const,
          weightLbs: 1,
          value: '15 Gold',
          notes: `Harvested during ${exp.name} expedition by ${activeChar.name}.`,
          container: 'Bag of Holding' as const,
          addedBy: activeChar.name,
          dateAdded: new Date().toISOString().slice(0, 10),
        }));

        saveCampaign({ partyStash: [...newStash, ...partyStash] });
      }

      setExpeditionResult({
        success: isSuccess,
        roll: d20,
        total,
        dc: exp.dc,
        yields: gatheredYields,
      });

      showToast(isSuccess ? `Expedition success! Harvested ${gatheredYields.length} materials.` : `Expedition yielded no rare specimens.`);
    }, 450);
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-100 pb-16">
      {/* Top Banner / Crafter Header Card */}
      <div className="bg-slate-900/90 border border-slate-300/40 rounded-xl p-4 sm:p-6 shadow-[0_0_20px_rgba(255,255,255,0.08)] backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Crafter Portrait with Silver Aura */}
            <div className="relative shrink-0">
              <img
                src={activeChar?.portrait || '/assets/aistudio/1793392734219_d3d0348c.jpg'}
                alt={activeChar?.name || 'Crafter'}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-slate-200 shadow-[0_0_15px_rgba(255,255,255,0.2)]"
              />
              <span className="absolute -bottom-2 -right-2 bg-slate-800 text-slate-200 border border-slate-300 text-[10px] font-mono px-1.5 py-0.5 rounded shadow">
                Lvl {activeChar?.level || 1}
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-widest text-slate-300">
                  Downtime Workshop & Forges
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-xs font-mono text-slate-300">
                  {crafterProf.rank} Artisan
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-wide">
                {activeChar?.name || 'Adventurer Crafter'}
              </h1>
              <p className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
                <span>Gold Gears: <strong className="text-white font-mono">{activeChar?.wallet?.goldGears || 0} GG</strong></span>
                <span className="text-slate-600">·</span>
                <span>Proficiency: <strong className="text-slate-200">{crafterProf.name}</strong></span>
                <span className="text-slate-600">·</span>
                <span>Rank EXP: <strong className="text-slate-200 font-mono">{crafterProf.exp} pts</strong></span>
              </p>
            </div>
          </div>

          {/* Crafter Switcher Dropdown */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
            <label className="text-xs text-slate-300 font-medium">Switch Artisan:</label>
            <select
              value={selectedCharId}
              onChange={(e) => setSelectedCharId(e.target.value)}
              className="bg-slate-800 text-white border border-slate-300/50 rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-200 shadow-sm"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Lvl {c.level} {c.className})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Rank Progression Bar */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <TrendingUp className="w-4 h-4 text-slate-300" />
            <span>Mastery: <strong className="text-white">{crafterProf.rank}</strong></span>
            <span className="text-slate-600">·</span>
            <span>Unlocks higher recipe tiers and DC roll advantages</span>
          </div>
          <div className="w-full sm:w-48 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
            <div
              className="bg-gradient-to-r from-slate-300 via-white to-slate-200 h-full transition-all duration-300"
              style={{ width: `${Math.min(100, ((crafterProf.exp % 100) / 100) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Workshop Navigation Bar */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveStation('catalog')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
            activeStation === 'catalog'
              ? 'bg-white text-slate-900 shadow-[0_0_14px_rgba(255,255,255,0.3)]'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          <Hammer className="w-4 h-4" />
          <span>Recipe Catalog & Forges</span>
          <span className="text-[10px] font-mono opacity-80">({filteredRecipes.length})</span>
        </button>

        <button
          onClick={() => setActiveStation('salvage')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
            activeStation === 'salvage'
              ? 'bg-white text-slate-900 shadow-[0_0_14px_rgba(255,255,255,0.3)]'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Salvage & Dismantling</span>
        </button>

        <button
          onClick={() => setActiveStation('expeditions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
            activeStation === 'expeditions'
              ? 'bg-white text-slate-900 shadow-[0_0_14px_rgba(255,255,255,0.3)]'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Gathering Expeditions</span>
        </button>

        <button
          onClick={() => setActiveStation('stockpile')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
            activeStation === 'stockpile'
              ? 'bg-white text-slate-900 shadow-[0_0_14px_rgba(255,255,255,0.3)]'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Materials Stockpile</span>
          <span className="text-[10px] font-mono opacity-80">({CRAFTING_MATERIALS.length})</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. RECIPE CATALOG & FORGES STATION */}
      {/* ========================================================================= */}
      {activeStation === 'catalog' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search 60+ recipes by name, discipline, or ingredients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/80 text-white text-xs rounded-lg pl-9 pr-3 py-2 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-300 placeholder:text-slate-500"
              />
            </div>

            {/* Discipline Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                onClick={() => setSelectedDiscipline('all')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  selectedDiscipline === 'all'
                    ? 'bg-white text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                All Disciplines
              </button>
              {PROFESSIONS_DATA.map((prof) => (
                <button
                  key={prof.id}
                  onClick={() => setSelectedDiscipline(prof.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    selectedDiscipline === prof.id
                      ? 'bg-white text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>{prof.icon}</span>
                  <span>{prof.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            {/* Secondary Filters: Rarity & Rank */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span>Rarity:</span>
                {['all', 'Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary'].map((rarity) => (
                  <button
                    key={rarity}
                    onClick={() => setSelectedRarity(rarity)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      selectedRarity === rarity
                        ? 'bg-slate-200 text-slate-900 font-bold'
                        : 'hover:text-white'
                    }`}
                  >
                    {rarity}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span>Rank:</span>
                {['all', 'Apprentice', 'Journeyman', 'Artisan', 'Master', 'Grandmaster'].map((rank) => (
                  <button
                    key={rank}
                    onClick={() => setSelectedRank(rank)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      selectedRank === rank
                        ? 'bg-slate-200 text-slate-900 font-bold'
                        : 'hover:text-white'
                    }`}
                  >
                    {rank}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recipes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRecipes.map((recipe) => {
              const profInfo = PROFESSIONS_DATA.find((p) => p.id === recipe.professionId);
              const abilityScore = activeChar?.stats?.[recipe.ability] || 10;
              const abilityMod = Math.floor((abilityScore - 10) / 2);

              return (
                <div
                  key={recipe.id}
                  className="bg-slate-900/80 border border-slate-800 hover:border-slate-300/80 rounded-xl p-4 flex flex-col justify-between transition-all duration-200 hover:shadow-[0_0_18px_rgba(255,255,255,0.12)] group"
                >
                  <div>
                    {/* Header line with Discipline Icon and Rank */}
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                      <span className="flex items-center gap-1 text-slate-300 font-medium">
                        <span>{profInfo?.icon}</span>
                        <span>{profInfo?.name.split('&')[0]}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-300">
                        {recipe.requiredRank}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-bold text-white group-hover:text-slate-100 transition-colors">
                      {recipe.name}
                    </h3>

                    {/* Flavor description */}
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2 italic">
                      "{recipe.desc}"
                    </p>

                    {/* Output Item Specs */}
                    <div className="mt-3 bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 text-xs">
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-300 mb-1">
                        <span className="font-bold text-white">{recipe.outputItem.name}</span>
                        <span className="capitalize text-slate-400">[{recipe.outputItem.type}]</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        {recipe.outputItem.description}
                      </p>
                    </div>

                    {/* Required Reagents Breakdown */}
                    <div className="mt-3 space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        Required Materials:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recipe.ingredients.map((ing, i) => {
                          const owned = materialCounts[ing.name] || 0;
                          const hasEnough = owned >= ing.count;
                          return (
                            <span
                              key={i}
                              className={`text-[11px] font-mono px-2 py-0.5 rounded border flex items-center gap-1 ${
                                hasEnough
                                  ? 'bg-slate-800/90 border-slate-500 text-slate-200'
                                  : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                              }`}
                              title={`${owned} in party storage`}
                            >
                              <span>{ing.name}</span>
                              <span className="font-bold text-white">x{ing.count}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Card Action Footer */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <div className="text-xs text-slate-300">
                      <div>DC <strong className="text-white font-mono">{recipe.dcCheck}</strong> ({recipe.ability.toUpperCase()} {abilityMod >= 0 ? `+${abilityMod}` : abilityMod})</div>
                      <div className="text-[11px] text-slate-400">{recipe.costGold} Gold · {recipe.craftTime}</div>
                    </div>

                    <button
                      onClick={(e) => {
                        setInspectRecipe(recipe);
                        handleCraft(e, recipe);
                      }}
                      className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:bg-white rounded-lg transition-all shadow-[0_0_10px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-95 flex items-center gap-1.5"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>Forge Item</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. SALVAGE & DISMANTLING STATION */}
      {/* ========================================================================= */}
      {activeStation === 'salvage' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-slate-200" />
              <span>Scrap & Relic Dismantling Anvil</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Select redundant equipment, weapons, or enchanted loot from your inventories to break them down into raw steel ingots, arcane dust, rivets, and monster essences.
            </p>
          </div>

          {/* Source Tabs */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Inventory Source:</span>
            <button
              onClick={() => {
                setSelectedSalvageSource('stash');
                setSelectedSalvageIndex(0);
              }}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                selectedSalvageSource === 'stash'
                  ? 'bg-white text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              Party Vault / Bag of Holding ({partyStash.length} items)
            </button>
            <button
              onClick={() => {
                setSelectedSalvageSource('char');
                setSelectedSalvageIndex(0);
              }}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                selectedSalvageSource === 'char'
                  ? 'bg-white text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {activeChar?.name}'s Personal Bag ({activeChar?.inventory?.length || 0} items)
            </button>
          </div>

          {/* Item Selector & Predicted Yields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Item Picker */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-slate-400">Choose Item to Dismantle:</label>
              {selectedSalvageSource === 'stash' ? (
                partyStash.length === 0 ? (
                  <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-500 italic">
                    Party Vault is currently empty. Add loot from the Party Vault tab first.
                  </div>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-2">
                    {partyStash.map((item, idx) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedSalvageIndex(idx)}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                          selectedSalvageIndex === idx
                            ? 'bg-slate-800 border-white text-white font-bold'
                            : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <div>
                          <div className="font-medium text-white">{item.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {item.category} · Qty: {item.quantity} · {item.container}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                          Select
                        </span>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                (activeChar?.inventory || []).length === 0 ? (
                  <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-500 italic">
                    {activeChar?.name} has no loose inventory items to dismantle.
                  </div>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-2">
                    {(activeChar?.inventory || []).map((invName, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedSalvageIndex(idx)}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                          selectedSalvageIndex === idx
                            ? 'bg-slate-800 border-white text-white font-bold'
                            : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <span className="font-medium text-white">{invName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                          Select
                        </span>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* Right: Salvage Preview & Confirm */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-mono uppercase text-slate-400">Predicted Scrap Output:</h3>
                {(() => {
                  const targetName =
                    selectedSalvageSource === 'stash'
                      ? partyStash[selectedSalvageIndex]?.name
                      : activeChar?.inventory?.[selectedSalvageIndex];

                  if (!targetName) {
                    return (
                      <div className="mt-4 text-xs text-slate-500 italic">
                        Select an item on the left to inspect its salvage components.
                      </div>
                    );
                  }

                  const yields = resolveItemSalvage(targetName);
                  return (
                    <div className="mt-3 space-y-3">
                      <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-lg">
                        <div className="text-sm font-bold text-white">{targetName}</div>
                        <div className="text-xs text-slate-400 mt-0.5">Ready for thermal decomposition & hammer fracture.</div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-mono text-slate-400">Guaranteed Harvested Materials:</div>
                        <div className="space-y-1">
                          {yields.map((y, i) => (
                            <div key={i} className="flex items-center justify-between text-xs p-1.5 bg-slate-900 border border-slate-800 rounded">
                              <span className="text-slate-200">{y.name}</span>
                              <span className="font-mono font-bold text-white">x{y.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-6 pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Yields deposit directly into Party Vault</span>
                <button
                  onClick={handleExecuteSalvage}
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:bg-white rounded-lg transition-all shadow-[0_0_12px_rgba(255,255,255,0.25)] flex items-center gap-2"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Dismantle Item</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. GATHERING EXPEDITIONS STATION */}
      {/* ========================================================================= */}
      {activeStation === 'expeditions' && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-slate-200" />
              <span>Downtime Foraging & Gathering Expeditions</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Dispatch {activeChar?.name} on a wilderness excursion to extract rare ores, primeval flora, or hunt beast trophies. Rolls test the crafter's ability score against the gathering DC.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {GATHERING_EXPEDITIONS.map((exp) => {
              const abilityMod = Math.floor(((activeChar?.stats?.[exp.ability] || 10) - 10) / 2);

              return (
                <div
                  key={exp.id}
                  className="bg-slate-900/80 border border-slate-800 hover:border-slate-300/80 rounded-xl p-4 flex flex-col justify-between transition-all group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-mono text-slate-300 uppercase">{exp.location}</span>
                      <span className="font-mono font-bold text-white">DC {exp.dc}</span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-slate-100 transition-colors">
                      {exp.name}
                    </h3>

                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {exp.description}
                    </p>

                    <div className="mt-3 bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 text-xs space-y-1">
                      <div className="text-[11px] font-mono text-slate-400">Potential Specimen Yields:</div>
                      <div className="space-y-0.5">
                        {exp.possibleYields.map((py, i) => (
                          <div key={i} className="flex items-center justify-between text-[11px] text-slate-300">
                            <span>{py.name}</span>
                            <span className="font-mono text-slate-400">{py.min} - {py.max} units</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                    <div className="text-xs text-slate-300">
                      <div>Test: <strong className="text-white font-mono">{exp.skill}</strong></div>
                      <div className="text-[11px] text-slate-400">Mod: {abilityMod >= 0 ? `+${abilityMod}` : abilityMod}</div>
                    </div>

                    <button
                      onClick={() => handleRollExpedition(exp)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-slate-200 via-white to-slate-300 hover:bg-white rounded-lg transition-all shadow-[0_0_10px_rgba(255,255,255,0.2)] flex items-center gap-1.5"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>Depart ({exp.timeRequired.split(' ')[0]})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expedition Result Banner */}
          {expeditionResult && (
            <div className={`p-4 rounded-xl border flex items-start justify-between gap-4 animate-fade-in ${
              expeditionResult.success ? 'bg-slate-900 border-slate-300 text-white' : 'bg-slate-950 border-rose-800/80 text-rose-200'
            }`}>
              <div className="flex items-start gap-3">
                {expeditionResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-white shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold text-sm">
                    {expeditionResult.success ? 'Expedition Successful!' : 'Expedition Encountered Barren Grounds'}
                  </div>
                  <div className="text-xs mt-0.5 text-slate-300">
                    D20 Roll: <strong className="text-white font-mono">{expeditionResult.roll}</strong> (Total: <strong className="text-white font-mono">{expeditionResult.total}</strong> vs DC {expeditionResult.dc})
                  </div>
                  {expeditionResult.success && expeditionResult.yields.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {expeditionResult.yields.map((y, i) => (
                        <span key={i} className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-white">
                          +{y.count}x {y.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => setExpeditionResult(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MATERIALS STOCKPILE TRACKER */}
      {/* ========================================================================= */}
      {activeStation === 'stockpile' && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-slate-200" />
                <span>Materials Stockpile & Arcane Components</span>
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Real-time count of all raw ores, monster trophies, wild herbs, and catalysts held across Party Vault and character packs.
              </p>
            </div>

            <button
              onClick={() => setActiveSection('loot')}
              className="px-3 py-1.5 text-xs font-bold text-slate-900 bg-white hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
            >
              <span>Manage Party Vault</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CRAFTING_MATERIALS.map((mat) => {
              const owned = materialCounts[mat.name] || 0;

              return (
                <div
                  key={mat.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                    owned > 0
                      ? 'bg-slate-900/90 border-slate-500/80 shadow-[0_0_12px_rgba(255,255,255,0.06)]'
                      : 'bg-slate-950/50 border-slate-800/80 opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className="font-mono uppercase">{mat.category}</span>
                      <span className="font-mono text-slate-300">{mat.rarity}</span>
                    </div>

                    <div className="font-bold text-sm text-white flex items-center justify-between">
                      <span>{mat.name}</span>
                      <span className={`font-mono text-sm px-2 py-0.5 rounded border ${
                        owned > 0 ? 'bg-white text-slate-900 border-white font-bold' : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {owned}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 mt-1.5 leading-snug">
                      {mat.description}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Est. Value: {mat.valueGold}g</span>
                    <button
                      onClick={() => {
                        // Quick deposit 1 into Party Vault for testing/demo
                        const newStashItem = {
                          id: `mat_${Date.now()}`,
                          name: mat.name,
                          quantity: 1,
                          category: 'Trade Good' as const,
                          weightLbs: 1,
                          value: `${mat.valueGold} Gold`,
                          notes: mat.description,
                          container: 'Bag of Holding' as const,
                          addedBy: activeChar?.name || 'Party Loot',
                          dateAdded: new Date().toISOString().slice(0, 10),
                        };
                        saveCampaign({ partyStash: [newStashItem, ...partyStash] });
                        showToast(`Deposited 1x ${mat.name} into Party Vault!`);
                      }}
                      className="text-slate-300 hover:text-white underline font-mono"
                    >
                      + Deposit 1 to Vault
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Crafting Result Modal / Toast Banner */}
      {craftResult && (
        <div className={`p-4 rounded-xl border flex items-start justify-between gap-4 animate-fade-in ${
          craftResult.success
            ? 'bg-slate-900/95 border-slate-300 text-white shadow-[0_0_20px_rgba(255,255,255,0.2)]'
            : 'bg-slate-950/95 border-rose-800 text-rose-200'
        }`}>
          <div className="flex items-start gap-3">
            {craftResult.success ? (
              <CheckCircle2 className="w-6 h-6 text-white shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold text-sm sm:text-base">
                {craftResult.success
                  ? craftResult.isCrit
                    ? `CRITICAL FORGING: ${craftResult.outputName}!`
                    : `Crafted: ${craftResult.outputName}`
                  : `Crafting Check Failed`}
              </div>
              <div className="text-xs text-slate-300 mt-1">
                {craftResult.details}
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                D20 Roll: <strong className="text-white">{craftResult.roll}</strong> + {craftResult.modifier} = <strong className="text-white">{craftResult.total}</strong> (DC: {craftResult.dc})
              </div>
            </div>
          </div>

          <button
            onClick={() => setCraftResult(null)}
            className="text-xs text-slate-400 hover:text-white shrink-0 px-2 py-1 rounded bg-slate-800"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};
