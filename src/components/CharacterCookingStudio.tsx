import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Character } from '../types';
import { 
  INGREDIENTS_CATALOG, 
  MASTERPIECE_RECIPES, 
  COOKING_STATIONS, 
  evaluateCustomCooking,
  FoodBuff,
  CookedMeal,
  CookingStation,
  IngredientItem,
  RecipeDefinition
} from '../data/cookingData';
import { 
  Flame, Utensils, BookOpen, ShoppingBag, Compass, Sparkles, 
  Skull, Check, AlertTriangle, X, Maximize2, Minimize2, Plus, 
  Trash2, Shield, Heart, Eye, ArrowRight, RefreshCw, PackageCheck, 
  Soup, Dice5, User, Package, Gift, ChevronRight, Coins
} from 'lucide-react';
import { EmberRiseEffect } from './EmberRiseEffect';

interface CharacterCookingStudioProps {
  character: Character;
  allCharacters?: Character[];
  onUpdateCharacter: (updated: Character) => void;
  onUpdateCompanion?: (companion: Character) => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opt?: any) => void;
  standaloneFullscreen?: boolean;
}

export const CharacterCookingStudio: React.FC<CharacterCookingStudioProps> = ({
  character,
  allCharacters = [],
  onUpdateCharacter,
  onUpdateCompanion,
  showToast,
  triggerBurst,
  standaloneFullscreen = false,
}) => {
  // Sub-tabs
  const [activeSubTab, setActiveSubTab] = useState<'table' | 'backpack' | 'share' | 'forage' | 'codex' | 'market'>('table');
  const [selectedStation, setSelectedStation] = useState<CookingStation>('skillet');
  const [isFullscreen, setIsFullscreen] = useState(standaloneFullscreen);

  // Cooking pot/table state
  const [prepVesselIngredients, setPrepVesselIngredients] = useState<string[]>(['ing_prime_ribeye', 'ing_wild_mountain_garlic']);
  const [isCookingAnimation, setIsCookingAnimation] = useState(false);
  const [cookingProgress, setCookingProgress] = useState(0);
  const [lastCookedMeal, setLastCookedMeal] = useState<CookedMeal | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showEmberRise, setShowEmberRise] = useState(false);

  // Bag packing modal state
  const [mealToPack, setMealToPack] = useState<CookedMeal | null>(null);
  const [selectedContainerToPack, setSelectedContainerToPack] = useState<string>('backpack');

  // Sharing modal state
  const [mealToShare, setMealToShare] = useState<CookedMeal | null>(null);
  const [selectedCompanionId, setSelectedCompanionId] = useState<string>('');
  const [shareActionType, setShareActionType] = useState<'gift_bag' | 'feed_now'>('gift_bag');

  // Slot food selector modal state
  const [slotPickerIndex, setSlotPickerIndex] = useState<number | null>(null);
  const [slotSearchTerm, setSlotSearchTerm] = useState('');
  const [slotCategoryFilter, setSlotCategoryFilter] = useState<string>('all');

  // Filter states
  const [pantryFilter, setPantryFilter] = useState<string>('all');
  const [codexFilter, setCodexFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [inspectIngredient, setInspectIngredient] = useState<IngredientItem | null>(null);

  // Foraging state
  const [isForaging, setIsForaging] = useState(false);
  const [forageLog, setForageLog] = useState<Array<{ 
    id: string;
    location: string;
    roll: number;
    text: string; 
    success: boolean; 
    items: Array<{ name: string; img: string; qty: number }>;
  }>>([]);

  // Default generous stock for all ingredients so slots can always be loaded
  const DEFAULT_PANTRY_STOCK: Record<string, number> = useMemo(() => ({
    ing_prime_ribeye: 4,
    ing_game_pheasant: 4,
    ing_silver_trout: 4,
    ing_blue_tidal_crab: 3,
    ing_giant_beast_egg: 3,
    ing_wild_venison: 4,
    ing_bolete_mushrooms: 4,
    ing_chanterelle_mushrooms: 5,
    ing_purple_parsnip_ginger: 4,
    ing_silverleaf_greens: 5,
    ing_wild_mountain_garlic: 6,
    ing_desert_cactus_pads: 4,
    ing_purple_alliums: 4,
    ing_mountain_artichoke: 3,
    ing_rustic_pumpkin: 4,
    ing_twisted_ember_carrots: 5,
    ing_heartfruit_figs: 4,
    ing_blue_frost_apple: 4,
    ing_dragon_firefruit: 3,
    ing_shadow_cacao_pods: 3,
    ing_wild_berries_plum: 6,
    ing_hearth_spices: 6,
    ing_country_hearth_bread: 4,
    ing_foaming_ale_tankard: 5,
    ing_deathcap_amanita: 2,
    ing_hydra_bile_root: 2,
  }), []);

  // Character-specific pantry merged with sensible defaults
  const pantryQuantities: Record<string, number> = useMemo(() => {
    let savedLocal: Record<string, number> = {};
    try {
      const raw = localStorage.getItem('runeterra:pantry_v2');
      if (raw) savedLocal = JSON.parse(raw);
    } catch {
      // ignore
    }

    return {
      ...DEFAULT_PANTRY_STOCK,
      ...savedLocal,
      ...(character.pantry || {}),
    };
  }, [character.pantry, DEFAULT_PANTRY_STOCK]);

  // Character-specific prepared & packed meals
  const preparedMeals: CookedMeal[] = useMemo(() => {
    return (character.preparedMeals as CookedMeal[]) || [];
  }, [character.preparedMeals]);

  // Active buffs affecting this character
  const activeBuffs = useMemo(() => {
    return character.activeFoodBuffs || [];
  }, [character.activeFoodBuffs]);

  // Audio synthesis for cooking sounds
  const audioCtxRef = useRef<AudioContext | null>(null);
  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const playCookingSound = (type: 'sizzle' | 'bubble' | 'fanfare' | 'poison' | 'forage') => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === 'sizzle' || type === 'bubble') {
        const bufferSize = ctx.sampleRate * 1.3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = type === 'sizzle' ? 'highpass' : 'bandpass';
        filter.frequency.setValueAtTime(type === 'sizzle' ? 1800 : 480, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
      } else if (type === 'fanfare') {
        const freqs = [392.00, 523.25, 659.25, 783.99]; // G4, C5, E5, G5
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.001, now + idx * 0.08);
          gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.08 + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.8);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.85);
        });
      } else if (type === 'forage') {
        const freqs = [440, 554.37, 659.25];
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.08, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.55);
        });
      } else if (type === 'poison') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.9);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.95);
      }
    } catch {
      // Audio fallback
    }
  };

  // Add ingredient into next available cooking slot
  const handleAddToVessel = (ingredientId: string) => {
    if (prepVesselIngredients.length >= 6) {
      showToast('All 6 cooking slots are full! Remove an ingredient or light the hearth fire.');
      return;
    }
    const qty = pantryQuantities[ingredientId] ?? 4;
    const currentCount = prepVesselIngredients.filter(id => id === ingredientId).length;
    if (currentCount >= qty) {
      showToast(`${character.name} only has ${qty} of this in their pantry! Forage or visit the provisioner for more.`);
      return;
    }
    setPrepVesselIngredients(prev => [...prev, ingredientId]);
    playCookingSound(selectedStation === 'pot' ? 'bubble' : 'sizzle');
    const item = INGREDIENTS_CATALOG.find(i => i.id === ingredientId);
    showToast(`Added ${item?.name || 'ingredient'} into Slot ${prepVesselIngredients.length + 1}!`);
  };

  // Place food into a specific slot index (0 to 5)
  const handleSelectIngredientForSlot = (ingredientId: string, targetSlotIdx?: number) => {
    const qty = pantryQuantities[ingredientId] ?? 4;
    const currentInVessel = prepVesselIngredients.filter(id => id === ingredientId).length;
    
    // If replacing the same ingredient at that slot, don't double count
    const isReplacingSame = typeof targetSlotIdx === 'number' && prepVesselIngredients[targetSlotIdx] === ingredientId;
    if (!isReplacingSame && currentInVessel >= qty) {
      showToast(`${character.name} only has ${qty} of this in pantry!`);
      return;
    }

    let placedSlot = 1;
    setPrepVesselIngredients(prev => {
      const next = [...prev];
      if (typeof targetSlotIdx === 'number' && targetSlotIdx < next.length) {
        next[targetSlotIdx] = ingredientId;
        placedSlot = targetSlotIdx + 1;
        return next;
      }
      if (next.length >= 6) {
        showToast('All 6 cooking slots are full!');
        return next;
      }
      next.push(ingredientId);
      placedSlot = next.length;
      return next;
    });

    playCookingSound(selectedStation === 'pot' ? 'bubble' : 'sizzle');
    setSlotPickerIndex(null);
    const item = INGREDIENTS_CATALOG.find(i => i.id === ingredientId);
    showToast(`Placed ${item?.name || 'ingredient'} into Slot ${placedSlot}!`);
  };

  const handleRemoveFromVessel = (index: number) => {
    setPrepVesselIngredients(prev => prev.filter((_, i) => i !== index));
    playCookingSound('bubble');
  };

  const handleClearVessel = () => {
    setPrepVesselIngredients([]);
    showToast('Cleared all food from cooking slots.');
  };

  // Quick load recipe
  const handleLoadRecipeToVessel = (recipe: RecipeDefinition) => {
    const missing = recipe.requiredIngredientIds.filter(id => (pantryQuantities[id] || 0) <= 0);
    if (missing.length > 0) {
      const names = missing.map(id => INGREDIENTS_CATALOG.find(i => i.id === id)?.name).filter(Boolean);
      showToast(`Missing ingredients: ${names.join(', ')}. Forage or purchase more!`);
    }
    setSelectedStation(recipe.station);
    setPrepVesselIngredients(recipe.requiredIngredientIds);
    setActiveSubTab('table');
    showToast(`Loaded "${recipe.name}" into ${character.name}'s hearth!`);
  };

  // Cook dish
  const handleCookDish = () => {
    if (prepVesselIngredients.length === 0) {
      showToast('Add ingredients to the cooking table before lighting the hearth fire!');
      return;
    }

    const neededCounts: Record<string, number> = {};
    for (const id of prepVesselIngredients) {
      neededCounts[id] = (neededCounts[id] || 0) + 1;
    }

    for (const [id, count] of Object.entries(neededCounts)) {
      if ((pantryQuantities[id] || 0) < count) {
        const item = INGREDIENTS_CATALOG.find(i => i.id === id);
        showToast(`Not enough ${item?.name || 'ingredient'} in ${character.name}'s pantry!`);
        return;
      }
    }

    setIsCookingAnimation(true);
    setCookingProgress(0);
    playCookingSound(selectedStation === 'pot' ? 'bubble' : 'sizzle');

    const interval = setInterval(() => {
      setCookingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 240);

    setTimeout(() => {
      clearInterval(interval);
      setIsCookingAnimation(false);
      setCookingProgress(0);

      // Deduct ingredients from this character's pantry
      const nextPantry = { ...pantryQuantities };
      for (const [id, count] of Object.entries(neededCounts)) {
        nextPantry[id] = Math.max(0, (nextPantry[id] || 0) - count);
      }

      // Evaluate dish
      const evalResult = evaluateCustomCooking(prepVesselIngredients, selectedStation);

      const newMeal: CookedMeal = {
        id: `meal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: evalResult.name,
        dishImage: evalResult.dishImage,
        description: evalResult.description,
        station: selectedStation,
        ingredientsUsed: [...prepVesselIngredients],
        cookedAt: new Date().toLocaleDateString(),
        cookedBy: character.name,
        quality: evalResult.quality,
        buff: evalResult.buff,
        toxicityTotal: evalResult.toxicityTotal,
        isPoisonous: evalResult.isPoisonous,
        packedForAdventure: false,
        packedWeightLbs: Math.max(1, Math.round(prepVesselIngredients.length * 0.8 * 10) / 10),
      };

      // Add to character's prepared meals list
      const nextMeals = [newMeal, ...preparedMeals];
      onUpdateCharacter({
        ...character,
        pantry: nextPantry,
        preparedMeals: nextMeals,
      });

      setLastCookedMeal(newMeal);
      setShowResultModal(true);

      if (evalResult.isPoisonous) {
        playCookingSound('poison');
        showToast(`⚠️ Toxic smoke rises! ${character.name}'s meal turned out poisonous!`);
      } else {
        playCookingSound('fanfare');
        setShowEmberRise(true);
        triggerBurst(window.innerWidth / 2, window.innerHeight / 2, { count: 20, spread: 50, colors: ['#fbbf24', '#f59e0b', '#10b981', '#ffffff'] });
        showToast(`🍳 ${character.name} cooked: ${newMeal.name}!`);
      }
    }, 1100);
  };

  // Available bag options for this character
  const carriedContainers = useMemo(() => {
    const list: Array<{ id: string; name: string; isEquipped: boolean }> = [];
    const equippedBp = character.paperDollSlots?.['backpack'] || character.equippedBackpack;
    const equippedSatchel = character.paperDollSlots?.['satchel'] || character.equippedSatchel;

    if (equippedBp) {
      list.push({ id: equippedBp, name: `${equippedBp} (Equipped Backpack)`, isEquipped: true });
    }
    if (equippedSatchel) {
      list.push({ id: equippedSatchel, name: `${equippedSatchel} (Equipped Satchel)`, isEquipped: true });
    }

    if (character.bagContents) {
      for (const cName of Object.keys(character.bagContents)) {
        if (!list.some(x => x.id.toLowerCase() === cName.toLowerCase())) {
          list.push({ id: cName, name: `${cName} (Carried Bag)`, isEquipped: false });
        }
      }
    }

    list.push({ id: 'loose_inventory', name: 'Loose Satchel / Pack Inventory', isEquipped: false });
    return list;
  }, [character]);

  // Pack meal into character's bags
  const handleConfirmPackIntoBag = (meal: CookedMeal, targetContainerId: string) => {
    const itemString = `Packed Meal: ${meal.name} [${meal.buff.name}]`;
    const curInventory = [...(character.inventory || [])];
    
    // Add to loose inventory
    if (!curInventory.includes(itemString)) {
      curInventory.push(itemString);
    }

    // Add to specific container inside bagContents if chosen
    const curBags = { ...(character.bagContents || {}) };
    if (targetContainerId !== 'loose_inventory') {
      const bagItems = curBags[targetContainerId] || [];
      curBags[targetContainerId] = [...bagItems, itemString];
    }

    // Mark as packed in preparedMeals
    const updatedMeals = (character.preparedMeals as CookedMeal[] || []).map(m => {
      if (m.id === meal.id) {
        return { ...m, packedForAdventure: true, packedInContainer: targetContainerId };
      }
      return m;
    });

    onUpdateCharacter({
      ...character,
      inventory: curInventory,
      bagContents: curBags,
      preparedMeals: updatedMeals,
    });

    setShowResultModal(false);
    setMealToPack(null);
    showToast(`🎒 Stored "${meal.name}" into ${character.name}'s ${targetContainerId.replace('loose_inventory', 'Satchel')}!`);
  };

  // Consume/Eat meal (Chef or Ally)
  const handleEatMeal = (meal: CookedMeal) => {
    const currentConditions = character.conditions || [];
    let nextConditions = [...currentConditions];
    let nextHp = character.hp;

    const newBuff = {
      ...meal.buff,
      characterName: character.name,
      appliedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextBuffs = [newBuff, ...(character.activeFoodBuffs || []).filter(b => b.name !== meal.buff.name)];

    if (meal.isPoisonous) {
      if (!nextConditions.includes('Poisoned')) nextConditions.push('Poisoned');
      if (!nextConditions.includes('Nauseated')) nextConditions.push('Nauseated');
      nextHp = Math.max(1, nextHp - 8);
      playCookingSound('poison');
      showToast(`🤢 ${character.name} consumed the meal and contracted Food Poisoning!`);
    } else {
      nextConditions = nextConditions.filter(cond => cond !== 'Poisoned' && cond !== 'Exhausted');
      if (meal.buff.tempHp) {
        nextHp = Math.min(character.maxHp, nextHp + Math.floor(meal.buff.tempHp / 2));
      }
      playCookingSound('fanfare');
      showToast(`✨ ${character.name} savored "${meal.name}"! Gained perk: ${meal.buff.name}`);
    }

    // Remove from inventory and bags if it was packed
    const itemString = `Packed Meal: ${meal.name} [${meal.buff.name}]`;
    const curInventory = (character.inventory || []).filter(i => !i.startsWith(`Packed Meal: ${meal.name}`));
    const curBags = { ...(character.bagContents || {}) };
    for (const [cName, list] of Object.entries(curBags)) {
      curBags[cName] = list.filter(i => !i.startsWith(`Packed Meal: ${meal.name}`));
    }

    const nextMeals = (character.preparedMeals as CookedMeal[] || []).filter(m => m.id !== meal.id);

    onUpdateCharacter({
      ...character,
      hp: nextHp,
      conditions: nextConditions,
      activeFoodBuffs: nextBuffs,
      inventory: curInventory,
      bagContents: curBags,
      preparedMeals: nextMeals,
    });

    setShowResultModal(false);
  };

  // Share food with companion
  const handleShareMealWithCompanion = (meal: CookedMeal, companionId: string, action: 'gift_bag' | 'feed_now') => {
    const companion = allCharacters.find(c => c.id === companionId);
    if (!companion) {
      showToast('Select a companion to share food with!');
      return;
    }

    // Remove from chef's inventory & prepared meals
    const curInventory = (character.inventory || []).filter(i => !i.startsWith(`Packed Meal: ${meal.name}`));
    const curBags = { ...(character.bagContents || {}) };
    for (const [cName, list] of Object.entries(curBags)) {
      curBags[cName] = list.filter(i => !i.startsWith(`Packed Meal: ${meal.name}`));
    }
    const nextMeals = (character.preparedMeals as CookedMeal[] || []).filter(m => m.id !== meal.id);

    onUpdateCharacter({
      ...character,
      inventory: curInventory,
      bagContents: curBags,
      preparedMeals: nextMeals,
    });

    const itemString = `Packed Meal: ${meal.name} [Gift from ${character.name}]`;

    if (action === 'gift_bag') {
      // Put in companion's backpack
      const compInv = [...(companion.inventory || []), itemString];
      const compBags = { ...(companion.bagContents || {}) };
      const targetContainer = companion.paperDollSlots?.['backpack'] || companion.equippedBackpack || Object.keys(compBags)[0];
      if (targetContainer) {
        compBags[targetContainer] = [...(compBags[targetContainer] || []), itemString];
      }
      const compPrepared = [
        { ...meal, cookedBy: `${character.name} (Gifted)`, packedForAdventure: true },
        ...((companion.preparedMeals as CookedMeal[]) || [])
      ];

      if (onUpdateCompanion) {
        onUpdateCompanion({
          ...companion,
          inventory: compInv,
          bagContents: compBags,
          preparedMeals: compPrepared,
        });
      }
      playCookingSound('fanfare');
      showToast(`🎁 ${character.name} gifted "${meal.name}" directly into ${companion.name}'s bag!`);
    } else {
      // Feed companion now!
      let compHp = companion.hp;
      let compConditions = [...(companion.conditions || [])];
      const newBuff = {
        ...meal.buff,
        characterName: companion.name,
        appliedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const compBuffs = [newBuff, ...(companion.activeFoodBuffs || []).filter(b => b.name !== meal.buff.name)];

      if (meal.isPoisonous) {
        if (!compConditions.includes('Poisoned')) compConditions.push('Poisoned');
        if (!compConditions.includes('Nauseated')) compConditions.push('Nauseated');
        compHp = Math.max(1, compHp - 8);
        playCookingSound('poison');
        showToast(`🤢 ${companion.name} ate the dish and contracted Food Poisoning!`);
      } else {
        compConditions = compConditions.filter(cond => cond !== 'Poisoned' && cond !== 'Exhausted');
        if (meal.buff.tempHp) {
          compHp = Math.min(companion.maxHp, compHp + Math.floor(meal.buff.tempHp / 2));
        }
        playCookingSound('fanfare');
        showToast(`✨ ${companion.name} feasted on ${character.name}'s cooking! Gained: ${meal.buff.name}`);
      }

      if (onUpdateCompanion) {
        onUpdateCompanion({
          ...companion,
          hp: compHp,
          conditions: compConditions,
          activeFoodBuffs: compBuffs,
        });
      }
    }

    setMealToShare(null);
    setShowResultModal(false);
  };

  // RANDOM FORAGING DISCOVERY SYSTEM
  // Tied to this character's Wisdom / Wayfinding modifier!
  const handleRandomForage = () => {
    setIsForaging(true);
    playCookingSound('forage');

    setTimeout(() => {
      setIsForaging(false);
      const wisScore = character.stats?.wis || 10;
      const wisMod = Math.floor((wisScore - 10) / 2);
      const wayfindingProf = character.skills?.wayfinding ? 3 : 0;
      const d20 = Math.floor(Math.random() * 20) + 1;
      const totalRoll = d20 + wisMod + wayfindingProf;

      const locations = [
        { name: 'Spirit Blossom Groves of Ionia', type: 'forest' },
        { name: 'Glacial Taiga of The Freljord', type: 'taiga' },
        { name: 'Demacian Silvermere River Rapids', type: 'river' },
        { name: 'Sun-Scorched Canyons of Shurima', type: 'badlands' },
        { name: 'Bilgewater Serpent Isles Tidepools', type: 'shoals' },
        { name: 'Ixtali Elemental Jungle Canopy', type: 'jungle' },
      ];
      const loc = locations[Math.floor(Math.random() * locations.length)];

      let foundItems: Array<{ id: string; name: string; img: string; qty: number }> = [];
      let success = true;
      let flavorText = '';

      if (totalRoll >= 15) {
        // Critical / High Bounty
        if (loc.type === 'forest') {
          foundItems = [
            { id: 'ing_chanterelle_mushrooms', name: 'Golden Forest Chanterelles', img: '/assets/aistudio/chanterelle_mushrooms.jpg', qty: 3 },
            { id: 'ing_wild_mountain_garlic', name: 'Wild Mountain Garlic Cloves', img: '/assets/aistudio/wild_mountain_garlic.jpg', qty: 2 },
            { id: 'ing_wild_berries_plum', name: 'Wild Bramble Berries', img: '/assets/aistudio/1794171826836_63539a5f.jpg', qty: 2 }
          ];
          flavorText = `${character.name} uncovered a secret mossy hollow packed with prized golden chanterelles and fragrant mountain garlic! (Roll: ${d20} + ${wisMod + wayfindingProf} = ${totalRoll})`;
        } else if (loc.type === 'river') {
          foundItems = [
            { id: 'ing_silver_trout', name: 'Fresh Silver River Trout', img: '/assets/aistudio/1794171132105_4ed527e3.jpg', qty: 2 },
            { id: 'ing_blue_tidal_crab', name: 'Blue Tidal Claws', img: '/assets/aistudio/1794171350672_a2d8b620.jpg', qty: 2 },
          ];
          flavorText = `Swift hands by the rapids! ${character.name} hooked glistening silver river trout and river crabs! (Roll: ${totalRoll})`;
        } else {
          foundItems = [
            { id: 'ing_wild_venison', name: 'Prime Haunch of Wild Venison', img: '/assets/aistudio/wild_venison_haunch.jpg', qty: 1 },
            { id: 'ing_twisted_ember_carrots', name: 'Twisted Ember Carrots', img: '/assets/aistudio/1794171715298_944afd3e.jpg', qty: 3 },
          ];
          flavorText = `Master tracking! ${character.name} bagged fresh woodland game and wild root crops! (Roll: ${totalRoll})`;
        }
      } else if (totalRoll >= 8) {
        // Modest harvest
        foundItems = [
          { id: 'ing_wild_berries_plum', name: 'Wild Berries', img: '/assets/aistudio/1794171826836_63539a5f.jpg', qty: 2 },
          { id: 'ing_silverleaf_greens', name: 'Silverleaf Greens', img: '/assets/aistudio/1794171654545_378b312b.jpg', qty: 2 }
        ];
        flavorText = `${character.name} gathered a bundle of fresh greens and tart wild berries along the game trails. (Roll: ${totalRoll})`;
      } else {
        // Low roll / Dangerous encounter or near miss
        if (Math.random() > 0.4) {
          foundItems = [
            { id: 'ing_deathcap_amanita', name: 'Deathcap Amanita Fungus', img: '/assets/aistudio/1794171299400_8bf2131a.jpg', qty: 1 }
          ];
          flavorText = `⚠️ Low roll (${totalRoll}): ${character.name} stumbled upon toxic Deathcap Amanita mushrooms. Handle with caution!`;
        } else {
          success = false;
          flavorText = `Dry bushes and scarce tracks. ${character.name} found only bitter thorns and dry twigs. (Roll: ${totalRoll})`;
        }
      }

      // Add to character's pantry
      if (foundItems.length > 0) {
        const nextPantry = { ...pantryQuantities };
        foundItems.forEach(item => {
          nextPantry[item.id] = (nextPantry[item.id] || 0) + item.qty;
        });
        onUpdateCharacter({
          ...character,
          pantry: nextPantry,
        });
      }

      setForageLog(prev => [{
        id: `forage_${Date.now()}`,
        location: loc.name,
        roll: totalRoll,
        text: flavorText,
        success,
        items: foundItems,
      }, ...prev.slice(0, 9)]);

      if (success) {
        showToast(`🌿 Foraging Bounty: ${character.name} harvested wild ingredients!`);
      } else {
        showToast(`🍂 Foraged: No fresh edibles discovered.`);
      }
    }, 700);
  };

  // Purchase ingredient from market
  const handleBuyIngredient = (item: IngredientItem) => {
    const costGold = Math.max(1, Math.ceil(item.costCopper / 100));
    const currentGold = character.wallet?.goldGears || 0;

    if (currentGold < costGold) {
      showToast(`Not enough Gold Gears! ${item.name} costs ${costGold} Gold Gears (You have ${currentGold} GG).`);
      return;
    }

    const nextPantry = { ...pantryQuantities, [item.id]: (pantryQuantities[item.id] || 0) + 1 };
    const nextWallet = { ...character.wallet, goldGears: currentGold - costGold };

    onUpdateCharacter({
      ...character,
      pantry: nextPantry,
      wallet: nextWallet,
    });

    triggerBurst(window.innerWidth / 2, window.innerHeight / 2, { count: 8, spread: 25, colors: ['#ffd700', '#ffffff'] });
    showToast(`🛒 Purchased ${item.name} for ${costGold} GG! Added to ${character.name}'s pantry.`);
  };

  // Filtered ingredients
  const filteredIngredients = useMemo(() => {
    return INGREDIENTS_CATALOG.filter(item => {
      const matchesSearch = !searchTerm || 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = pantryFilter === 'all' || item.category === pantryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, pantryFilter]);

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    return MASTERPIECE_RECIPES.filter(recipe => {
      const matchesSearch = !searchTerm || 
        recipe.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recipe.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = codexFilter === 'all' || recipe.category === codexFilter;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, codexFilter]);

  return (
    <div className={`space-y-4 ${isFullscreen ? 'fixed inset-0 z-50 bg-[#121214] p-4 md:p-6 overflow-y-auto' : ''}`}>
      {/* Top Banner: Chef Status & Active Nourishment */}
      <div className="bg-gradient-to-r from-amber-950/40 via-stone-900/60 to-zinc-900 border border-amber-500/40 rounded-lg p-3.5 sm:p-4 text-zinc-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-stone-900 border-2 border-amber-400 overflow-hidden flex items-center justify-center shrink-0 shadow">
            {character.portrait ? (
              <img src={character.portrait} alt={character.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl">🍳</span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                Head Chef
              </span>
              <h3 className="font-display font-bold text-base sm:text-lg text-amber-200">
                {character.name}&rsquo;s Country Galley & Hearth
              </h3>
            </div>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">
              Private Pantry &bull; {preparedMeals.length} Prepared Meals &bull; Wallet: <span className="text-amber-400 font-bold">{character.wallet?.goldGears || 0} GG</span>
            </p>
          </div>
        </div>

        {/* Active Perks / Nourishment */}
        <div className="flex items-center gap-2 flex-wrap">
          {activeBuffs.length > 0 ? (
            activeBuffs.map((b, idx) => (
              <div 
                key={idx} 
                className={`text-[11px] font-mono px-2.5 py-1 rounded-md border flex items-center gap-1.5 shadow-sm ${
                  b.perkType === 'poison' 
                    ? 'bg-rose-950/50 border-rose-500 text-rose-300' 
                    : 'bg-emerald-950/50 border-emerald-500 text-emerald-300'
                }`}
              >
                <span>{b.perkType === 'poison' ? '🤢' : '✨'}</span>
                <strong>{b.name}</strong>
                <span className="text-[10px] text-zinc-400">({b.effect})</span>
              </div>
            ))
          ) : (
            <span className="text-xs text-zinc-500 italic font-mono">No active food perks &bull; Cook a hearty dish to gain temporary HP & perks!</span>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 shrink-0 ml-auto"
            title={isFullscreen ? 'Exit Full Screen' : 'Expand Full Screen Table'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sub Navigation Bar */}
      <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveSubTab('table')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            activeSubTab === 'table'
              ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border-zinc-800'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Cooking Table & Fire</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('backpack')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            activeSubTab === 'backpack'
              ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border-zinc-800'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>My Bagged Meals & Rations</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-black/40 font-mono font-bold">
            {preparedMeals.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('share')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            activeSubTab === 'share'
              ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border-zinc-800'
          }`}
        >
          <Gift className="w-3.5 h-3.5" />
          <span>Share with Companions</span>
          {allCharacters.length > 1 && (
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-black/40 font-mono font-bold">
              {allCharacters.length - 1} Party
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('forage')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            activeSubTab === 'forage'
              ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border-zinc-800'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Wilderness Foraging (d20)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('codex')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            activeSubTab === 'codex'
              ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border-zinc-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Recipe Codex ({MASTERPIECE_RECIPES.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('market')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            activeSubTab === 'market'
              ? 'bg-amber-600 text-white border-amber-500 font-bold shadow'
              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border-zinc-800'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Country Provisioner</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: COOKING TABLE & HEARTH */}
      {/* ========================================================================= */}
      {activeSubTab === 'table' && (
        <div className="space-y-4">
          {/* Station Selection */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {COOKING_STATIONS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStation(st.id)}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  selectedStation === st.id
                    ? 'bg-amber-950/60 border-amber-500 shadow-md ring-1 ring-amber-400'
                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl">{st.icon}</span>
                  <span className="font-display font-bold text-xs text-amber-200 truncate">{st.name}</span>
                </div>
                <p className="text-[10px] text-zinc-400 line-clamp-2 leading-tight">{st.desc}</p>
              </button>
            ))}
          </div>

          {/* Interactive Cooking Hearth Table */}
          <div className="bg-gradient-to-b from-[#1c1917] to-[#0c0a09] border-2 border-amber-600/50 rounded-xl p-4 sm:p-5 shadow-2xl space-y-4 relative overflow-hidden">
            {/* Ember-Rise Cooking Particle Effect */}
            <EmberRiseEffect 
              active={showEmberRise} 
              dishName={lastCookedMeal?.name} 
              onComplete={() => setShowEmberRise(false)} 
            />

            <div className="flex flex-wrap justify-between items-center border-b border-amber-800/40 pb-3 gap-2 relative z-10">
              <div className="flex items-center gap-2">
                <Soup className="w-5 h-5 text-amber-400" />
                <h4 className="font-display font-bold text-sm sm:text-base text-amber-200">
                  {COOKING_STATIONS.find(s => s.id === selectedStation)?.name} Workstation
                </h4>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSlotPickerIndex(prepVesselIngredients.length < 6 ? prepVesselIngredients.length : 0)}
                  className="px-3 py-1.5 text-xs text-white bg-amber-600 hover:bg-amber-500 font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Food to Slot</span>
                </button>

                {prepVesselIngredients.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearVessel}
                    className="px-2.5 py-1.5 text-xs text-rose-300 hover:text-white bg-rose-950/40 border border-rose-800/60 rounded-lg flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Vessel</span>
                  </button>
                )}
                <span className="text-xs font-mono text-zinc-400">
                  Slots: <strong className="text-amber-300">{prepVesselIngredients.length}</strong> / 6
                </span>
              </div>
            </div>

            {/* Preparation Vessel / 6 Interactive Slots */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 py-2">
              {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
                const ingId = prepVesselIngredients[slotIdx];
                const ingItem = ingId ? INGREDIENTS_CATALOG.find(i => i.id === ingId) : null;

                return (
                  <div
                    key={slotIdx}
                    onClick={() => {
                      setSlotPickerIndex(slotIdx);
                    }}
                    className={`relative rounded-xl border-2 p-2.5 flex flex-col items-center justify-between min-h-[140px] cursor-pointer transition-all hover:scale-[1.02] shadow-sm group ${
                      ingItem
                        ? 'border-amber-500/80 bg-stone-900/95 shadow-md hover:border-amber-400'
                        : 'border-dashed border-zinc-700 bg-zinc-950/60 hover:border-amber-500 hover:bg-amber-950/20'
                    }`}
                    title={ingItem ? `Slot ${slotIdx + 1}: ${ingItem.name} (Click to swap or click X to remove)` : `Click to choose and add food into Slot ${slotIdx + 1}`}
                  >
                    {ingItem ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveFromVessel(slotIdx);
                          }}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-950/80 text-rose-300 hover:text-white border border-rose-700/60 transition-transform hover:scale-110 z-10"
                          title="Remove from slot"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>

                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-black/60 border border-zinc-700 mb-1.5 shrink-0 shadow-inner group-hover:border-amber-400 transition-colors">
                          <img
                            src={ingItem.rawImage}
                            alt={ingItem.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <span className="font-display text-[11px] font-bold text-amber-200 text-center line-clamp-2 leading-tight">
                          {ingItem.name}
                        </span>

                        <div className="flex items-center justify-between w-full pt-1.5 border-t border-zinc-800 text-[10px] font-mono mt-auto">
                          <span className="text-zinc-400 uppercase font-bold">Slot {slotIdx + 1}</span>
                          <span className="text-amber-400 font-semibold group-hover:underline">Change</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center my-auto py-2 space-y-1.5 text-zinc-400 group-hover:text-amber-300 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 group-hover:border-amber-400 group-hover:bg-amber-950/40 flex items-center justify-center mx-auto shadow-sm transition-all group-hover:scale-110">
                          <Plus className="w-5 h-5 text-amber-400" />
                        </div>
                        <span className="text-xs font-display font-bold text-amber-200 block">
                          + Add Food
                        </span>
                        <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                          Slot {slotIdx + 1}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Fire Controls & Cook Button */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-amber-900/30">
              <div className="text-xs text-zinc-400 font-mono">
                {prepVesselIngredients.length === 0 ? (
                  <span>Click any slot above or choose ingredients from {character.name}&rsquo;s pantry below to start crafting your dish.</span>
                ) : (
                  <span>
                    Ready to light the hearth fire &bull; {prepVesselIngredients.length} ingredients simmering.
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCookDish}
                disabled={prepVesselIngredients.length === 0 || isCookingAnimation}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-lg font-display font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition-all ${
                  prepVesselIngredients.length === 0 || isCookingAnimation
                    ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white border border-amber-400 shadow-orange-950/50 hover:scale-[1.02]'
                }`}
              >
                <Flame className={`w-4 h-4 text-amber-200 ${isCookingAnimation ? 'animate-bounce' : ''}`} />
                <span>{isCookingAnimation ? `Cooking Over Embers (${cookingProgress}%)...` : 'Light Fire & Cook Dish'}</span>
              </button>
            </div>

            {/* Cooking Animation Bar */}
            {isCookingAnimation && (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs font-mono text-amber-300">
                  <span>Simmering, sizzling, and blending spices...</span>
                  <span>{cookingProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden border border-amber-600/40">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${cookingProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Character's Pantry Ingredients Selection */}
          <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-800 pb-2.5">
              <div>
                <h4 className="font-display font-bold text-sm text-zinc-100 flex items-center gap-1.5">
                  <span>{character.name}&rsquo;s Country Pantry</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                    {Object.values(pantryQuantities).reduce((a, b) => a + b, 0)} items in stock
                  </span>
                </h4>
                <p className="text-xs text-zinc-400">Click any ingredient card or button below to add it into cooking slots</p>
              </div>

              {/* Pantry Category Filter */}
              <div className="flex items-center gap-1 overflow-x-auto text-xs">
                {(['all', 'meat', 'poultry', 'seafood', 'produce', 'fungus', 'herb_spice', 'grain_dough', 'toxic'] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPantryFilter(cat)}
                    className={`px-2 py-1 rounded text-[11px] font-mono uppercase transition-colors ${
                      pantryFilter === cat
                        ? 'bg-amber-600 text-white font-bold'
                        : 'bg-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Ingredient Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {filteredIngredients.map(item => {
                const qty = pantryQuantities[item.id] ?? 4;
                const countInVessel = prepVesselIngredients.filter(id => id === item.id).length;
                const isSelected = countInVessel > 0;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleAddToVessel(item.id)}
                    className={`relative rounded-xl border p-2.5 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] ${
                      countInVessel < qty
                        ? isSelected
                          ? 'bg-amber-950/50 border-amber-500 shadow-md ring-1 ring-amber-500/50'
                          : 'bg-zinc-950/70 border-zinc-800 hover:border-amber-500'
                        : 'bg-zinc-950/30 border-zinc-900 opacity-50'
                    }`}
                  >
                    <div className="relative w-full h-24 rounded-lg overflow-hidden bg-black/60 border border-zinc-800 mb-2">
                      <img
                        src={item.rawImage}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-black/85 font-mono text-[10px] font-bold text-amber-300 border border-zinc-700 shadow">
                        x{qty} in pantry
                      </span>
                      {countInVessel > 0 && (
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-amber-600 text-white font-mono text-[10px] font-bold border border-amber-400 shadow">
                          In Pot: {countInVessel}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-display font-bold text-xs text-zinc-100 line-clamp-1">
                        {item.name}
                      </h5>
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span className="capitalize">{item.category.replace('_', ' ')}</span>
                        {item.toxicity > 0 ? (
                          <span className="text-rose-400 flex items-center gap-0.5">
                            <Skull className="w-2.5 h-2.5" /> {item.toxicity}
                          </span>
                        ) : (
                          <span className="text-emerald-400">Safe</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToVessel(item.id);
                        }}
                        disabled={countInVessel >= qty || prepVesselIngredients.length >= 6}
                        className={`w-full mt-2 py-1.5 rounded text-[11px] font-bold font-display flex items-center justify-center gap-1 transition-all ${
                          countInVessel >= qty || prepVesselIngredients.length >= 6
                            ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                            : 'bg-amber-600 hover:bg-amber-500 text-white shadow-sm'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Slot</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: MY BAGGED MEALS & RATIONS */}
      {/* ========================================================================= */}
      {activeSubTab === 'backpack' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap justify-between items-center border-b border-zinc-800 pb-3 gap-2">
            <div>
              <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400" />
                <span>{character.name}&rsquo;s Stored Meals & Adventuring Rations</span>
              </h4>
              <p className="text-xs text-zinc-400">
                Cooked meals packed directly into bags, backpacks, or satchels ready to consume on the road or gift to companions
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveSubTab('table')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cook Another Dish</span>
            </button>
          </div>

          {preparedMeals.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-zinc-800 rounded-lg p-6 space-y-2">
              <PackageCheck className="w-10 h-10 text-zinc-600 mx-auto" />
              <h5 className="font-display font-bold text-zinc-300">No Meals Currently Packed</h5>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                {character.name} hasn&rsquo;t stored any cooked dishes yet. Head over to the Cooking Table to whip up homestyle roasts, hearty chowders, and trail rations!
              </p>
              <button
                type="button"
                onClick={() => setActiveSubTab('table')}
                className="mt-2 px-4 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                Go to Cooking Table
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {preparedMeals.map((meal) => {
                const storedContainer = carriedContainers.find(c => c.id === (meal as any).packedInContainer)?.name || 'Adventurer Pack';

                return (
                  <div
                    key={meal.id}
                    className="p-3.5 bg-stone-900/90 border border-zinc-800 hover:border-amber-600/60 rounded-xl space-y-2.5 shadow-md flex flex-col justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-black/60 border border-zinc-700 shrink-0">
                        <img
                          src={meal.dishImage}
                          alt={meal.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h5 className="font-display font-bold text-sm text-amber-200">
                            {meal.name}
                          </h5>
                          {meal.isPoisonous ? (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-600 text-rose-300 font-bold">
                              ⚠️ Poisonous
                            </span>
                          ) : (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-600 text-emerald-300 font-bold">
                              ✨ {meal.quality}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                          {meal.description}
                        </p>

                        <div className="text-[11px] font-mono text-emerald-400 font-medium mt-1">
                          Perk: {meal.buff.name} &bull; {meal.buff.effect}
                        </div>

                        <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                          Stowed in: <strong className="text-zinc-300">{storedContainer}</strong> &bull; {meal.packedWeightLbs} lbs
                        </div>
                      </div>
                    </div>

                    {/* Meal Action Buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                      <button
                        type="button"
                        onClick={() => handleEatMeal(meal)}
                        className="flex-1 px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow"
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        <span>Eat Now</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMealToShare(meal);
                          if (allCharacters.length > 1) {
                            const firstOther = allCharacters.find(c => c.id !== character.id);
                            if (firstOther) setSelectedCompanionId(firstOther.id);
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Share / Gift</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nextMeals = preparedMeals.filter(m => m.id !== meal.id);
                          const curInv = (character.inventory || []).filter(i => !i.startsWith(`Packed Meal: ${meal.name}`));
                          onUpdateCharacter({
                            ...character,
                            preparedMeals: nextMeals,
                            inventory: curInv,
                          });
                          showToast(`Discarded ${meal.name}`);
                        }}
                        className="p-1.5 rounded bg-rose-950/40 border border-rose-800/60 text-rose-400 hover:text-white"
                        title="Discard meal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: SHARE WITH COMPANIONS (PARTY HEARTH) */}
      {/* ========================================================================= */}
      {activeSubTab === 'share' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          <div className="border-b border-zinc-800 pb-3">
            <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
              <Gift className="w-4 h-4 text-amber-400" />
              <span>Party Campfire & Food Sharing Circle</span>
            </h4>
            <p className="text-xs text-zinc-400">
              Pass fresh meals to a fellow adventurer&rsquo;s backpack or feed companions seated around the campfire to grant party buffs
            </p>
          </div>

          {allCharacters.length <= 1 ? (
            <div className="text-center py-10 border border-dashed border-zinc-800 rounded-lg p-4 space-y-2">
              <User className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs text-zinc-400">No other party adventurers in this campaign yet.</p>
              <p className="text-[11px] text-zinc-500">Add more characters in the Characters tab to share food and party feasts!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {allCharacters
                .filter(c => c.id !== character.id)
                .map((comp) => {
                  return (
                    <div
                      key={comp.id}
                      className="p-3.5 rounded-lg bg-stone-900/90 border border-zinc-800 space-y-3 flex flex-col justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-stone-950 border border-amber-500/50 overflow-hidden flex items-center justify-center shrink-0">
                          {comp.portrait ? (
                            <img src={comp.portrait} alt={comp.name} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-5 h-5 text-zinc-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h5 className="font-display font-bold text-sm text-zinc-200 truncate">
                            {comp.name}
                          </h5>
                          <p className="text-[11px] font-mono text-zinc-400">
                            Lv {comp.level} {comp.race} {comp.className}
                          </p>
                          <div className="text-[10px] font-mono text-amber-400 flex items-center gap-2 mt-0.5">
                            <span>HP: {comp.hp} / {comp.maxHp}</span>
                            {comp.conditions && comp.conditions.length > 0 && (
                              <span className="text-rose-400">({comp.conditions.join(', ')})</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Prepared meals to gift dropdown */}
                      <div className="pt-2 border-t border-zinc-800 space-y-2">
                        {preparedMeals.length === 0 ? (
                          <p className="text-[11px] text-zinc-500 italic text-center py-1">
                            No prepared meals in {character.name}&rsquo;s bag to gift.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold block">
                              Gift or Feed a Dish:
                            </span>
                            <div className="flex gap-2">
                              <select
                                id={`select-dish-${comp.id}`}
                                className="flex-1 bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 rounded p-1.5 focus:border-amber-500 focus:outline-none"
                              >
                                {preparedMeals.map(m => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({m.isPoisonous ? 'Poisonous' : m.buff.name})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const selectEl = document.getElementById(`select-dish-${comp.id}`) as HTMLSelectElement;
                                  const chosenMeal = preparedMeals.find(m => m.id === selectEl?.value) || preparedMeals[0];
                                  if (chosenMeal) {
                                    handleShareMealWithCompanion(chosenMeal, comp.id, 'gift_bag');
                                  }
                                }}
                                className="flex-1 px-2.5 py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow"
                              >
                                <Package className="w-3 h-3" />
                                <span>Put in Bag</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const selectEl = document.getElementById(`select-dish-${comp.id}`) as HTMLSelectElement;
                                  const chosenMeal = preparedMeals.find(m => m.id === selectEl?.value) || preparedMeals[0];
                                  if (chosenMeal) {
                                    handleShareMealWithCompanion(chosenMeal, comp.id, 'feed_now');
                                  }
                                }}
                                className="flex-1 px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow"
                              >
                                <Utensils className="w-3 h-3" />
                                <span>Feed Now</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: WILDERNESS FORAGING (d20) */}
      {/* ========================================================================= */}
      {activeSubTab === 'forage' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center border-b border-zinc-800 pb-3 gap-2">
            <div>
              <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-400" />
                <span>Wilderness Foraging & Discovery Expedition</span>
              </h4>
              <p className="text-xs text-zinc-400">
                Roll d20 + {character.name}&rsquo;s Wisdom ({character.stats?.wis || 10}) to harvest wild edible plants, roots, game, and fresh mushrooms
              </p>
            </div>

            <button
              type="button"
              onClick={handleRandomForage}
              disabled={isForaging}
              className={`px-5 py-2 rounded-lg font-display font-bold text-xs flex items-center gap-2 shadow-lg transition-all ${
                isForaging 
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                  : 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-emerald-950/50 hover:scale-105'
              }`}
            >
              <Dice5 className={`w-4 h-4 ${isForaging ? 'animate-spin' : ''}`} />
              <span>{isForaging ? 'Scouting Wilderness...' : 'Roll d20 & Forage Now'}</span>
            </button>
          </div>

          {/* Foraging Log */}
          <div className="space-y-2">
            <h5 className="font-mono text-xs uppercase text-zinc-400 font-bold">
              Recent Discoveries & Expedition History:
            </h5>

            {forageLog.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-zinc-800 rounded-lg text-zinc-500 text-xs italic">
                No recent foraging attempts. Click &ldquo;Roll d20 & Forage Now&rdquo; to send {character.name} into the surrounding wilds!
              </div>
            ) : (
              forageLog.map((log) => (
                <div
                  key={log.id}
                  className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                    log.success
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/20 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <strong className="text-amber-300">{log.location}</strong>
                    <span className="px-2 py-0.5 rounded bg-black/50 border border-zinc-700 text-zinc-300">
                      Check: {log.roll}
                    </span>
                  </div>
                  <p className="text-zinc-300 leading-relaxed">{log.text}</p>
                  {log.items.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {log.items.map((it, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-1.5 px-2 py-1 rounded bg-black/60 border border-zinc-700 text-[11px] text-zinc-200"
                        >
                          <img src={it.img} alt={it.name} className="w-5 h-5 rounded object-cover" />
                          <span>+{it.qty} {it.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 5: RECIPE CODEX */}
      {/* ========================================================================= */}
      {activeSubTab === 'codex' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap justify-between items-center border-b border-zinc-800 pb-3 gap-2">
            <div>
              <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>Runeterra Culinary Masterpieces &amp; Lore</span>
              </h4>
              <p className="text-xs text-zinc-400">
                Discover centuries-old recipes practiced in royal banquets, coastal taverns, and frontier hearths
              </p>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto text-xs">
              {(['all', 'Roast', 'Stew & Soup', 'Pastry & Loaf', 'Seafood Banquet', 'Brew & Ale'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCodexFilter(cat)}
                  className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                    codexFilter === cat
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredRecipes.map((recipe) => {
              const allPresent = recipe.requiredIngredientIds.every(id => (pantryQuantities[id] || 0) > 0);

              return (
                <div
                  key={recipe.id}
                  className="p-3.5 bg-stone-900/90 border border-zinc-800 hover:border-amber-600/50 rounded-xl space-y-2.5 flex flex-col justify-between shadow"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-black/60 border border-zinc-700 shrink-0">
                      <img
                        src={recipe.dishImage}
                        alt={recipe.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="font-display font-bold text-sm text-amber-200">
                          {recipe.name}
                        </h5>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                          {recipe.category}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                        {recipe.description}
                      </p>

                      <div className="text-[11px] font-mono text-emerald-400 font-medium mt-1">
                        ✨ Perk: {recipe.buff.name} ({recipe.buff.effect})
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                    <div className="text-[10px] font-mono text-zinc-400">
                      Station: <strong className="text-amber-300 capitalize">{recipe.station}</strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLoadRecipeToVessel(recipe)}
                      className={`px-3 py-1 rounded text-xs font-bold flex items-center gap-1 transition-colors ${
                        allPresent
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700'
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>{allPresent ? 'Load All Ingredients' : 'Load Recipe'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 6: COUNTRY PROVISIONER (MARKET) */}
      {/* ========================================================================= */}
      {activeSubTab === 'market' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap justify-between items-center border-b border-zinc-800 pb-3 gap-2">
            <div>
              <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <span>Piltover &amp; Runeterra Provisioner Market</span>
              </h4>
              <p className="text-xs text-zinc-400">
                Buy fresh butcher cuts, Bilgewater catches, grain flour, and rare regional spices with {character.name}&rsquo;s purse
              </p>
            </div>

            <div className="text-xs font-mono text-amber-300 px-3 py-1.5 rounded-lg bg-zinc-950 border border-amber-600/40 font-bold">
              {character.name}&rsquo;s Wallet: {character.wallet?.goldGears || 0} Gold Gears
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {INGREDIENTS_CATALOG.filter(i => i.source === 'market' || i.source === 'fishing' || i.source === 'hunting').map((item) => {
              const costGold = Math.max(1, Math.ceil(item.costCopper / 100));
              const canAfford = (character.wallet?.goldGears || 0) >= costGold;

              return (
                <div
                  key={item.id}
                  className="p-3 bg-stone-900/90 border border-zinc-800 hover:border-amber-600/40 rounded-xl flex flex-col justify-between space-y-2 shadow"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-black/60 border border-zinc-700 shrink-0">
                      <img src={item.rawImage} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h5 className="font-display font-bold text-xs text-amber-200 truncate">
                        {item.name}
                      </h5>
                      <span className="text-[10px] font-mono text-zinc-400 capitalize block">
                        {item.category.replace('_', ' ')} &bull; {item.weightLbs} lbs
                      </span>
                      <span className="text-xs font-mono text-amber-400 font-bold">
                        {costGold} Gold Gears
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBuyIngredient(item)}
                    disabled={!canAfford}
                    className={`w-full py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      canAfford
                        ? 'bg-amber-600 hover:bg-amber-500 text-white'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Buy for {costGold} GP</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: POST-COOKING RESULT POPUP */}
      {/* ========================================================================= */}
      {showResultModal && lastCookedMeal && (
        <div className="fixed inset-0 z-50 bg-black/85 p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[#18181b] border-2 border-amber-500 rounded-xl p-5 max-w-lg w-full space-y-4 shadow-2xl relative my-auto">
            <button
              type="button"
              onClick={() => setShowResultModal(false)}
              className="absolute top-3 right-3 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                {lastCookedMeal.isPoisonous ? '⚠️ Toxic Outcome' : '✨ Culinary Success'}
              </span>
              <h3 className="font-display font-bold text-lg text-amber-200">
                {lastCookedMeal.name}
              </h3>
              <p className="text-xs text-zinc-400 italic">
                Cooked by {lastCookedMeal.cookedBy} at the {lastCookedMeal.station}
              </p>
            </div>

            <div className="w-full h-44 rounded-lg overflow-hidden border border-zinc-700 bg-black/60 shadow-inner">
              <img
                src={lastCookedMeal.dishImage}
                alt={lastCookedMeal.name}
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed text-center">
              {lastCookedMeal.description}
            </p>

            {/* Perk / Poison Details */}
            <div className={`p-3 rounded-lg border text-xs space-y-1 ${
              lastCookedMeal.isPoisonous
                ? 'bg-rose-950/40 border-rose-600 text-rose-200'
                : 'bg-emerald-950/40 border-emerald-600 text-emerald-200'
            }`}>
              <div className="font-display font-bold text-sm">
                {lastCookedMeal.isPoisonous ? '☠️ Food Poisoning & Sickness' : `✨ Nourishment Perk: ${lastCookedMeal.buff.name}`}
              </div>
              <p className="text-[11px] font-mono leading-tight">
                {lastCookedMeal.buff.effect} &bull; Duration: {lastCookedMeal.buff.durationHours} Hours
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="space-y-2 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMealToPack(lastCookedMeal)}
                  className="flex-1 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Pack into My Bag</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEatMeal(lastCookedMeal)}
                  className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Eat Now</span>
                </button>
              </div>

              {allCharacters.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setMealToShare(lastCookedMeal);
                    const firstOther = allCharacters.find(c => c.id !== character.id);
                    if (firstOther) setSelectedCompanionId(firstOther.id);
                  }}
                  className="w-full py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>Share with Companion</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PACK INTO BAG SELECTOR */}
      {/* ========================================================================= */}
      {mealToPack && (
        <div className="fixed inset-0 z-50 bg-black/85 p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[#18181b] border-2 border-amber-500 rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl relative my-auto">
            <button
              type="button"
              onClick={() => setMealToPack(null)}
              className="absolute top-3 right-3 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400" />
                <span>Pack into {character.name}&rsquo;s Bag</span>
              </h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Choose which carried container or backpack to store &ldquo;{mealToPack.name}&rdquo; in:
              </p>
            </div>

            <div className="space-y-2">
              {carriedContainers.map((c) => (
                <label
                  key={c.id}
                  className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer text-xs transition-colors ${
                    selectedContainerToPack === c.id
                      ? 'bg-amber-950/60 border-amber-500 text-amber-200 font-bold'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="pack_container"
                      checked={selectedContainerToPack === c.id}
                      onChange={() => setSelectedContainerToPack(c.id)}
                      className="accent-amber-500"
                    />
                    <span>{c.name}</span>
                  </div>
                  {c.isEquipped && (
                    <span className="text-[10px] font-mono text-emerald-400">Equipped</span>
                  )}
                </label>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMealToPack(null)}
                className="flex-1 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmPackIntoBag(mealToPack, selectedContainerToPack)}
                className="flex-1 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                Confirm Pack
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: SHARE WITH COMPANION */}
      {/* ========================================================================= */}
      {mealToShare && (
        <div className="fixed inset-0 z-50 bg-black/85 p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[#18181b] border-2 border-amber-500 rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl relative my-auto">
            <button
              type="button"
              onClick={() => setMealToShare(null)}
              className="absolute top-3 right-3 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h4 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400" />
                <span>Share Dish with Party Companion</span>
              </h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Transfer &ldquo;{mealToShare.name}&rdquo; from {character.name} to another adventurer
              </p>
            </div>

            {/* Select companion */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase text-zinc-400 font-bold">
                Recipient Companion:
              </label>
              <select
                value={selectedCompanionId}
                onChange={(e) => setSelectedCompanionId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
              >
                {allCharacters.filter(c => c.id !== character.id).map(comp => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name} (Lv {comp.level} {comp.race} {comp.className})
                  </option>
                ))}
              </select>
            </div>

            {/* Select action type */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase text-zinc-400 font-bold">
                How should this be given?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className={`p-2.5 rounded-lg border cursor-pointer text-xs ${
                  shareActionType === 'gift_bag'
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200 font-bold'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}>
                  <input
                    type="radio"
                    name="share_action"
                    checked={shareActionType === 'gift_bag'}
                    onChange={() => setShareActionType('gift_bag')}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-1.5 mb-1">
                    <Package className="w-3.5 h-3.5 text-amber-400" />
                    <span>Store in Bag</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 block font-normal">Pack it directly into companion&rsquo;s backpack</span>
                </label>

                <label className={`p-2.5 rounded-lg border cursor-pointer text-xs ${
                  shareActionType === 'feed_now'
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200 font-bold'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}>
                  <input
                    type="radio"
                    name="share_action"
                    checked={shareActionType === 'feed_now'}
                    onChange={() => setShareActionType('feed_now')}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-1.5 mb-1">
                    <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Feed Now</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 block font-normal">Companion feasts now at the campfire</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMealToShare(null)}
                className="flex-1 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleShareMealWithCompanion(mealToShare, selectedCompanionId, shareActionType)}
                className="flex-1 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                Confirm Sharing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CHOOSE INGREDIENT FOR SPECIFIC COOKING SLOT */}
      {/* ========================================================================= */}
      {slotPickerIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/85 p-3 sm:p-5 flex items-center justify-center overflow-y-auto">
          <div className="bg-[#18181b] border-2 border-amber-500 rounded-xl p-4 sm:p-5 max-w-2xl w-full space-y-4 shadow-2xl relative my-auto max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-start border-b border-zinc-800 pb-3 shrink-0">
              <div>
                <h4 className="font-display font-bold text-base sm:text-lg text-amber-200 flex items-center gap-2">
                  <Soup className="w-5 h-5 text-amber-400" />
                  <span>Choose Food for Cooking Slot {slotPickerIndex + 1}</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Click any fresh ingredient from {character.name}&rsquo;s country pantry to place it into Slot {slotPickerIndex + 1}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSlotPickerIndex(null)}
                className="text-zinc-400 hover:text-white p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-zinc-500 transition-colors"
                title="Close Food Selector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search and Category Filters */}
            <div className="space-y-2 shrink-0">
              <input
                type="text"
                placeholder="Search food by name, flavor, or cut..."
                value={slotSearchTerm}
                onChange={(e) => setSlotSearchTerm(e.target.value)}
                className="w-full bg-stone-900 border border-zinc-700 rounded-lg p-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
              />

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar text-xs">
                {(['all', 'meat', 'poultry', 'seafood', 'produce', 'fungus', 'herb_spice', 'grain_dough', 'toxic'] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSlotCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono uppercase whitespace-nowrap transition-colors ${
                      slotCategoryFilter === cat
                        ? 'bg-amber-600 text-white font-bold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Ingredients Grid */}
            <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {INGREDIENTS_CATALOG.filter(item => {
                const matchesSearch = !slotSearchTerm ||
                  item.name.toLowerCase().includes(slotSearchTerm.toLowerCase()) ||
                  item.description.toLowerCase().includes(slotSearchTerm.toLowerCase());
                const matchesCat = slotCategoryFilter === 'all' || item.category === slotCategoryFilter;
                return matchesSearch && matchesCat;
              }).map(item => {
                const qty = pantryQuantities[item.id] ?? 4;
                const inVessel = prepVesselIngredients.filter(id => id === item.id).length;
                const isCurrentInThisSlot = prepVesselIngredients[slotPickerIndex] === item.id;
                const canAdd = isCurrentInThisSlot || inVessel < qty;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (canAdd) {
                        handleSelectIngredientForSlot(item.id, slotPickerIndex);
                      }
                    }}
                    className={`p-2.5 rounded-xl border flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] ${
                      isCurrentInThisSlot
                        ? 'bg-amber-950/70 border-amber-400 shadow-md ring-1 ring-amber-400'
                        : canAdd
                        ? 'bg-stone-900/90 border-zinc-800 hover:border-amber-500'
                        : 'bg-zinc-950/40 border-zinc-900 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="relative w-full h-20 rounded-md overflow-hidden bg-black/60 border border-zinc-700 mb-1.5">
                      <img src={item.rawImage} alt={item.name} className="w-full h-full object-cover" />
                      <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/85 font-mono text-[10px] font-bold text-amber-300 border border-zinc-700 shadow">
                        x{qty} in pantry
                      </span>
                      {isCurrentInThisSlot && (
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-amber-600 font-mono text-[9px] font-bold text-white border border-amber-400 shadow">
                          Selected
                        </span>
                      )}
                    </div>

                    <div>
                      <h5 className="font-display font-bold text-xs text-amber-200 line-clamp-1">
                        {item.name}
                      </h5>
                      <span className="text-[10px] font-mono text-zinc-400 capitalize block mt-0.5">
                        {item.category.replace('_', ' ')}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!canAdd}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectIngredientForSlot(item.id, slotPickerIndex);
                      }}
                      className={`mt-2 w-full py-1.5 rounded text-xs font-bold font-display flex items-center justify-center gap-1 shadow ${
                        isCurrentInThisSlot
                          ? 'bg-emerald-600 text-white'
                          : canAdd
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isCurrentInThisSlot ? 'Keep in Slot' : 'Place in Slot'}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer with Slot clear if item exists */}
            <div className="flex justify-between items-center pt-2.5 border-t border-zinc-800 shrink-0">
              {prepVesselIngredients[slotPickerIndex] ? (
                <button
                  type="button"
                  onClick={() => {
                    handleRemoveFromVessel(slotPickerIndex);
                    setSlotPickerIndex(null);
                  }}
                  className="px-3 py-1.5 text-xs text-rose-300 hover:text-white bg-rose-950/60 border border-rose-800 rounded-lg font-bold flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear This Slot</span>
                </button>
              ) : <div />}

              <button
                type="button"
                onClick={() => setSlotPickerIndex(null)}
                className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
