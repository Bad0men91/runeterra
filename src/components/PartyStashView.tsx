import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { StashItem, Character } from '../types';
import { 
  Package, Plus, Trash2, ArrowRight, ArrowLeft, Search, Filter, 
  Sparkles, Shield, AlertTriangle, X, Check, ArrowRightLeft 
} from 'lucide-react';

const STASH_CATEGORIES = [
  'All',
  'Magic Item',
  'Trophy & Part',
  'Consumable',
  'Trade Good',
  'Relic',
  'Gear',
] as const;

const CONTAINERS = [
  { id: 'all', label: '📦 All Stash Locations', maxLbs: 0 },
  { id: 'Bag of Holding', label: '🎒 Bag of Holding', maxLbs: 500, desc: 'Dimensional sack (500 lbs max)' },
  { id: 'Pack Mule / Wagon', label: '🐎 Pack Mule & Cart', maxLbs: 1000, desc: 'Beasts of burden & carriage' },
  { id: 'Camp Vault', label: '⛺ Camp Vault & Chest', maxLbs: 5000, desc: 'Secured campsite storage' },
] as const;

const PRESET_ITEMS = [
  { name: 'Refillable Health Potion', category: 'Consumable', weightLbs: 0.5, value: '50 Gold Gears', notes: 'Restores 4d4 + 4 HP; refills at camp.' },
  { name: 'Refined Petricite Ingot', category: 'Trade Good', weightLbs: 5, value: '100 Gold Gears', notes: 'Demacian magic-absorbing white stone metal.' },
  { name: 'Baron Nashor Venom Fang', category: 'Trophy & Part', weightLbs: 4, value: '250 Gold Gears', notes: 'Acid-etched fang claimed from the Void Rift terror.' },
  { name: 'Zaun Shimmer Catalyst Vial', category: 'Trophy & Part', weightLbs: 0.5, value: '75 Gold Gears', notes: 'Glows violet with volatile chem-tech energy.' },
  { name: 'Cloud Drake Storm Feather', category: 'Trophy & Part', weightLbs: 0.2, value: '60 Gold Gears', notes: 'Conducts tempest speed enchantments.' },
  { name: 'Scroll of Arcane Comet (Tier 3)', category: 'Magic Item', weightLbs: 0.1, value: '150 Gold Gears', notes: 'Hurl a celestial comet without spending mana.' },
  { name: 'Poro-Snax Ration Pack (10 days)', category: 'Consumable', weightLbs: 3, value: '15 Gold Gears', notes: 'Hearty Freljordian biscuits adored by Poros.' },
  { name: 'Shuriman Sun-Disc Fragment', category: 'Relic', weightLbs: 6, value: '300 Gold Gears', notes: 'Humming with ancient Ascended solar energy.' },
];

export const PartyStashView: React.FC = () => {
  const { campaign, saveCampaign, characters, saveCharacters, showToast, triggerBurst } = useCampaign();

  const [selectedContainer, setSelectedContainer] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [transferItem, setTransferItem] = useState<StashItem | null>(null);

  // Form states
  const [itemForm, setItemForm] = useState<{
    name: string;
    quantity: number;
    category: StashItem['category'];
    weightLbs: number;
    value: string;
    notes: string;
    container: StashItem['container'];
  }>({
    name: '',
    quantity: 1,
    category: 'Trade Good',
    weightLbs: 1,
    value: '',
    notes: '',
    container: 'Bag of Holding',
  });

  // Transfer to Hero
  const [selectedHeroId, setSelectedHeroId] = useState<string>('');
  const [transferQuantity, setTransferQuantity] = useState<number>(1);

  // Deposit from Hero
  const [depositHeroId, setDepositHeroId] = useState<string>(characters[0]?.id || '');
  const [selectedDepositItems, setSelectedDepositItems] = useState<string[]>([]);
  const [targetDepositContainer, setTargetDepositContainer] = useState<StashItem['container']>('Bag of Holding');

  const stash = campaign.partyStash || [];

  // Filter stash items
  const filteredItems = stash.filter(item => {
    if (selectedContainer !== 'all' && item.container !== selectedContainer) return false;
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Calculate container weights
  const bagOfHoldingWeight = stash
    .filter(i => i.container === 'Bag of Holding')
    .reduce((acc, i) => acc + (i.weightLbs || 0) * (i.quantity || 1), 0);

  const wagonWeight = stash
    .filter(i => i.container === 'Pack Mule / Wagon')
    .reduce((acc, i) => acc + (i.weightLbs || 0) * (i.quantity || 1), 0);

  const totalStashWeight = stash.reduce((acc, i) => acc + (i.weightLbs || 0) * (i.quantity || 1), 0);

  // Handle Add Item
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name.trim()) return;

    const newItem: StashItem = {
      id: `stash-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: itemForm.name.trim(),
      quantity: Math.max(1, Number(itemForm.quantity) || 1),
      category: itemForm.category,
      weightLbs: Math.max(0, Number(itemForm.weightLbs) || 0),
      value: itemForm.value.trim(),
      notes: itemForm.notes.trim(),
      container: itemForm.container,
      addedBy: 'Party Stash',
      dateAdded: new Date().toISOString().slice(0, 10),
    };

    const updated = [newItem, ...stash];
    await saveCampaign({ partyStash: updated });
    setShowAddItemModal(false);
    setItemForm({
      name: '',
      quantity: 1,
      category: 'Trade Good',
      weightLbs: 1,
      value: '',
      notes: '',
      container: 'Bag of Holding',
    });
    showToast(`Added ${newItem.name} to Party Stash!`);
  };

  // Quick Preset Add
  const handleAddPreset = async (preset: typeof PRESET_ITEMS[0]) => {
    const newItem: StashItem = {
      id: `stash-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: preset.name,
      quantity: 1,
      category: preset.category as any,
      weightLbs: preset.weightLbs,
      value: preset.value,
      notes: preset.notes,
      container: 'Bag of Holding',
      addedBy: 'Party Loot',
      dateAdded: new Date().toISOString().slice(0, 10),
    };

    const updated = [newItem, ...stash];
    await saveCampaign({ partyStash: updated });
    showToast(`Added ${preset.name} to Bag of Holding!`);
  };

  // Delete Item
  const handleDeleteItem = async (id: string) => {
    const updated = stash.filter(i => i.id !== id);
    await saveCampaign({ partyStash: updated });
    showToast('Item removed from Party Stash.');
  };

  // Transfer item from Stash to Hero Sheet
  const handleExecuteTransferToHero = async () => {
    if (!transferItem || !selectedHeroId) return;

    const hero = characters.find(c => c.id === selectedHeroId);
    if (!hero) return;

    const qtyToTransfer = Math.min(transferQuantity, transferItem.quantity);
    const itemString = qtyToTransfer > 1 
      ? `${transferItem.name} (${qtyToTransfer}x)` 
      : transferItem.name;

    // 1. Add to Hero's inventory
    const updatedCharacters = characters.map(c => {
      if (c.id === hero.id) {
        return {
          ...c,
          inventory: [...(c.inventory || []), itemString],
        };
      }
      return c;
    });

    // 2. Adjust or remove from Stash
    let updatedStash: StashItem[];
    if (transferItem.quantity <= qtyToTransfer) {
      updatedStash = stash.filter(i => i.id !== transferItem.id);
    } else {
      updatedStash = stash.map(i => {
        if (i.id === transferItem.id) {
          return { ...i, quantity: i.quantity - qtyToTransfer };
        }
        return i;
      });
    }

    await saveCharacters(updatedCharacters);
    await saveCampaign({ partyStash: updatedStash });
    showToast(`Transferred ${itemString} to ${hero.name}'s inventory sheet!`);
    setTransferItem(null);
  };

  // Deposit items from Hero to Stash
  const handleExecuteDepositFromHero = async () => {
    const hero = characters.find(c => c.id === depositHeroId);
    if (!hero || selectedDepositItems.length === 0) return;

    const newStashItems: StashItem[] = selectedDepositItems.map(name => ({
      id: `stash-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name,
      quantity: 1,
      category: 'Gear',
      weightLbs: 2,
      value: 'Market value',
      notes: `Deposited from ${hero.name}'s pack`,
      container: targetDepositContainer,
      addedBy: hero.name,
      dateAdded: new Date().toISOString().slice(0, 10),
    }));

    // Remove selected items from Hero
    const remainingInventory = (hero.inventory || []).filter(item => !selectedDepositItems.includes(item));
    const updatedCharacters = characters.map(c => {
      if (c.id === hero.id) {
        return { ...c, inventory: remainingInventory };
      }
      return c;
    });

    const updatedStash = [...newStashItems, ...stash];
    await saveCharacters(updatedCharacters);
    await saveCampaign({ partyStash: updatedStash });
    showToast(`Deposited ${selectedDepositItems.length} items from ${hero.name} into ${targetDepositContainer}!`);
    setShowDepositModal(false);
    setSelectedDepositItems([]);
  };

  const depositHero = characters.find(c => c.id === depositHeroId);

  return (
    <div className="space-y-4">
      {/* Header & Capacity Gauges */}
      <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/80 rounded-lg p-5 space-y-4 shadow-xl">
        <div className="flex justify-between items-start border-b border-[var(--line)] pb-3 flex-wrap gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
              <Package className="w-5 h-5 text-[var(--gold)]" />
              <span>Bag of Holding & Shared Party Stash</span>
            </h3>
            <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
              Track collective quest relics, monster trophies, wagon cargo, and transfer items seamlessly to character sheets.
            </p>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setDepositHeroId(characters[0]?.id || '');
                setSelectedDepositItems([]);
                setShowDepositModal(true);
              }}
              className="btn text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[var(--gold)]" />
              <span>Deposit from Hero</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddItemModal(true)}
              className="btn solid text-xs py-1.5 px-3 flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Loot Item</span>
            </button>
          </div>
        </div>

        {/* Storage Container Status Gauges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Bag of Holding Gauge */}
          <div className="p-3.5 bg-[var(--bg)] border border-[var(--gold)]/40 rounded-lg space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-display font-bold text-[var(--gold-bright)] flex items-center gap-1.5">
                <span>🎒 Bag of Holding</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--parchment)]">
                {bagOfHoldingWeight.toFixed(1)} / 500 lbs
              </span>
            </div>
            <div className="w-full bg-[var(--bg-elev)] h-2 rounded-full overflow-hidden border border-[var(--line)]">
              <div
                className={`h-full transition-all duration-300 ${
                  bagOfHoldingWeight > 500
                    ? 'bg-rose-500'
                    : bagOfHoldingWeight > 400
                    ? 'bg-amber-500'
                    : 'bg-[var(--gold)]'
                }`}
                style={{ width: `${Math.min(100, (bagOfHoldingWeight / 500) * 100)}%` }}
              />
            </div>
            {bagOfHoldingWeight > 500 && (
              <div className="text-[10px] text-rose-400 font-mono flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                <span>OVERLOAD WARNING: Risk of astral rift tear!</span>
              </div>
            )}
          </div>

          {/* Pack Mule / Wagon Gauge */}
          <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)] rounded-lg space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-display font-bold text-[var(--parchment)] flex items-center gap-1.5">
                <span>🐎 Pack Mule & Cart</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--parchment-dim)]">
                {wagonWeight.toFixed(1)} / 1,000 lbs
              </span>
            </div>
            <div className="w-full bg-[var(--bg-elev)] h-2 rounded-full overflow-hidden border border-[var(--line)]">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.min(100, (wagonWeight / 1000) * 100)}%` }}
              />
            </div>
          </div>

          {/* Combined Total */}
          <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)] rounded-lg flex items-center justify-between text-xs">
            <div>
              <div className="font-mono text-[10px] uppercase text-[var(--parchment-dim)]">Total Party Cargo</div>
              <div className="font-display font-bold text-lg text-[var(--parchment)] mt-0.5">
                {totalStashWeight.toFixed(1)} lbs &middot; {stash.length} items
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Add Presets Bar */}
      <div className="p-3 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg space-y-2">
        <div className="text-[11px] font-mono uppercase text-[var(--gold-bright)] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[var(--gold)]" />
          <span>Quick-Add Runeterra Loot & Trophies:</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {PRESET_ITEMS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAddPreset(preset)}
              className="px-2.5 py-1 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded text-[11px] font-mono text-[var(--parchment-dim)] hover:text-[var(--parchment)] whitespace-nowrap transition-colors flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3 h-3 text-[var(--gold)]" />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Controls Bar: Container Selector, Category Filter, Search */}
      <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        {/* Container Buttons */}
        <div className="flex gap-1 overflow-x-auto pb-1 md:pb-0">
          {CONTAINERS.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedContainer(c.id)}
              className={`px-3 py-1.5 rounded text-xs font-mono whitespace-nowrap transition-all ${
                selectedContainer === c.id
                  ? 'bg-[var(--gold)] text-black font-bold shadow-md'
                  : 'bg-[var(--bg-elev-2)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Search & Category Filter */}
        <div className="flex gap-2">
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="bg-[var(--bg-elev-2)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)]"
          >
            {STASH_CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--parchment-dim)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search stash..."
              className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] text-xs pl-8 pr-2.5 py-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Stash Items List */}
      {filteredItems.length === 0 ? (
        <div className="p-8 bg-[var(--bg-elev-2)] border border-dashed border-[var(--line)] rounded-lg text-center space-y-2">
          <Package className="w-8 h-8 text-[var(--parchment-dim)] mx-auto opacity-50" />
          <p className="text-xs font-mono text-[var(--parchment-dim)] italic">
            No items in this storage compartment. Use &apos;Add Loot Item&apos; or quick presets above to store quest treasures.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredItems.map(item => (
            <div
              key={item.id}
              className="bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)] p-4 rounded-lg space-y-3 transition-all group"
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--gold)]/15 text-[var(--gold-bright)] border border-[var(--gold)]/30">
                      {item.category}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--parchment-dim)]">
                      {item.container}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-sm text-[var(--parchment)] mt-1">
                    {item.quantity > 1 ? `${item.quantity}x ` : ''}{item.name}
                  </h4>
                </div>

                <div className="text-right">
                  <div className="font-mono text-xs font-bold text-[var(--gold-bright)]">
                    {item.value || 'Priceless'}
                  </div>
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)]">
                    {((item.weightLbs || 0) * (item.quantity || 1)).toFixed(1)} lbs
                  </div>
                </div>
              </div>

              {item.notes && (
                <p className="text-xs text-[var(--parchment-dim)] bg-[var(--bg)] p-2 rounded border border-[var(--line)]">
                  {item.notes}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex justify-between items-center pt-1 border-t border-[var(--line)] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTransferItem(item);
                    setSelectedHeroId(characters[0]?.id || '');
                    setTransferQuantity(1);
                  }}
                  className="btn text-[11px] py-1 px-2.5 flex items-center gap-1 hover:border-[var(--gold)]"
                >
                  <ArrowRight className="w-3 h-3 text-[var(--gold)]" />
                  <span>Give to Hero</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="text-[var(--parchment-dim)] hover:text-rose-400 p-1 transition-colors"
                  title="Remove from stash"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: ADD LOOT ITEM */}
      {showAddItemModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={e => { if (e.target === e.currentTarget) setShowAddItemModal(false); }}
        >
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-6 rounded-lg max-w-md w-full space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowAddItemModal(false)}
              className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] flex items-center gap-2">
              <Package className="w-5 h-5 text-[var(--gold)]" />
              <span>Add Item to Party Stash</span>
            </h3>

            <form onSubmit={handleSaveItem} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Item Name</label>
                <input
                  type="text"
                  value={itemForm.name}
                  onChange={e => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="e.g. Megalodon Jaw Fragment or Tier 2 Mana Crystal"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Category</label>
                  <select
                    value={itemForm.category}
                    onChange={e => setItemForm({ ...itemForm, category: e.target.value as any })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                  >
                    {STASH_CATEGORIES.filter(c => c !== 'All').map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Store In</label>
                  <select
                    value={itemForm.container}
                    onChange={e => setItemForm({ ...itemForm, container: e.target.value as any })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                  >
                    <option value="Bag of Holding">🎒 Bag of Holding</option>
                    <option value="Pack Mule / Wagon">🐎 Pack Mule / Wagon</option>
                    <option value="Camp Vault">⛺ Camp Vault</option>
                    <option value="Party Stash">📦 General Stash</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={itemForm.quantity}
                    onChange={e => setItemForm({ ...itemForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Weight (lbs/ea)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={itemForm.weightLbs}
                    onChange={e => setItemForm({ ...itemForm, weightLbs: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Est. Value</label>
                  <input
                    type="text"
                    value={itemForm.value}
                    onChange={e => setItemForm({ ...itemForm, value: e.target.value })}
                    placeholder="e.g. 50 GP"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Notes / Description</label>
                <textarea
                  value={itemForm.notes}
                  onChange={e => setItemForm({ ...itemForm, notes: e.target.value })}
                  placeholder="Properties, origin, magical resonance..."
                  rows={2}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              <button type="submit" className="btn solid text-xs py-2.5 w-full">
                Add to Stash
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: TRANSFER TO HERO */}
      {transferItem && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={e => { if (e.target === e.currentTarget) setTransferItem(null); }}
        >
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-6 rounded-lg max-w-sm w-full space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setTransferItem(null)}
              className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
              <ArrowRight className="w-4 h-4 text-[var(--gold)]" />
              <span>Transfer to Hero Inventory</span>
            </h3>

            <div className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg text-xs space-y-1">
              <div className="font-display font-bold text-[var(--parchment)]">{transferItem.name}</div>
              <div className="font-mono text-[10px] text-[var(--parchment-dim)]">
                Available in {transferItem.container}: {transferItem.quantity} units
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Recipient Adventurer
                </label>
                <select
                  value={selectedHeroId}
                  onChange={e => setSelectedHeroId(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] focus:border-[var(--gold)]"
                >
                  {characters.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Lvl {c.level} {c.className})
                    </option>
                  ))}
                </select>
              </div>

              {transferItem.quantity > 1 && (
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Transfer Quantity (Max {transferItem.quantity})
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={transferItem.quantity}
                    value={transferQuantity}
                    onChange={e => setTransferQuantity(Math.max(1, Math.min(transferItem.quantity, Number(e.target.value) || 1)))}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)] text-center"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleExecuteTransferToHero}
                className="btn solid text-xs py-2.5 w-full font-display font-bold uppercase tracking-wider"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: DEPOSIT FROM HERO */}
      {showDepositModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={e => { if (e.target === e.currentTarget) setShowDepositModal(false); }}
        >
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-6 rounded-lg max-w-md w-full space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowDepositModal(false)}
              className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
              <ArrowLeft className="w-4 h-4 text-[var(--gold)]" />
              <span>Deposit Items from Hero Pack</span>
            </h3>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Adventurer</label>
                  <select
                    value={depositHeroId}
                    onChange={e => {
                      setDepositHeroId(e.target.value);
                      setSelectedDepositItems([]);
                    }}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                  >
                    {characters.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Target Storage</label>
                  <select
                    value={targetDepositContainer}
                    onChange={e => setTargetDepositContainer(e.target.value as any)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-2 rounded text-[var(--parchment)]"
                  >
                    <option value="Bag of Holding">🎒 Bag of Holding</option>
                    <option value="Pack Mule / Wagon">🐎 Pack Mule / Wagon</option>
                    <option value="Camp Vault">⛺ Camp Vault</option>
                  </select>
                </div>
              </div>

              {/* Items in Adventurer Pack */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">
                  Select Items to Move into {targetDepositContainer}:
                </label>

                {!depositHero || (depositHero.inventory || []).length === 0 ? (
                  <div className="p-4 bg-[var(--bg)] border border-dashed border-[var(--line)] rounded text-xs text-center text-[var(--parchment-dim)] italic">
                    {depositHero?.name || 'Hero'} has no items in their personal inventory.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {(depositHero.inventory || []).map((itemName, idx) => {
                      const isSelected = selectedDepositItems.includes(itemName);
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            setSelectedDepositItems(prev =>
                              prev.includes(itemName)
                                ? prev.filter(i => i !== itemName)
                                : [...prev, itemName]
                            );
                          }}
                          className={`p-2.5 rounded border text-xs cursor-pointer flex items-center justify-between transition-all select-none ${
                            isSelected
                              ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)]'
                              : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment)] hover:border-[var(--gold)]/50'
                          }`}
                        >
                          <span>{itemName}</span>
                          <div className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] ${
                            isSelected ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--line)]'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleExecuteDepositFromHero}
                disabled={selectedDepositItems.length === 0}
                className="btn solid text-xs py-2.5 w-full font-display font-bold uppercase tracking-wider disabled:opacity-50"
              >
                Deposit {selectedDepositItems.length} Selected Item(s)
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
