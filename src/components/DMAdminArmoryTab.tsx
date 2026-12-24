import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Character, Wallet, LedgerTransaction, EquippedWeapon, EquippedArmor, GearItem } from '../types';
import { itemsData, potionsData, containersData } from '../data/itemsData';
import { weaponsData } from '../data/weaponsData';
import { clothingData } from '../data/clothingData';
import { jewelryData } from '../data/jewelryData';
import { CRAFTING_MATERIALS } from '../data/professionsData';
import { 
  Award, Search, Sparkles, Plus, Trash2, Shield, Swords, 
  Coins, Package, Shirt, Gem, Landmark, CheckCircle2, User, X, Filter
} from 'lucide-react';

export const DMAdminArmoryTab: React.FC = () => {
  const { characters, saveCharacter, books, showToast, triggerBurst } = useCampaign();

  const [selectedCharId, setSelectedCharId] = useState<string>(characters[0]?.id || '');

  useEffect(() => {
    if (characters.length > 0 && (!selectedCharId || !characters.some(c => c.id === selectedCharId))) {
      setSelectedCharId(characters[0].id);
    }
  }, [characters, selectedCharId]);
  const [activeCatalogTab, setActiveCatalogTab] = useState<
    'all' | 'weapons' | 'armor' | 'clothing' | 'jewelry' | 'containers' | 'potions' | 'gear' | 'materials' | 'books'
  >('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Wealth adjustment state
  const [currencyKey, setCurrencyKey] = useState<string>('goldGears');
  const [wealthTarget, setWealthTarget] = useState<'pouch' | 'vault'>('pouch');
  const [wealthAmount, setWealthAmount] = useState<number>(100);
  const [wealthReason, setWealthReason] = useState<string>('Piltover Council Award');

  // Custom item state
  const [customName, setCustomName] = useState<string>('');
  const [customCategory, setCustomCategory] = useState<string>('Adventuring Gear');
  const [customDesc, setCustomDesc] = useState<string>('');
  const [customEffect, setCustomEffect] = useState<string>('');

  const selectedChar = characters.find(c => c.id === selectedCharId) || characters[0];

  if (!selectedChar) {
    return (
      <div className="p-8 text-center text-[var(--parchment-dim)] bg-[var(--bg-elev-2)] rounded-xl border border-[var(--line)]">
        No characters created yet. Create a character first to manage equipment and wealth.
      </div>
    );
  }

  // Update selected character atomically in Firestore
  const updateCharacter = async (updated: Character) => {
    await saveCharacter(updated);
  };

  // Cleanse curses and status afflictions
  const handleCleanseConditions = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 22, colors: ['#ffd700', '#10b981', '#38bdf8'] });
    const updated: Character = {
      ...selectedChar,
      conditions: [],
    };
    updateCharacter(updated);
    showToast(`✨ Cleansed all curses and afflictions from ${selectedChar.name}!`);
  };

  // Remove single condition
  const handleRemoveCondition = (cond: string) => {
    const next = (selectedChar.conditions || []).filter(c => c !== cond);
    updateCharacter({ ...selectedChar, conditions: next });
    showToast(`Removed affliction: ${cond}`);
  };

  // Add condition / curse
  const handleAddCondition = (cond: string) => {
    const cur = selectedChar.conditions || [];
    if (!cur.includes(cond)) {
      updateCharacter({ ...selectedChar, conditions: [...cur, cond] });
      showToast(`Added ${cond} to ${selectedChar.name}`);
    }
  };

  // Adjust Wealth (Add or Deduct)
  const handleAdjustWealth = (direction: 'add' | 'deduct', e: React.MouseEvent) => {
    if (!wealthAmount || wealthAmount <= 0) {
      showToast('⚠️ Please enter a valid wealth amount.');
      return;
    }

    triggerBurst(e.clientX, e.clientY, { count: 14, colors: ['#ffd700', '#f59e0b'] });

    const isPouch = wealthTarget === 'pouch';
    const targetWallet: Wallet = isPouch 
      ? { ...(selectedChar.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }) }
      : { ...(selectedChar.bankVault || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }) };

    const curVal = targetWallet[currencyKey] || 0;
    const delta = direction === 'add' ? wealthAmount : -wealthAmount;
    const nextVal = Math.max(0, curVal + delta);
    targetWallet[currencyKey] = nextVal;

    const newTx: LedgerTransaction = {
      id: `tx_adm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      currency: currencyKey,
      amount: wealthAmount,
      direction: direction === 'add' ? 'earn' : 'spend',
      note: `[Admin / DM] ${wealthReason.trim() || 'Council Grant'} (${isPouch ? 'Carried Pouch' : 'Bank Vault'})`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    const updatedChar: Character = {
      ...selectedChar,
      ...(isPouch ? { wallet: targetWallet } : { bankVault: targetWallet }),
      ledger: [newTx, ...(selectedChar.ledger || [])],
    };

    updateCharacter(updatedChar);
    showToast(`👑 Admin adjusted ${selectedChar.name}'s ${isPouch ? 'Carried Pouch' : 'Bank Vault'}: ${delta > 0 ? `+${delta}` : delta} ${currencyKey}!`);
  };

  // Grant Item to Character Inventory
  const handleGrantItem = (itemName: string, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 12, colors: ['#ffd700', '#a855f7'] });
    const currentInv = selectedChar.inventory || [];
    const nextInv = currentInv.includes(itemName) ? currentInv : [...currentInv, itemName];

    const updated: Character = {
      ...selectedChar,
      inventory: nextInv,
    };
    updateCharacter(updated);
    showToast(`🎁 Admin granted ${itemName} to ${selectedChar.name}'s satchel!`);
  };

  // Grant Item and Equip
  const handleGrantAndEquipItem = (itemName: string, itemType: string, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#ffd700', '#38bdf8', '#10b981'] });
    const currentInv = selectedChar.inventory || [];
    const nextInv = currentInv.includes(itemName) ? currentInv : [...currentInv, itemName];

    let nextChar: Character = { ...selectedChar, inventory: nextInv };

    // Check weapon
    const wObj = weaponsData.find(w => w.name.toLowerCase() === itemName.toLowerCase());
    if (wObj) {
      const newW: EquippedWeapon = {
        name: wObj.name,
        category: wObj.category,
        damageDice: wObj.damageDice,
        damageType: wObj.damageType,
        keyAbility: wObj.keyAbility,
        finesse: wObj.finesse,
        properties: wObj.properties,
        proficient: true,
      };
      nextChar.equippedWeapons = [...(nextChar.equippedWeapons || []), newW];
    }

    // Check armor / shield
    const armObj = itemsData.find(i => (i.category === 'Armor' || i.category === 'Shield') && i.name.toLowerCase() === itemName.toLowerCase());
    if (armObj) {
      const newArm: EquippedArmor = {
        name: armObj.name,
        armorType: armObj.armorType || (armObj.category === 'Shield' ? 'Shield' : 'Medium'),
        baseAc: armObj.baseAc || 12,
        ...(armObj.dexCap !== undefined ? { dexCap: armObj.dexCap } : {}),
        ...(armObj.minStr !== undefined ? { minStr: armObj.minStr } : {}),
        stealthDisadvantage: !!armObj.stealthDisadvantage,
        weightLbs: armObj.weightLbs || 10,
        description: armObj.desc,
      };
      const curArm = nextChar.equippedArmor || [];
      const isShield = newArm.armorType === 'Shield';
      const filtered = curArm.filter(a => isShield ? a.armorType !== 'Shield' : a.armorType === 'Shield');
      nextChar.equippedArmor = [...filtered, newArm];
    }

    // Check clothing / paper doll slot
    const clothObj = clothingData.find(c => c.name.toLowerCase() === itemName.toLowerCase());
    const slotKey = clothObj?.slot || (
      itemType === 'clothing' ? 'chest' :
      itemType === 'jewelry' ? 'amulet' :
      itemType === 'containers' ? 'backpack' : undefined
    );

    if (slotKey) {
      const curSlots = { ...(nextChar.paperDollSlots || {}) };
      curSlots[slotKey] = itemName;
      nextChar.paperDollSlots = curSlots;
      if (slotKey === 'backpack') nextChar.equippedBackpack = itemName;
      if (slotKey === 'satchel') nextChar.equippedSatchel = itemName;
    }

    // Check container
    const contObj = containersData.find(c => c.name.toLowerCase() === itemName.toLowerCase());
    if (contObj) {
      const isSatchel = contObj.name.toLowerCase().includes('satchel') || contObj.name.toLowerCase().includes('pouch');
      const sKey = isSatchel ? 'satchel' : 'backpack';
      const curSlots = { ...(nextChar.paperDollSlots || {}) };
      curSlots[sKey] = itemName;
      nextChar.paperDollSlots = curSlots;
      if (sKey === 'backpack') nextChar.equippedBackpack = itemName;
      if (sKey === 'satchel') nextChar.equippedSatchel = itemName;
    }

    updateCharacter(nextChar);
    showToast(`⚡ Admin granted & equipped ${itemName} on ${selectedChar.name}!`);
  };

  // Custom Item Creation
  const handleCreateCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      showToast('⚠️ Please provide a custom item name.');
      return;
    }

    const currentInv = selectedChar.inventory || [];
    const updated: Character = {
      ...selectedChar,
      inventory: [...currentInv, customName.trim()],
    };
    updateCharacter(updated);
    showToast(`✨ Created & granted custom item "${customName.trim()}" to ${selectedChar.name}!`);
    setCustomName('');
    setCustomDesc('');
    setCustomEffect('');
  };

  // Compile full search items
  const getCatalogItems = () => {
    const list: Array<{
      id: string;
      name: string;
      category: string;
      subType?: string;
      desc: string;
      effect?: string;
      cost?: number;
      weight?: number;
      rawType: 'weapons' | 'armor' | 'clothing' | 'jewelry' | 'containers' | 'potions' | 'gear' | 'materials' | 'books';
    }> = [];

    if (activeCatalogTab === 'all' || activeCatalogTab === 'weapons') {
      weaponsData.forEach(w => {
        list.push({
          id: `w_${w.id}`,
          name: w.name,
          category: `Weapon (${w.category})`,
          desc: w.desc,
          effect: `${w.damageDice} ${w.damageType} &bull; ${w.properties}`,
          cost: 15,
          weight: 3,
          rawType: 'weapons',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'armor') {
      itemsData.filter(i => i.category === 'Armor' || i.category === 'Shield').forEach(a => {
        list.push({
          id: `a_${a.id}`,
          name: a.name,
          category: `Armor (${a.armorType || a.category})`,
          desc: a.desc,
          effect: `Base AC: ${a.baseAc} &bull; Weight: ${a.weightLbs} lbs`,
          cost: a.costGold || 25,
          weight: a.weightLbs || 10,
          rawType: 'armor',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'clothing') {
      clothingData.forEach(c => {
        list.push({
          id: `c_${c.id}`,
          name: c.name,
          category: `Attire (${c.slot || 'Clothes'})`,
          desc: c.desc,
          effect: `${c.material || 'Cloth'} &bull; ${c.effect || 'Attire'}`,
          cost: c.costGold || 5,
          weight: c.weightLbs || 1,
          rawType: 'clothing',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'jewelry') {
      jewelryData.forEach(j => {
        list.push({
          id: `j_${j.id}`,
          name: j.name,
          category: `Jewelry (${j.slot || 'Jewelry'})`,
          desc: j.desc,
          effect: `${j.material || 'Forged Metal'} &bull; ${j.effect || 'Relic'}`,
          cost: j.costGold || 20,
          weight: j.weightLbs || 0.2,
          rawType: 'jewelry',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'containers') {
      containersData.forEach(cnt => {
        list.push({
          id: `cnt_${cnt.id}`,
          name: cnt.name,
          category: `Backpack / Bag`,
          desc: cnt.desc,
          effect: `Capacity: ${cnt.capacityLbs} lbs &bull; Felt Weight: -${cnt.weightReductionPercent}%`,
          cost: cnt.costGold || 8,
          weight: cnt.weightLbs || 3,
          rawType: 'containers',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'potions') {
      potionsData.forEach(p => {
        list.push({
          id: `p_${p.id}`,
          name: p.name,
          category: `Potion (${p.rarity})`,
          desc: p.desc,
          effect: p.effect,
          cost: 10,
          weight: 0.5,
          rawType: 'potions',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'gear') {
      itemsData.filter(i => i.category !== 'Armor' && i.category !== 'Shield').forEach(g => {
        list.push({
          id: `g_${g.id}`,
          name: g.name,
          category: g.category || 'Adventuring Gear',
          desc: g.desc,
          effect: g.effect,
          cost: g.costGold || 5,
          weight: g.weightLbs || 2,
          rawType: 'gear',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'materials') {
      CRAFTING_MATERIALS.forEach(m => {
        list.push({
          id: `m_${m.id}`,
          name: m.name,
          category: `Material (${m.category})`,
          desc: m.description,
          effect: `Rarity: ${m.rarity}`,
          cost: m.valueGold || 5,
          weight: 1,
          rawType: 'materials',
        });
      });
    }

    if (activeCatalogTab === 'all' || activeCatalogTab === 'books') {
      (books || []).forEach(b => {
        list.push({
          id: `book_${b.id}`,
          name: b.name,
          category: `Book (${b.category || 'Tome'})`,
          desc: b.description || b.content,
          effect: `${b.pages?.length || 1} Pages &bull; By ${b.author || 'Anonymous'}`,
          cost: b.costGold || 25,
          weight: 2,
          rawType: 'books',
        });
      });
    }

    if (!searchTerm.trim()) return list;

    const term = searchTerm.toLowerCase();
    return list.filter(item => 
      item.name.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term) ||
      item.desc.toLowerCase().includes(term) ||
      (item.effect && item.effect.toLowerCase().includes(term))
    );
  };

  const catalogItems = getCatalogItems();

  return (
    <div className="space-y-4 animate-fade-in text-[var(--parchment)]">
      {/* Top Banner & Character Selector */}
      <div className="bg-[var(--bg)] border-2 border-[var(--gold)]/80 rounded-xl p-4 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-lg bg-[var(--gold)]/20 border border-[var(--gold)] text-[var(--gold-bright)]">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-[var(--gold-bright)] flex items-center gap-2">
                <span>Admin Armory & Full Character Control</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/50 text-purple-300 font-normal">
                  DM Authority
                </span>
              </h3>
              <p className="text-xs text-[var(--parchment-dim)]">
                Grant any catalog item, forge custom arms, adjust carried/vault wealth, and cleanse curses for chosen hero.
              </p>
            </div>
          </div>

          {/* Character Selector Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-mono uppercase text-[var(--parchment-dim)]">Active Character:</label>
            <select
              value={selectedCharId}
              onChange={(e) => setSelectedCharId(e.target.value)}
              className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--gold-bright)] font-display text-sm p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} &bull; Lvl {c.level} {c.className} ({c.player})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Hero Overview Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-[var(--bg-elev)] p-3 rounded-lg border border-[var(--line)]">
          <div>
            <span className="font-mono text-[10px] uppercase text-[var(--parchment-dim)] block">Carried Coin Purse:</span>
            <span className="font-mono font-bold text-amber-300 text-sm">
              ⚙️ {selectedChar.wallet?.goldGears ?? 0} GG &bull; 🐍 {selectedChar.wallet?.silverSerpents ?? 0} SS &bull; 🪙 {selectedChar.wallet?.bronzeCogs ?? 0} BC
            </span>
          </div>

          <div>
            <span className="font-mono text-[10px] uppercase text-[var(--parchment-dim)] block">Bank Vault Storage:</span>
            <span className="font-mono font-bold text-[var(--gold-bright)] text-sm">
              🏛️ {selectedChar.bankVault?.goldGears ?? 0} GG &bull; 💎 {selectedChar.bankVault?.hexCrystals ?? 0} Hex &bull; ⚔️ {selectedChar.bankVault?.noxianMarks ?? 0} Marks
            </span>
          </div>

          <div>
            <span className="font-mono text-[10px] uppercase text-[var(--parchment-dim)] block">Possessions & Loadout:</span>
            <span className="font-mono text-emerald-400 font-bold text-sm">
              🎒 {selectedChar.inventory?.length ?? 0} Items in Pack &bull; {selectedChar.equippedWeapons?.length ?? 0} Weapons Equipped
              {(selectedChar.paperDollSlots?.backpack || selectedChar.equippedBackpack) && (
                <> &bull; Back: {selectedChar.paperDollSlots?.backpack || selectedChar.equippedBackpack}</>
              )}
            </span>
          </div>
        </div>

        {/* Live Cloud-Synced Pack Contents Preview */}
        {(selectedChar.inventory || []).length > 0 && (
          <div className="p-2.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] flex justify-between items-center">
              <span>Live Synced Inventory on {selectedChar.name} ({selectedChar.inventory.length})</span>
              <span className="text-emerald-400">Visible to all players</span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {selectedChar.inventory.map((invItem, idx) => (
                <span
                  key={`${invItem}-${idx}`}
                  className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)]"
                >
                  <span>{invItem}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextInv = [...(selectedChar.inventory || [])];
                      nextInv.splice(idx, 1);
                      updateCharacter({ ...selectedChar, inventory: nextInv });
                      showToast(`Removed ${invItem} from ${selectedChar.name}'s pack`);
                    }}
                    className="text-[var(--ember-bright)] hover:text-red-400 ml-0.5"
                    title={`Remove ${invItem}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Curses & Status Afflictions Management Card */}
        <div className="p-3 bg-red-950/20 border border-red-500/40 rounded-lg space-y-2">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase font-bold text-red-300">
                Active Status Curses & Conditions ({(selectedChar.conditions || []).length})
              </span>
              {(selectedChar.conditions || []).length > 0 ? (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-600 text-white font-bold animate-pulse">
                  Afflicted
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 font-bold">
                  Cleanse Status: Healthy
                </span>
              )}
            </div>

            {(selectedChar.conditions || []).length > 0 && (
              <button
                type="button"
                onClick={handleCleanseConditions}
                className="btn small text-xs py-1 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>✨ Cleanse All Curses & Afflictions from {selectedChar.name}</span>
              </button>
            )}
          </div>

          {/* Condition Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {['Cursed', 'Poisoned', 'Frightened', 'Stunned', 'Blinded', 'Exhausted', 'Burning', 'Frozen'].map((cond) => {
              const isActive = (selectedChar.conditions || []).includes(cond);
              return (
                <button
                  key={cond}
                  type="button"
                  onClick={() => isActive ? handleRemoveCondition(cond) : handleAddCondition(cond)}
                  className={`px-2.5 py-1 text-xs rounded border transition-colors flex items-center gap-1 ${
                    isActive
                      ? 'bg-red-700 text-white border-red-500 font-bold shadow'
                      : 'bg-[var(--bg)] text-[var(--parchment-dim)] border-[var(--line)] hover:border-red-400'
                  }`}
                  title={isActive ? `Click to cleanse ${cond}` : `Click to inflict ${cond}`}
                >
                  <span>{cond}</span>
                  {isActive && <span className="text-[10px] text-amber-200">✕</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Wealth & Currency Granter / Confiscation Controls */}
        <div className="p-3 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg space-y-2">
          <span className="font-mono text-xs uppercase font-bold text-[var(--gold-bright)] flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>Admin Wealth Granter & Confiscation</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Target Account</label>
              <select
                value={wealthTarget}
                onChange={(e) => setWealthTarget(e.target.value as 'pouch' | 'vault')}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="pouch">👛 Carried Pouch</option>
                <option value="vault">🏛️ Piltover Bank Vault</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Currency</label>
              <select
                value={currencyKey}
                onChange={(e) => setCurrencyKey(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="goldGears">⚙️ Gold Gears (GG)</option>
                <option value="silverSerpents">🐍 Silver Serpents (SS)</option>
                <option value="bronzeCogs">🪙 Bronze Cogs (BC)</option>
                <option value="hexCrystals">💎 Hex Crystals</option>
                <option value="noxianMarks">⚔️ Noxian Marks</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Amount</label>
              <input
                type="number"
                min="1"
                value={wealthAmount}
                onChange={(e) => setWealthAmount(Number(e.target.value) || 0)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] text-center font-mono font-bold focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Official Reason</label>
              <input
                type="text"
                value={wealthReason}
                onChange={(e) => setWealthReason(e.target.value)}
                placeholder="e.g. Royal bounty reward"
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={(e) => handleAdjustWealth('add', e)}
              className="btn solid flex-1 text-xs py-1.5 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Grant +{wealthAmount} to {selectedChar.name}</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleAdjustWealth('deduct', e)}
              className="btn flex-1 text-xs py-1.5 flex items-center justify-center gap-1.5 text-amber-300 border-amber-500/50 hover:bg-amber-950/40"
            >
              <span>Deduct / Tax -{wealthAmount}</span>
            </button>
          </div>
        </div>

        {/* Custom Item Creator */}
        <form onSubmit={handleCreateCustomItem} className="p-3 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded-lg space-y-2">
          <span className="font-mono text-xs uppercase font-bold text-purple-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Create & Grant Custom Item to {selectedChar.name}</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Item Name</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Blade of the Ruined King"
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Item Category</label>
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="Weapon">⚔️ Weapon</option>
                <option value="Armor">🛡️ Armor</option>
                <option value="Clothing">👔 Clothing / Attire</option>
                <option value="Jewelry">💍 Jewelry / Relic</option>
                <option value="Backpack">🎒 Container / Backpack</option>
                <option value="Potion">🧪 Potion / Elixir</option>
                <option value="Adventuring Gear">⚙️ Adventuring Gear</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-[var(--parchment-dim)] mb-1">Magical Effect / Stats</label>
              <input
                type="text"
                value={customEffect}
                onChange={(e) => setCustomEffect(e.target.value)}
                placeholder="e.g. +2 Attack, deals 2d8 radiant fire"
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs p-1.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn solid w-full text-xs py-1.5 flex items-center justify-center gap-1.5 bg-purple-700 hover:bg-purple-600 text-white font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Forge & Grant Custom Item to {selectedChar.name}</span>
          </button>
        </form>
      </div>

      {/* Armory Catalog Filter & Search */}
      <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-[var(--gold-bright)]" />
            <h4 className="font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
              Runeterra Armory & Item Catalog ({catalogItems.length} Available)
            </h4>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search weapons, armor, clothing, jewelry, bags..."
              className="w-full bg-[var(--bg-elev-2)] border border-[var(--line)] pl-8 pr-7 py-1.5 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-2 text-[var(--parchment-dim)] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1 overflow-x-auto text-xs font-mono pb-1">
          {[
            { id: 'all', label: 'All Catalog' },
            { id: 'weapons', label: '⚔️ Weapons' },
            { id: 'armor', label: '🛡️ Armor & Shields' },
            { id: 'clothing', label: '👔 Clothing & Attire' },
            { id: 'jewelry', label: '💍 Jewelry' },
            { id: 'containers', label: '🎒 Bags & Backpacks' },
            { id: 'potions', label: '🧪 Potions' },
            { id: 'gear', label: '⚙️ Gear & Tools' },
            { id: 'materials', label: '⚒️ Materials' },
            { id: 'books', label: '📖 World Books' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCatalogTab(tab.id as any)}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${
                activeCatalogTab === tab.id
                  ? 'bg-[var(--gold)] text-black font-bold'
                  : 'bg-[var(--bg-elev-2)] text-[var(--parchment-dim)] hover:text-white border border-[var(--line)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Catalog Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[500px] overflow-y-auto pr-1">
          {catalogItems.length === 0 ? (
            <div className="col-span-2 text-center py-6 text-xs text-[var(--parchment-dim)] italic">
              No catalog items match your search. Try adjusting the search keywords.
            </div>
          ) : (
            catalogItems.map((item) => {
              const isOwned = (selectedChar.inventory || []).some(
                i => i.toLowerCase() === item.name.toLowerCase()
              );

              return (
                <div
                  key={item.id}
                  className="p-3 bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-lg space-y-1.5 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <div className="font-display font-bold text-sm text-[var(--parchment)] flex items-center gap-1.5 flex-wrap">
                        <span>{item.name}</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[var(--gold)]/20 text-[var(--gold-bright)] border border-[var(--line)]">
                          {item.category}
                        </span>
                        {isOwned && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/50">
                            Owned in Pack ✓
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono font-bold text-amber-400 shrink-0">
                        {item.cost ? `${item.cost} GG` : ''}
                      </span>
                    </div>

                    {item.effect && (
                      <div className="text-xs text-[var(--gold-bright)] font-mono mt-0.5 font-medium">
                        ✨ {item.effect}
                      </div>
                    )}

                    <p className="text-xs text-[var(--parchment-dim)] leading-relaxed italic line-clamp-2 mt-1">
                      {item.desc}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-[var(--line)]/40 mt-1">
                    <button
                      type="button"
                      onClick={(e) => handleGrantItem(item.name, e)}
                      className="btn small flex-1 text-xs py-1 flex items-center justify-center gap-1 hover:border-[var(--gold)]"
                    >
                      <Plus className="w-3 h-3 text-[var(--gold)]" />
                      <span>Grant to Pack</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleGrantAndEquipItem(item.name, item.rawType, e)}
                      className="btn small solid flex-1 text-xs py-1 flex items-center justify-center gap-1 bg-[var(--gold)]/30 border border-[var(--gold)] text-[var(--gold-bright)] font-bold"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Grant & Equip</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
