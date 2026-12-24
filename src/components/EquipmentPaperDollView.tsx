import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Character, GearItem, LedgerTransaction } from '../types';
import { useCampaign } from '../context/CampaignContext';
import { itemsData, potionsData, clothingData, jewelryData, containersData } from '../data/itemsData';
import { weaponsData } from '../data/weaponsData';
import { normalizeItemImageKey } from '../utils/equipmentStats';
import { 
  Shield, Swords, Sparkles, Plus, X, Info, Package, 
  Trash2, ArrowRight, Zap, Check, ChevronRight, Layers, Eye,
  Briefcase, Archive, ArrowDownToLine, ArrowUpFromLine, Sparkle,
  Coins, ShoppingBag, Hammer, Tag
} from 'lucide-react';

interface EquipmentPaperDollViewProps {
  character: Character;
  onUpdateCharacter: (updated: Character) => void;
  triggerBurst?: (x: number, y: number, opts?: any) => void;
  showToast?: (msg: string) => void;
  onOpenWorkshop?: () => void;
}

export interface PaperDollSlotDef {
  key: string;
  name: string;
  icon: string;
  category: 'armor' | 'weapon' | 'accessory' | 'clothing';
  gridPos: string;
  suggestedType?: string;
}

export const PAPER_DOLL_SLOTS: PaperDollSlotDef[] = [
  { key: 'cloak', name: 'Cloak & Mantle', icon: '🧣', category: 'clothing', gridPos: 'col-start-1 row-start-1', suggestedType: 'Cloak' },
  { key: 'head', name: 'Hats & Headwear', icon: '👑', category: 'clothing', gridPos: 'col-start-2 row-start-1', suggestedType: 'Hat' },
  { key: 'amulet', name: 'Amulets & Necklaces', icon: '📿', category: 'accessory', gridPos: 'col-start-3 row-start-1', suggestedType: 'Amulet' },

  { key: 'mainHand', name: 'Main Hand Weapon', icon: '🗡️', category: 'weapon', gridPos: 'col-start-1 row-start-2', suggestedType: 'Weapon' },
  { key: 'armor', name: 'Shirts, Doublets & Armor', icon: '🛡️', category: 'clothing', gridPos: 'col-start-2 row-start-2', suggestedType: 'Shirt' },
  { key: 'offHand', name: 'Off-Hand / Shield', icon: '🛡️', category: 'weapon', gridPos: 'col-start-3 row-start-2', suggestedType: 'Shield' },

  { key: 'wrists', name: 'Bracelets & Cuffs', icon: '✨', category: 'accessory', gridPos: 'col-start-1 row-start-3', suggestedType: 'Bracelet' },
  { key: 'belt', name: 'Belt, Sash & Girdle', icon: '🎗️', category: 'clothing', gridPos: 'col-start-2 row-start-3', suggestedType: 'Belt' },
  { key: 'gloves', name: 'Gloves & Gauntlets', icon: '🧤', category: 'clothing', gridPos: 'col-start-3 row-start-3', suggestedType: 'Gloves' },

  { key: 'ring1', name: 'Left Ring', icon: '💍', category: 'accessory', gridPos: 'col-start-1 row-start-4', suggestedType: 'Ring' },
  { key: 'legs', name: 'Pants & Trousers', icon: '👖', category: 'clothing', gridPos: 'col-start-2 row-start-4', suggestedType: 'Pants' },
  { key: 'ring2', name: 'Right Ring', icon: '💎', category: 'accessory', gridPos: 'col-start-3 row-start-4', suggestedType: 'Ring' },

  { key: 'backpack', name: 'Backpack & Haversack', icon: '🎒', category: 'clothing', gridPos: 'col-start-1 row-start-5', suggestedType: 'Backpack' },
  { key: 'boots', name: 'Boots & Footwear', icon: '👢', category: 'clothing', gridPos: 'col-start-2 row-start-5', suggestedType: 'Boots' },
  { key: 'satchel', name: 'Satchel & Shoulder Bag', icon: '💼', category: 'clothing', gridPos: 'col-start-3 row-start-5', suggestedType: 'Satchel' },
];

export const EquipmentPaperDollView: React.FC<EquipmentPaperDollViewProps> = ({
  character,
  onUpdateCharacter,
  triggerBurst,
  showToast,
  onOpenWorkshop,
}) => {
  const { books, itemImages } = useCampaign();
  const currentSet = character.activeLoadoutSet || 'combat';
  const slots: Record<string, string> = (currentSet === 'combat' 
    ? character.paperDollSlots 
    : character.townPaperDollSlots) || {};

  // Active slot picker modal state
  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);
  const [pickerTab, setPickerTab] = useState<'satchel' | 'wardrobe' | 'jewelry' | 'containers' | 'armory' | 'market'>('satchel');
  const [pickerSearch, setPickerSearch] = useState<string>('');
  const [expandedBagLore, setExpandedBagLore] = useState<string | null>(null);
  const [marketFilterMode, setMarketFilterMode] = useState<'slot' | 'all'>('slot');

  // Strength & Encumbrance Calculations with Backpacks & Satchels
  const strScore = character.stats?.str || 10;
  const baseCarryLbs = strScore * 15;

  // Equipped container lookup
  const equippedBackpackName = slots['backpack'];
  const equippedSatchelName = slots['satchel'];

  const backpackDef = equippedBackpackName
    ? containersData.find(c => c.name.toLowerCase() === equippedBackpackName.toLowerCase()) || itemsData.find(i => i.name.toLowerCase() === equippedBackpackName.toLowerCase())
    : null;
  const satchelDef = equippedSatchelName
    ? containersData.find(c => c.name.toLowerCase() === equippedSatchelName.toLowerCase()) || itemsData.find(i => i.name.toLowerCase() === equippedSatchelName.toLowerCase())
    : null;

  // Bonus carry capacity from equipped containers
  const containerBonusCapacity = (backpackDef?.bonusCarryCapacityLbs || 0) + (satchelDef?.bonusCarryCapacityLbs || 0);
  const maxCarryLbs = baseCarryLbs + containerBonusCapacity;
  const encumberedThreshold = Math.round(maxCarryLbs / 3);
  const heavyThreshold = Math.round((maxCarryLbs * 2) / 3);

  // Weight estimation helper
  const estimateItemWeight = (itemName: string): number => {
    const gear = itemsData.find(g => g.name.toLowerCase() === itemName.toLowerCase());
    if (gear?.weightLbs !== undefined) return gear.weightLbs;
    const weapon = weaponsData.find(w => w.name.toLowerCase() === itemName.toLowerCase());
    if (weapon) return 3.0;
    if (potionsData.some(p => p.name.toLowerCase() === itemName.toLowerCase())) return 0.5;
    return 1.5; // default misc
  };

  // Nested Bag Storage State
  const bagContents: Record<string, string[]> = character.bagContents || {};

  // Track which items are stored inside any container
  const itemsInBags = new Set<string>();
  Object.values(bagContents).forEach(list => {
    if (Array.isArray(list)) {
      list.forEach(i => itemsInBags.add(i.toLowerCase()));
    }
  });

  // Loose unbagged inventory items
  const looseInventory = (character.inventory || []).filter(
    item => !itemsInBags.has(item.toLowerCase())
  );

  const looseInventoryWeight = looseInventory.reduce((acc, item) => acc + estimateItemWeight(item), 0);
  const equippedWeight = Object.values(slots).reduce((acc, item) => acc + estimateItemWeight(item), 0);

  // Calculate container contents weights with reduction mechanics
  let totalStoredRawWeight = 0;
  let totalStoredFeltWeight = 0;

  // Identify all active containers (equipped or carried in inventory)
  const isContainerName = (name: string) =>
    containersData.some(c => c.name.toLowerCase() === name.toLowerCase()) ||
    itemsData.some(it => it.category === 'Container' && it.name.toLowerCase() === name.toLowerCase()) ||
    /(backpack|rucksack|haversack|satchel|knapsack|bag of holding)/i.test(name);

  const allCarriedContainerNames = Array.from(new Set([
    ...(equippedBackpackName ? [equippedBackpackName] : []),
    ...(equippedSatchelName ? [equippedSatchelName] : []),
    ...(character.inventory || []).filter(isContainerName)
  ]));

  allCarriedContainerNames.forEach(cName => {
    const cDef = containersData.find(c => c.name.toLowerCase() === cName.toLowerCase()) ||
                 itemsData.find(i => i.name.toLowerCase() === cName.toLowerCase());
    const items = bagContents[cName] || [];
    const rawW = items.reduce((acc, it) => acc + estimateItemWeight(it), 0);
    const reduction = cDef?.weightReductionPercent || 0;
    const feltW = rawW * (1 - reduction / 100);

    totalStoredRawWeight += rawW;
    totalStoredFeltWeight += feltW;
  });

  // Effective felt weight vs raw weight
  const totalFeltWeightLbs = Math.round((looseInventoryWeight + equippedWeight + totalStoredFeltWeight) * 10) / 10;
  const totalRawWeightLbs = Math.round((looseInventoryWeight + equippedWeight + totalStoredRawWeight) * 10) / 10;
  const weightSavedLbs = Math.max(0, Math.round((totalRawWeightLbs - totalFeltWeightLbs) * 10) / 10);

  let encumbranceStatus = 'Unencumbered';
  let encumbranceColor = 'text-emerald-400 bg-emerald-950/60 border-emerald-500/40';
  let speedPenaltyDesc = 'Full Movement Speed (30 ft)';

  if (totalFeltWeightLbs > heavyThreshold) {
    encumbranceStatus = 'Heavily Encumbered';
    encumbranceColor = 'text-rose-400 bg-rose-950/80 border-rose-500/60';
    speedPenaltyDesc = '-20 ft Speed Penalty & Disadvantage on Ability Checks';
  } else if (totalFeltWeightLbs > encumberedThreshold) {
    encumbranceStatus = 'Encumbered';
    encumbranceColor = 'text-amber-400 bg-amber-950/60 border-amber-500/40';
    speedPenaltyDesc = '-10 ft Speed Penalty';
  }

  // Calculate all items genuinely owned by this character
  const allOwnedNames = Array.from(new Set([
    ...(character.inventory || []),
    ...Object.values(character.paperDollSlots || {}),
    ...Object.values(character.townPaperDollSlots || {}),
    ...(character.equippedWeapons?.map(w => w.name) || []),
    ...(character.equippedArmor?.map(a => a.name) || []),
    ...Object.values(character.bagContents || {}).flat(),
  ])).filter(Boolean);

  const ownedContainers = allOwnedNames.filter(isContainerName);

  const ownedClothing = allOwnedNames.filter(name =>
    clothingData.some(c => c.name.toLowerCase() === name.toLowerCase())
  );

  const ownedJewelry = allOwnedNames.filter(name =>
    jewelryData.some(j => j.name.toLowerCase() === name.toLowerCase())
  );

  const ownedArmory = allOwnedNames.filter(name =>
    weaponsData.some(w => w.name.toLowerCase() === name.toLowerCase()) ||
    itemsData.some(i => (i.category === 'Armor' || i.category === 'Shield') && i.name.toLowerCase() === name.toLowerCase())
  );

  // Handle slot equipment (Strict ownership: players cannot equip unowned items for free)
  const handleEquipItem = (slotKey: string, itemName: string, e: React.MouseEvent) => {
    const isOwned = allOwnedNames.some(n => n.toLowerCase() === itemName.toLowerCase());
    if (!isOwned) {
      if (showToast) showToast(`⚠️ You must buy or craft ${itemName} first! Equipment is not free.`);
      return;
    }

    if (triggerBurst) triggerBurst(e.clientX, e.clientY, { count: 12, colors: ['#ffd700', '#38bdf8'] });
    
    const nextSlots = { ...slots, [slotKey]: itemName };
    const nextInventory = character.inventory.includes(itemName)
      ? character.inventory
      : [...character.inventory, itemName];

    const nextChar: Character = {
      ...character,
      inventory: nextInventory,
      ...(slotKey === 'backpack' ? { equippedBackpack: itemName } : {}),
      ...(slotKey === 'satchel' ? { equippedSatchel: itemName } : {}),
      ...(currentSet === 'combat' 
        ? { paperDollSlots: nextSlots } 
        : { townPaperDollSlots: nextSlots }),
    };

    onUpdateCharacter(nextChar);
    setSelectedSlotKey(null);
    setPickerSearch('');
    if (showToast) showToast(`🛡️ Equipped ${itemName} into ${slotKey.toUpperCase()}!`);
  };

  // Handle buying items from the Town Market catalog
  const handleBuyItem = (itemName: string, shouldEquip: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    const details = getItemDetails(itemName);
    const cost = details.costGold !== undefined ? details.costGold : 5;
    const currentGold = character.wallet?.goldGears ?? 0;

    if (currentGold < cost) {
      if (showToast) {
        showToast(`⚠️ Insufficient Gold Gears! ${itemName} costs ${cost} GG (You have ${currentGold} GG). Craft it in the Workshop or earn coin!`);
      }
      return;
    }

    if (triggerBurst) triggerBurst(e.clientX, e.clientY, { count: 14, colors: ['#ffd700', '#f59e0b'] });

    const nextGold = currentGold - cost;
    const newTx: LedgerTransaction = {
      id: `tx_buy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: 'goldGears',
      amount: cost,
      direction: 'spend',
      note: `Purchased ${itemName} from Merchant`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    const nextInventory = character.inventory.includes(itemName)
      ? character.inventory
      : [...character.inventory, itemName];

    let nextSlots = { ...slots };
    if (shouldEquip && selectedSlotKey) {
      nextSlots[selectedSlotKey] = itemName;
    }

    const nextChar: Character = {
      ...character,
      inventory: nextInventory,
      wallet: {
        ...character.wallet,
        goldGears: nextGold,
      },
      ledger: [newTx, ...(character.ledger || [])],
      ...(shouldEquip && selectedSlotKey === 'backpack' ? { equippedBackpack: itemName } : {}),
      ...(shouldEquip && selectedSlotKey === 'satchel' ? { equippedSatchel: itemName } : {}),
      ...(currentSet === 'combat' 
        ? { paperDollSlots: nextSlots } 
        : { townPaperDollSlots: nextSlots }),
    };

    onUpdateCharacter(nextChar);
    if (showToast) {
      showToast(shouldEquip 
        ? `⚙️ Purchased & Equipped ${itemName} for ${cost} GG! (${nextGold} GG remaining)` 
        : `⚙️ Purchased ${itemName} for ${cost} GG! Stowed in Satchel.`);
    }
    if (shouldEquip) {
      setSelectedSlotKey(null);
      setPickerSearch('');
    }
  };

  const handleUnequipItem = (slotKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextSlots = { ...slots };
    delete nextSlots[slotKey];

    const nextChar: Character = {
      ...character,
      ...(currentSet === 'combat'
        ? { paperDollSlots: nextSlots }
        : { townPaperDollSlots: nextSlots }),
    };
    if (slotKey === 'backpack') delete nextChar.equippedBackpack;
    if (slotKey === 'satchel') delete nextChar.equippedSatchel;

    onUpdateCharacter(nextChar);
    if (showToast) showToast(`Unequipped item from ${slotKey}.`);
  };

  const toggleLoadoutSet = (targetSet: 'combat' | 'town', e: React.MouseEvent) => {
    if (triggerBurst) triggerBurst(e.clientX, e.clientY, { count: 8 });
    onUpdateCharacter({
      ...character,
      activeLoadoutSet: targetSet,
    });
    if (showToast) {
      showToast(targetSet === 'combat' ? '⚔️ Switched to Battle Loadout!' : '🍷 Switched to Town / Casual Attire!');
    }
  };

  // Inspect item details
  const getItemDetails = (name: string) => {
    const gear = itemsData.find(g => g.name.toLowerCase() === name.toLowerCase());
    const weapon = weaponsData.find(w => w.name.toLowerCase() === name.toLowerCase());
    const potion = potionsData.find(p => p.name.toLowerCase() === name.toLowerCase());
    const clothing = clothingData.find(c => c.name.toLowerCase() === name.toLowerCase());
    const jewelry = jewelryData.find(j => j.name.toLowerCase() === name.toLowerCase());
    const container = containersData.find(c => c.name.toLowerCase() === name.toLowerCase());

    const matchingBook = (books || []).find(b => b.name.toLowerCase() === name.toLowerCase());
    if (matchingBook) {
      return {
        name,
        category: 'Book',
        subCategory: 'Tome',
        dyeColor: undefined,
        material: matchingBook.coverStyle,
        styleBonus: undefined,
        desc: matchingBook.description || matchingBook.content,
        description: matchingBook.description,
        effect: `Readable open-world volume (${matchingBook.pages?.length || 1} pages). Can be read anytime. Found in: ${matchingBook.locationFound || 'Open World'}.`,
        weight: 2,
        costGold: matchingBook.costGold || 25,
        rarity: matchingBook.rarity || 'Common',
        capacityLbs: undefined,
        weightReductionPercent: undefined,
        maxVolumeSlots: undefined,
        bonusCarryCapacityLbs: undefined,
        containerType: undefined,
        isContainer: false,
      };
    }

    const itemObj = clothing || jewelry || container || gear;
    const cost = itemObj?.costGold ?? (weapon ? 12 : potion ? 8 : 5);

    return {
      name,
      category: itemObj?.category || (weapon ? 'Weapon' : potion ? 'Potion' : 'Equipment'),
      subCategory: itemObj?.subCategory,
      dyeColor: itemObj?.dyeColor,
      material: itemObj?.material,
      styleBonus: itemObj?.styleBonus,
      desc: itemObj?.desc || weapon?.desc || potion?.desc || 'Crafted adventuring item.',
      description: itemObj?.description,
      effect: itemObj?.effect || (weapon?.damageDice ? `${weapon?.damageDice} ${weapon?.damageType}` : potion?.effect || ''),
      weight: estimateItemWeight(name),
      costGold: cost,
      rarity: itemObj?.rarity || 'Common',
      capacityLbs: itemObj?.capacityLbs,
      weightReductionPercent: itemObj?.weightReductionPercent,
      maxVolumeSlots: itemObj?.maxVolumeSlots,
      bonusCarryCapacityLbs: itemObj?.bonusCarryCapacityLbs,
      containerType: itemObj?.containerType,
      isContainer: itemObj?.isContainer
    };
  };

  // Container Item Stashing / Packing
  const handlePackItem = (containerName: string, itemNameToPack: string) => {
    const currentList = bagContents[containerName] || [];
    const cDef = containersData.find(c => c.name.toLowerCase() === containerName.toLowerCase()) ||
                 itemsData.find(i => i.name.toLowerCase() === containerName.toLowerCase());

    const maxSlots = cDef?.maxVolumeSlots || 12;
    if (currentList.length >= maxSlots) {
      if (showToast) showToast(`⚠️ ${containerName} is completely full (${maxSlots}/${maxSlots} volume slots)!`);
      return;
    }

    const nextBagContents = {
      ...bagContents,
      [containerName]: [...currentList, itemNameToPack]
    };

    onUpdateCharacter({
      ...character,
      bagContents: nextBagContents
    });

    if (showToast) showToast(`🎒 Stashed "${itemNameToPack}" inside ${containerName}!`);
  };

  // Container Item Unpacking / Removing to loose inventory
  const handleUnpackItem = (containerName: string, itemIdx: number) => {
    const currentList = [...(bagContents[containerName] || [])];
    const removedItem = currentList[itemIdx];
    currentList.splice(itemIdx, 1);

    const nextBagContents = {
      ...bagContents,
      [containerName]: currentList
    };

    onUpdateCharacter({
      ...character,
      bagContents: nextBagContents
    });

    if (showToast) showToast(`Unpacked "${removedItem}" from ${containerName}.`);
  };

  // Auto-pack all loose potions and small items into container
  const handleAutoPack = (containerName: string) => {
    const currentList = [...(bagContents[containerName] || [])];
    const cDef = containersData.find(c => c.name.toLowerCase() === containerName.toLowerCase()) ||
                 itemsData.find(i => i.name.toLowerCase() === containerName.toLowerCase());
    const maxSlots = cDef?.maxVolumeSlots || 12;

    const packableCandidates = looseInventory.filter(
      item => item.toLowerCase() !== containerName.toLowerCase() &&
              !containersData.some(c => c.name.toLowerCase() === item.toLowerCase())
    );

    let packedCount = 0;
    for (const cand of packableCandidates) {
      if (currentList.length >= maxSlots) break;
      currentList.push(cand);
      packedCount++;
    }

    if (packedCount === 0) {
      if (showToast) showToast(`No eligible loose items to pack or bag is already at capacity.`);
      return;
    }

    onUpdateCharacter({
      ...character,
      bagContents: {
        ...bagContents,
        [containerName]: currentList
      }
    });

    if (showToast) showToast(`✨ Auto-packed ${packedCount} supplies into ${containerName}!`);
  };

  // Calculate items eligible for current drawer tab and search
  const activeSlotDef = PAPER_DOLL_SLOTS.find(s => s.key === selectedSlotKey);

  const getFilteredPickerItems = (): string[] => {
    if (!selectedSlotKey) return [];
    const query = pickerSearch.trim().toLowerCase();

    let candidateNames: string[] = [];
    if (pickerTab === 'satchel') {
      candidateNames = character.inventory || [];
    } else if (pickerTab === 'containers') {
      candidateNames = ownedContainers;
    } else if (pickerTab === 'wardrobe') {
      candidateNames = ownedClothing;
    } else if (pickerTab === 'jewelry') {
      candidateNames = ownedJewelry;
    } else if (pickerTab === 'armory') {
      candidateNames = ownedArmory;
    } else if (pickerTab === 'market') {
      if (marketFilterMode === 'slot' && selectedSlotKey) {
        if (selectedSlotKey === 'backpack') {
          candidateNames = containersData.filter(c => c.containerType === 'Backpack' || c.name.toLowerCase().includes('backpack') || c.name.toLowerCase().includes('rucksack')).map(c => c.name);
        } else if (selectedSlotKey === 'satchel') {
          candidateNames = containersData.filter(c => c.containerType !== 'Backpack' || c.name.toLowerCase().includes('satchel') || c.name.toLowerCase().includes('haversack') || c.name.toLowerCase().includes('pouch')).map(c => c.name);
        } else if (['cloak', 'head', 'armor', 'belt', 'gloves', 'legs', 'boots'].includes(selectedSlotKey)) {
          const slotSubMap: Record<string, string[]> = {
            cloak: ['Cloak', 'Mantle', 'Cape'],
            head: ['Hat', 'Headwear', 'Helmet', 'Hood', 'Cap'],
            armor: ['Shirt', 'Doublet', 'Tunic', 'Vest', 'Robe', 'Gambeson'],
            belt: ['Belt', 'Sash', 'Girdle'],
            gloves: ['Gloves', 'Gauntlets', 'Bracers', 'Mittens'],
            legs: ['Pants', 'Trousers', 'Breeches', 'Leggings', 'Skirt'],
            boots: ['Boots', 'Shoes', 'Footwear', 'Sandals'],
          };
          const targets = slotSubMap[selectedSlotKey] || [];
          const matched = clothingData.filter(c => targets.some(t => (c.subCategory || '').toLowerCase().includes(t.toLowerCase()))).map(c => c.name);
          candidateNames = matched.length > 0 ? matched : clothingData.map(c => c.name);
        } else if (['amulet', 'wrists', 'ring1', 'ring2'].includes(selectedSlotKey)) {
          const jewelSubMap: Record<string, string[]> = {
            amulet: ['Amulet', 'Necklace', 'Pendant', 'Medallion', 'Torc'],
            wrists: ['Bracelet', 'Cuff', 'Bangle', 'Armlet'],
            ring1: ['Ring', 'Band', 'Signet'],
            ring2: ['Ring', 'Band', 'Signet'],
          };
          const targets = jewelSubMap[selectedSlotKey] || [];
          const matched = jewelryData.filter(j => targets.some(t => (j.subCategory || '').toLowerCase().includes(t.toLowerCase()))).map(j => j.name);
          candidateNames = matched.length > 0 ? matched : jewelryData.map(j => j.name);
        } else if (selectedSlotKey === 'mainHand' || selectedSlotKey === 'offHand') {
          candidateNames = [
            ...weaponsData.map(w => w.name),
            ...itemsData.filter(i => i.category === 'Shield').map(i => i.name)
          ];
        } else {
          candidateNames = itemsData.map(i => i.name);
        }
      } else {
        candidateNames = [
          ...clothingData.map(c => c.name),
          ...jewelryData.map(j => j.name),
          ...containersData.map(c => c.name),
          ...weaponsData.map(w => w.name),
          ...itemsData.filter(i => i.category === 'Shield' || i.category === 'Armor' || i.category === 'Book').map(i => i.name),
          ...(books || []).map(b => b.name)
        ];
      }
    } else {
      candidateNames = character.inventory || [];
    }

    // Deduplicate
    const unique = Array.from(new Set(candidateNames));

    return unique.filter(name => {
      if (!query) return true;
      const details = getItemDetails(name);
      return (
        name.toLowerCase().includes(query) ||
        (details.desc && details.desc.toLowerCase().includes(query)) ||
        (details.subCategory && details.subCategory.toLowerCase().includes(query)) ||
        (details.dyeColor && details.dyeColor.toLowerCase().includes(query)) ||
        (details.material && details.material.toLowerCase().includes(query)) ||
        (details.styleBonus && details.styleBonus.toLowerCase().includes(query)) ||
        (details.effect && details.effect.toLowerCase().includes(query))
      );
    });
  };

  return (
    <div className="bg-slate-900/95 border-2 border-slate-700 rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xl relative isolate overflow-hidden">
      {/* Header & Loadout Quick-Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 text-sm">
              🛡️
            </span>
            <h4 className="font-display font-black text-base sm:text-lg text-white">
              Visual Equipment Paper Doll & Carry Bags
            </h4>
          </div>
          <p className="text-xs text-slate-400">
            Interactive anatomical equipment slots: Backpacks, Satchels, Pants, Shirts, Boots, Gloves, Amulets & Rings.
          </p>
        </div>

        {/* Loadout Preset Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono">
          <button
            type="button"
            onClick={(e) => toggleLoadoutSet('combat', e)}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentSet === 'combat'
                ? 'bg-amber-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>⚔️ Combat Gear</span>
          </button>
          <button
            type="button"
            onClick={(e) => toggleLoadoutSet('town', e)}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              currentSet === 'town'
                ? 'bg-purple-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>🍷 Town & Downtime</span>
          </button>
        </div>
      </div>

      {/* Live Encumbrance Meter Bar */}
      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
        <div className="flex flex-wrap justify-between items-center text-xs font-mono gap-2">
          <span className="text-slate-300 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold">Carry Encumbrance:</span>
            <span className="text-amber-300 font-bold">{totalFeltWeightLbs} lbs</span>
            <span className="text-slate-500">felt /</span>
            <span className="text-white font-bold">{maxCarryLbs} lbs Max</span>
            {containerBonusCapacity > 0 && (
              <span className="text-emerald-400 text-[10px] bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold">
                +{containerBonusCapacity} lbs from Bags
              </span>
            )}
          </span>

          {weightSavedLbs > 0 && (
            <span className="text-cyan-300 text-[11px] font-bold flex items-center gap-1 bg-cyan-950/50 border border-cyan-500/40 px-2 py-0.5 rounded-lg">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>⚖️ Lightened by {weightSavedLbs} lbs via Bags!</span>
            </span>
          )}
        </div>

        <div className="h-2.5 w-full bg-slate-900 rounded-full border border-slate-800 overflow-hidden relative">
          <div
            className={`h-full transition-all duration-300 ${
              totalFeltWeightLbs > heavyThreshold
                ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                : totalFeltWeightLbs > encumberedThreshold
                ? 'bg-amber-500 shadow-[0_0_8px_#f59e0b]'
                : 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
            }`}
            style={{ width: `${Math.min(100, (totalFeltWeightLbs / maxCarryLbs) * 100)}%` }}
          />
        </div>

        <div className="flex flex-wrap justify-between items-center text-[11px] font-mono gap-2">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded font-bold border ${encumbranceColor}`}>
              {encumbranceStatus}
            </span>
            <span className="text-slate-500 text-[10px]">
              Raw Cargo: {totalRawWeightLbs} lbs
            </span>
          </div>
          <span className="text-slate-400 text-right">
            {speedPenaltyDesc}
          </span>
        </div>
      </div>

      {/* PAPER DOLL VISUAL GRID (15 SLOTS / 5 ROWS x 3 COLUMNS) */}
      <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto py-2 relative">
        {/* Central Silhouette Glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 z-0">
          <div className="w-56 h-80 rounded-full bg-cyan-500/30 blur-3xl" />
        </div>

        {PAPER_DOLL_SLOTS.map((slot) => {
          const equippedName = slots[slot.key];
          const hasItem = !!equippedName;
          const details = hasItem ? getItemDetails(equippedName) : null;

          return (
            <div
              key={slot.key}
              onClick={() => {
                setSelectedSlotKey(slot.key);
                setPickerSearch('');
                // If player owns items in this category, open that tab; otherwise open Market tab
                if (['backpack', 'satchel'].includes(slot.key)) {
                  setPickerTab(ownedContainers.length > 0 ? 'containers' : 'market');
                } else if (['cloak', 'head', 'armor', 'belt', 'gloves', 'legs', 'boots'].includes(slot.key)) {
                  setPickerTab(ownedClothing.length > 0 ? 'wardrobe' : 'market');
                } else if (['amulet', 'wrists', 'ring1', 'ring2'].includes(slot.key)) {
                  setPickerTab(ownedJewelry.length > 0 ? 'jewelry' : 'market');
                } else if (['mainHand', 'offHand'].includes(slot.key)) {
                  setPickerTab(ownedArmory.length > 0 ? 'armory' : 'market');
                } else {
                  setPickerTab(character.inventory?.length > 0 ? 'satchel' : 'market');
                }
              }}
              className={`${slot.gridPos} relative z-[1] p-3 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between min-h-[96px] group ${
                hasItem
                  ? 'bg-slate-950/95 border-amber-500/70 shadow-[0_0_12px_rgba(245,158,11,0.2)] hover:border-amber-400 hover:scale-[1.02]'
                  : 'bg-slate-950/60 border-slate-800 border-dashed hover:border-slate-600 hover:bg-slate-900/80'
              }`}
            >
              <div className="flex justify-between items-start gap-1">
                {hasItem && itemImages[normalizeItemImageKey(equippedName)] ? (
                  <img
                    src={itemImages[normalizeItemImageKey(equippedName)]}
                    alt={equippedName}
                    className="w-8 h-8 rounded-md object-cover border border-amber-400/70 shrink-0 shadow"
                  />
                ) : (
                  <span className="text-lg">{slot.icon}</span>
                )}
                <span className="text-[10px] font-mono uppercase text-slate-400 group-hover:text-amber-300 font-bold truncate max-w-[85px]">
                  {slot.name.split(' ')[0]}
                </span>
              </div>

              {hasItem ? (
                <div className="space-y-0.5 mt-1">
                  <div className="font-display font-black text-xs text-white truncate" title={equippedName}>
                    {equippedName}
                  </div>
                  {details?.dyeColor && (
                    <div className="text-[9px] font-mono text-purple-300 truncate">
                      🎨 {details.dyeColor}
                    </div>
                  )}
                  {details?.weightReductionPercent ? (
                    <div className="text-[9px] font-mono text-emerald-400 font-bold truncate">
                      ✨ -{details.weightReductionPercent}% felt weight
                    </div>
                  ) : details?.effect ? (
                    <div className="text-[10px] font-mono text-cyan-300 truncate">
                      {details.effect}
                    </div>
                  ) : null}
                  <div className="flex justify-between items-center pt-1 border-t border-slate-800 text-[9px] font-mono text-slate-400">
                    <span>{details?.weight} lbs</span>
                    <button
                      type="button"
                      onClick={(e) => handleUnequipItem(slot.key, e)}
                      className="text-rose-400 hover:text-rose-300 font-bold"
                      title="Unequip"
                    >
                      Unequip
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-1">
                  <span className="text-[10px] font-mono text-slate-500 block">
                    [Empty Slot]
                  </span>
                  <span className="text-[9px] font-mono text-amber-500/60 opacity-0 group-hover:opacity-100 transition-opacity">
                    + Equip {slot.suggestedType || 'Item'}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* CARRIED CONTAINERS & BAG STORAGE MANAGER */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-base">🎒</span>
            <h5 className="font-display font-bold text-sm text-amber-300 uppercase tracking-wider">
              Carried Bags & Bag Storage ({allCarriedContainerNames.length})
            </h5>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Store items into carried bags to reduce felt weight and prevent encumbrance!
          </span>
        </div>

        {allCarriedContainerNames.length === 0 ? (
          <div className="text-center py-4 text-xs font-mono text-slate-500 space-y-1">
            <p>No backpacks or satchels currently carried or equipped.</p>
            <p className="text-[11px] text-amber-400/80">
              Equip a Backpack or Satchel in the slots above to unlock weight reduction!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allCarriedContainerNames.map((cName) => {
              const cDef = containersData.find(c => c.name.toLowerCase() === cName.toLowerCase()) ||
                           itemsData.find(i => i.name.toLowerCase() === cName.toLowerCase());
              const items = bagContents[cName] || [];
              const rawWeight = Math.round(items.reduce((acc, it) => acc + estimateItemWeight(it), 0) * 10) / 10;
              const maxLbs = cDef?.capacityLbs || 45;
              const maxSlots = cDef?.maxVolumeSlots || 12;
              const reduction = cDef?.weightReductionPercent || 0;
              const feltW = Math.round((rawWeight * (1 - reduction / 100)) * 10) / 10;
              const isEquippedBackpack = slots['backpack'] === cName;
              const isEquippedSatchel = slots['satchel'] === cName;

              return (
                <div key={cName} className="p-3 bg-slate-900 border border-slate-700/80 rounded-xl space-y-2 relative">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="font-display font-bold text-sm text-white flex items-center gap-1.5 flex-wrap">
                        <span>{cName}</span>
                        {isEquippedBackpack && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            Equipped on Back
                          </span>
                        )}
                        {isEquippedSatchel && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                            Equipped at Hip
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 mt-0.5">
                        <span>✨ -{reduction}% Felt Weight</span>
                        <span>&middot;</span>
                        <span className="text-amber-400">+{cDef?.bonusCarryCapacityLbs || 0} lbs Limit</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedBagLore(expandedBagLore === cName ? null : cName)}
                      className="text-slate-400 hover:text-white p-1"
                      title="Inspect bag details & lore"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Lore / Description dropdown */}
                  {expandedBagLore === cName && (
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-300 space-y-1.5 font-serif">
                      <p className="font-semibold text-amber-200">{cDef?.desc}</p>
                      {cDef?.description && <p className="text-slate-400 text-[11px] leading-relaxed">{cDef.description}</p>}
                      {cDef?.material && (
                        <div className="font-mono text-[10px] text-slate-500">
                          Materials: {cDef.material} &middot; Base Weight: {cDef.weightLbs} lbs
                        </div>
                      )}
                    </div>
                  )}

                  {/* Capacity Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-400">
                        Load: <span className="text-white font-bold">{rawWeight} lbs</span> / {maxLbs} lbs
                        {reduction > 0 && (
                          <span className="text-emerald-400 ml-1">({feltW} lbs felt)</span>
                        )}
                      </span>
                      <span className="text-slate-400">
                        {items.length} / {maxSlots} Slots
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          rawWeight > maxLbs
                            ? 'bg-rose-500'
                            : rawWeight > maxLbs * 0.75
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, (rawWeight / maxLbs) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Stored items list */}
                  <div className="space-y-1 pt-1">
                    <div className="text-[10px] font-mono uppercase text-slate-400 font-bold flex justify-between items-center">
                      <span>Stored Contents ({items.length})</span>
                      <button
                        type="button"
                        onClick={() => handleAutoPack(cName)}
                        className="text-[9px] text-amber-400 hover:text-amber-300 flex items-center gap-0.5 underline"
                        title="Pack loose inventory potions & tools"
                      >
                        <Sparkle className="w-2.5 h-2.5" />
                        <span>Auto-Pack Loose Supplies</span>
                      </button>
                    </div>

                    {items.length === 0 ? (
                      <div className="text-[11px] font-mono text-slate-500 italic py-1">
                        Container is empty. Pack items to lighten your load!
                      </div>
                    ) : (
                      <div className="max-h-28 overflow-y-auto space-y-1 pr-1 font-mono text-xs">
                        {items.map((it, idx) => (
                          <div
                            key={`${it}-${idx}`}
                            className="flex justify-between items-center p-1.5 bg-slate-950/70 border border-slate-800/80 rounded text-slate-300 text-[11px]"
                          >
                            <span className="truncate pr-1">{it} ({estimateItemWeight(it)} lbs)</span>
                            <button
                              type="button"
                              onClick={() => handleUnpackItem(cName, idx)}
                              className="text-rose-400 hover:text-rose-300 text-[10px] shrink-0 font-bold hover:underline"
                              title="Unpack from bag back to general inventory"
                            >
                              Unpack
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pack item dropdown selector */}
                  {looseInventory.length > 0 && items.length < maxSlots && (
                    <div className="pt-1 flex items-center gap-2">
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            handlePackItem(cName, e.target.value);
                            e.target.value = '';
                          }
                        }}
                        defaultValue=""
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-1 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-amber-400"
                      >
                        <option value="" disabled>+ Stash loose item into {cName.split(' ')[0]}...</option>
                        {looseInventory
                          .filter(i => i.toLowerCase() !== cName.toLowerCase())
                          .map((i, idx) => (
                            <option key={`${i}-${idx}`} value={i}>
                              {i} ({estimateItemWeight(i)} lbs)
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SLOT EQUIP DRAWER MODAL - Portaled to document.body to prevent parent container / sticky tab bleed */}
      {selectedSlotKey && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-950 border-2 border-amber-500/70 max-w-xl w-full rounded-2xl p-5 space-y-4 shadow-2xl relative max-h-[90vh] flex flex-col">
            <button
              type="button"
              onClick={() => setSelectedSlotKey(null)}
              className="absolute top-4 right-4 p-1 rounded-full bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
                <span>{activeSlotDef?.icon}</span>
                <span>EQUIPMENT & WARDROBE VAULT</span>
              </span>
              <h4 className="font-display font-black text-xl text-white">
                Equip to {activeSlotDef?.name}
              </h4>
              <p className="text-xs text-slate-400">
                Pick from your satchel or browse stylish adventure clothing, carried backpacks, forged jewelry, and tactical armor.
              </p>
            </div>

            {/* Source Category Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs font-mono overflow-x-auto">
              <button
                type="button"
                onClick={() => setPickerTab('containers')}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  pickerTab === 'containers'
                    ? 'bg-amber-600 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🎒 Backpacks & Bags ({ownedContainers.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('satchel')}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  pickerTab === 'satchel'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🎒 My Inventory ({character.inventory?.length || 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('wardrobe')}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  pickerTab === 'wardrobe'
                    ? 'bg-purple-600 text-white font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>👕 Clothing ({ownedClothing.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('jewelry')}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  pickerTab === 'jewelry'
                    ? 'bg-cyan-600 text-white font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>💍 Jewelry ({ownedJewelry.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('armory')}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  pickerTab === 'armory'
                    ? 'bg-slate-700 text-white font-bold shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🗡️ Weapons & Armor ({ownedArmory.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('market')}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  pickerTab === 'market'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-bold shadow'
                    : 'text-amber-300 hover:text-amber-100 bg-amber-950/40 border border-amber-500/30'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>🛒 Town Market / Buy</span>
              </button>
            </div>

            {/* Market Purse and Slot Filters */}
            {pickerTab === 'market' && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-amber-950/30 border border-amber-500/40 rounded-xl text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span className="text-slate-300">
                    Purse: <span className="text-amber-300 font-bold">{character.wallet?.goldGears ?? 0} Gold Gears</span>
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMarketFilterMode('slot')}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors ${
                      marketFilterMode === 'slot'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    🎯 For {activeSlotDef?.name.split(' ')[0]}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarketFilterMode('all')}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors ${
                      marketFilterMode === 'all'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    🌐 All Catalog
                  </button>
                </div>
              </div>
            )}

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder={
                  pickerTab === 'market'
                    ? "Search merchant catalog by name, dye, material, or perks..."
                    : "Search owned gear by name, capacity, or effect..."
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                autoFocus
              />
              {pickerSearch && (
                <button
                  type="button"
                  onClick={() => setPickerSearch('')}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {/* List of eligible items */}
            <div className="space-y-2 overflow-y-auto pr-1 flex-1 max-h-[48vh]">
              {getFilteredPickerItems().length === 0 ? (
                pickerTab === 'wardrobe' ? (
                  <div className="p-8 text-center bg-slate-900/60 border border-dashed border-slate-700 rounded-xl space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-full bg-purple-950/60 border border-purple-500/40 flex items-center justify-center text-2xl">
                      👕
                    </div>
                    <div className="space-y-1">
                      <h5 className="font-display font-bold text-base text-white">No Owned Clothing in Wardrobe (0)</h5>
                      <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                        Characters do not receive apparel for free. All garments must be purchased from town merchants or stitched in the workshop using cloth, needles, and dyes.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setPickerTab('market')}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs font-mono transition-all shadow flex items-center gap-1.5"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>🛒 Buy from Town Market</span>
                      </button>
                      {onOpenWorkshop && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlotKey(null);
                            onOpenWorkshop();
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs font-mono transition-all flex items-center gap-1.5"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          <span>🔨 Open Tailoring Workshop</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : pickerTab === 'jewelry' ? (
                  <div className="p-8 text-center bg-slate-900/60 border border-dashed border-slate-700 rounded-xl space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-full bg-cyan-950/60 border border-cyan-500/40 flex items-center justify-center text-2xl">
                      💍
                    </div>
                    <div className="space-y-1">
                      <h5 className="font-display font-bold text-base text-white">No Owned Jewelry in Satchel (0)</h5>
                      <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                        Rings, amulets, and bracelets are not free starting gear. They must be forged at the jeweler workshop or purchased with Gold Gears.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setPickerTab('market')}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs font-mono transition-all shadow flex items-center gap-1.5"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>🛒 Buy from Jeweler Market</span>
                      </button>
                      {onOpenWorkshop && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlotKey(null);
                            onOpenWorkshop();
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 font-bold text-xs font-mono transition-all flex items-center gap-1.5"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          <span>🔨 Open Jewelry Workshop</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : pickerTab === 'containers' ? (
                  <div className="p-8 text-center bg-slate-900/60 border border-dashed border-slate-700 rounded-xl space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-full bg-amber-950/60 border border-amber-500/40 flex items-center justify-center text-2xl">
                      🎒
                    </div>
                    <div className="space-y-1">
                      <h5 className="font-display font-bold text-base text-white">No Carried Backpacks or Bags (0)</h5>
                      <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                        Bags and backpacks must be crafted with canvas and leather in the workshop or bought from the general outfitter with Gold Gears.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setPickerTab('market')}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs font-mono transition-all shadow flex items-center gap-1.5"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>🛒 Buy Bags in Town Market</span>
                      </button>
                      {onOpenWorkshop && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlotKey(null);
                            onOpenWorkshop();
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs font-mono transition-all flex items-center gap-1.5"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          <span>🔨 Open Crafting Workshop</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500 font-mono space-y-2">
                    <p>No matching items found for "{pickerSearch}".</p>
                    <p className="text-[11px] text-slate-600">Try switching tabs or clearing your search term.</p>
                  </div>
                )
              ) : (
                getFilteredPickerItems().map((itemName) => {
                  const details = getItemDetails(itemName);
                  const isCurrentlyEquipped = slots[selectedSlotKey] === itemName;
                  const itemCost = details.costGold !== undefined ? details.costGold : 5;
                  const canAfford = (character.wallet?.goldGears ?? 0) >= itemCost;
                  const isMarket = pickerTab === 'market';

                  return (
                    <div
                      key={itemName}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                        isCurrentlyEquipped
                          ? 'bg-amber-950/40 border-amber-500 text-amber-200'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="font-display font-bold text-sm text-white flex items-center gap-2 flex-wrap">
                          <span>{itemName}</span>
                          {details.subCategory && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-amber-500/30">
                              {details.subCategory}
                            </span>
                          )}
                          {details.containerType && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/40">
                              📦 {details.containerType}
                            </span>
                          )}
                          {details.dyeColor && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-950/70 text-purple-300 border border-purple-500/40">
                              🎨 {details.dyeColor}
                            </span>
                          )}
                          {details.material && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                              {details.material}
                            </span>
                          )}
                        </div>

                        {details.weightReductionPercent ? (
                          <div className="text-xs font-mono text-emerald-400 flex items-center gap-1 font-bold">
                            <span>✨</span>
                            <span>Reduces contents felt weight by {details.weightReductionPercent}% &middot; Capacity: {details.capacityLbs} lbs</span>
                          </div>
                        ) : details.styleBonus ? (
                          <div className="text-xs font-mono text-amber-300 flex items-center gap-1">
                            <span>✨</span>
                            <span>{details.styleBonus}</span>
                          </div>
                        ) : details.effect ? (
                          <div className="text-xs font-mono text-cyan-300">
                            {details.effect}
                          </div>
                        ) : null}

                        <div className="text-[10px] text-slate-400 font-serif line-clamp-2">
                          {details.desc}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                        <div className="text-right text-[10px] font-mono text-slate-400">
                          <div>{details.weight} lbs</div>
                          <div className="text-amber-400 font-bold">💰 {itemCost}g</div>
                        </div>

                        {isCurrentlyEquipped ? (
                          <span className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs font-mono">
                            Equipped ✓
                          </span>
                        ) : isMarket ? (
                          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5">
                            {canAfford ? (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => handleBuyItem(itemName, true, e)}
                                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-bold text-xs font-mono transition-all shadow"
                                >
                                  Buy & Equip ({itemCost}g)
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleBuyItem(itemName, false, e)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-mono transition-all"
                                  title="Purchase to satchel without equipping"
                                >
                                  + Satchel
                                </button>
                              </>
                            ) : (
                              <span className="px-2.5 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/80 text-rose-300 font-mono text-[11px]">
                                Need {itemCost} GP
                              </span>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleEquipItem(selectedSlotKey, itemName, e)}
                            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs font-mono transition-all shadow"
                          >
                            Equip
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
