import React, { useMemo, useState } from 'react';
import { Character, GearItem, PotionItem, WeaponItem } from '../../types';
import { Coins, ShoppingBag, Swords, Shield, FlaskConical, Search, Tag } from 'lucide-react';

interface SoloShopViewProps {
  character: Character;
  weapons: WeaponItem[];
  potions: PotionItem[];
  items: GearItem[];
  onSaveCharacter: (char: Character) => Promise<void>;
  onToast: (msg: string) => void;
}

function getWeaponPrice(w: WeaponItem): number {
  const dice = (w.damageDice || '1d6').toLowerCase();
  if (dice.includes('2d8') || dice.includes('2d10')) return 140;
  if (dice.includes('2d6') || dice.includes('1d12')) return 85;
  if (dice.includes('1d10')) return 55;
  if (dice.includes('1d8')) return 35;
  return 20;
}

function getPotionPrice(p: PotionItem): number {
  const r = (p.rarity || 'Common').toLowerCase();
  if (r.includes('legend')) return 180;
  if (r.includes('very')) return 110;
  if (r.includes('rare')) return 60;
  if (r.includes('uncommon')) return 30;
  return 15;
}

function getGearPrice(g: GearItem): number {
  if (g.costGold && g.costGold > 0) return g.costGold;
  if (g.armorType === 'Heavy') return 110;
  if (g.armorType === 'Medium') return 65;
  if (g.armorType === 'Light' || g.armorType === 'Shield') return 35;
  const r = (g.rarity || 'Common').toLowerCase();
  if (r.includes('legend')) return 200;
  if (r.includes('very')) return 120;
  if (r.includes('rare')) return 70;
  if (r.includes('uncommon')) return 35;
  return 18;
}

export const SoloShopView: React.FC<SoloShopViewProps> = ({
  character,
  weapons,
  potions,
  items,
  onSaveCharacter,
  onToast,
}) => {
  const [tab, setTab] = useState<'weapons' | 'armor' | 'potions' | 'sell'>('weapons');
  const [query, setQuery] = useState('');

  const gold = character.wallet?.goldGears || 0;

  const armorAndGear = useMemo(
    () =>
      (items || []).filter(
        (it) =>
          !it.isBook &&
          (it.category === 'Armor' ||
            it.category === 'Shield' ||
            it.category === 'Wondrous' ||
            it.category === 'Gear' ||
            it.category === 'Jewelry')
      ),
    [items]
  );

  const filteredWeapons = useMemo(
    () =>
      (weapons || [])
        .filter((w) => !query.trim() || w.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 36),
    [weapons, query]
  );

  const filteredGear = useMemo(
    () =>
      armorAndGear
        .filter((g) => !query.trim() || g.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 36),
    [armorAndGear, query]
  );

  const filteredPotions = useMemo(
    () =>
      (potions || [])
        .filter((p) => !query.trim() || p.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 30),
    [potions, query]
  );

  const handleBuyWeapon = async (w: WeaponItem) => {
    const price = getWeaponPrice(w);
    if (gold < price) {
      onToast(`Need ${price} Gold Gears to buy ${w.name}.`);
      return;
    }
    const nextWeapons = [
      ...(character.equippedWeapons || []),
      {
        name: w.name,
        category: w.category,
        damageDice: w.damageDice,
        damageType: w.damageType,
        keyAbility: w.keyAbility,
        finesse: w.finesse,
        properties: w.properties,
        proficient: true,
      },
    ];
    const nextWallet = { ...character.wallet, goldGears: gold - price };
    const nextLedger = [
      {
        id: `solo-buy-w-${Date.now()}`,
        currency: 'goldGears',
        amount: price,
        direction: 'spend' as const,
        note: `[Solo Shop] Bought weapon: ${w.name}`,
        date: new Date().toISOString().slice(0, 10),
      },
      ...(character.ledger || []),
    ].slice(0, 80);

    await onSaveCharacter({
      ...character,
      equippedWeapons: nextWeapons,
      wallet: nextWallet,
      ledger: nextLedger,
      updatedAt: new Date().toISOString(),
    });
    onToast(`Purchased & equipped ${w.name} (-${price} GG)! Saved to Character Sheet.`);
  };

  const handleBuyGear = async (g: GearItem) => {
    const price = getGearPrice(g);
    if (gold < price) {
      onToast(`Need ${price} Gold Gears to buy ${g.name}.`);
      return;
    }
    const nextInventory = [...(character.inventory || []), g.name];
    const nextArmor = [...(character.equippedArmor || [])];
    if (g.armorType && g.baseAc) {
      nextArmor.push({
        name: g.name,
        armorType: g.armorType,
        baseAc: g.baseAc,
        dexCap: g.dexCap,
        minStr: g.minStr,
        stealthDisadvantage: g.stealthDisadvantage,
        speedPenalty: g.speedPenalty,
        description: g.desc,
      });
    }
    const nextWallet = { ...character.wallet, goldGears: gold - price };
    const nextLedger = [
      {
        id: `solo-buy-g-${Date.now()}`,
        currency: 'goldGears',
        amount: price,
        direction: 'spend' as const,
        note: `[Solo Shop] Bought ${g.name}`,
        date: new Date().toISOString().slice(0, 10),
      },
      ...(character.ledger || []),
    ].slice(0, 80);

    await onSaveCharacter({
      ...character,
      inventory: nextInventory,
      equippedArmor: nextArmor,
      wallet: nextWallet,
      ledger: nextLedger,
      updatedAt: new Date().toISOString(),
    });
    onToast(`Purchased ${g.name} (-${price} GG)! Saved to Character Sheet.`);
  };

  const handleBuyPotion = async (p: PotionItem) => {
    const price = getPotionPrice(p);
    if (gold < price) {
      onToast(`Need ${price} Gold Gears to buy ${p.name}.`);
      return;
    }
    const nextInventory = [...(character.inventory || []), p.name];
    const nextWallet = { ...character.wallet, goldGears: gold - price };
    const nextLedger = [
      {
        id: `solo-buy-p-${Date.now()}`,
        currency: 'goldGears',
        amount: price,
        direction: 'spend' as const,
        note: `[Solo Shop] Bought potion: ${p.name}`,
        date: new Date().toISOString().slice(0, 10),
      },
      ...(character.ledger || []),
    ].slice(0, 80);

    await onSaveCharacter({
      ...character,
      inventory: nextInventory,
      wallet: nextWallet,
      ledger: nextLedger,
      updatedAt: new Date().toISOString(),
    });
    onToast(`Bought ${p.name} (-${price} GG) and stowed in pack.`);
  };

  const handleSellInventoryItem = async (index: number, itemName: string) => {
    const sellValue = 12;
    const nextInventory = (character.inventory || []).filter((_, i) => i !== index);
    const nextWallet = { ...character.wallet, goldGears: gold + sellValue };
    const nextLedger = [
      {
        id: `solo-sell-${Date.now()}`,
        currency: 'goldGears',
        amount: sellValue,
        direction: 'earn' as const,
        note: `[Solo Shop] Sold ${itemName}`,
        date: new Date().toISOString().slice(0, 10),
      },
      ...(character.ledger || []),
    ].slice(0, 80);

    await onSaveCharacter({
      ...character,
      inventory: nextInventory,
      wallet: nextWallet,
      ledger: nextLedger,
      updatedAt: new Date().toISOString(),
    });
    onToast(`Sold ${itemName} for +${sellValue} GG.`);
  };

  return (
    <div className="space-y-4">
      {/* Shop Top Header */}
      <div className="bg-[#07111e]/95 border border-[#c89b3c]/55 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#f0e6d2] flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#c89b3c]" />
            Runeterra Outfitter &amp; Solo Quartermaster
          </h2>
          <p className="text-xs text-[#a0b0c8] mt-0.5">
            Purchases deduct from your real wallet and save permanently onto {character.name}&rsquo;s main Character Sheet.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-lg bg-[#040b14] border border-amber-500/50 flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#facc15]" />
            <span className="font-mono text-sm font-bold text-[#facc15] tabular-nums">{gold} GG</span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[#040b14] border border-cyan-500/40 font-mono text-xs text-[#0ac8b9] tabular-nums">
            {character.wallet?.hexCrystals || 0} Hex
          </div>
        </div>
      </div>

      {/* Category Switcher + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'weapons' as const, label: 'Weapons', icon: Swords },
            { id: 'armor' as const, label: 'Armor & Relics', icon: Shield },
            { id: 'potions' as const, label: 'Potions & Elixirs', icon: FlaskConical },
            { id: 'sell' as const, label: `Sell Pack (${(character.inventory || []).length})`, icon: Tag },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setTab(c.id)}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  tab === c.id
                    ? 'bg-[#102642] border-[#0ac8b9] text-white'
                    : 'bg-[#07111e] border-[#1e3550] text-[#a0b0c8] hover:text-white hover:border-[#c89b3c]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#c89b3c]" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {tab !== 'sell' && (
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-[#7e91ab] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter armory stock..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#040b14] border border-[#1e3550] focus:border-[#0ac8b9] text-xs text-[#f0e6d2] placeholder-[#7e91ab] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Shop Catalog Grid */}
      {tab === 'weapons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[56vh] overflow-y-auto pr-1">
          {filteredWeapons.map((w) => {
            const price = getWeaponPrice(w);
            return (
              <div
                key={w.id}
                className="bg-[#07111e]/95 border border-[#1e3550] hover:border-[#c89b3c]/60 rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-[#f0e6d2]">{w.name}</h4>
                    <span className="text-xs font-mono font-bold text-amber-300 shrink-0 tabular-nums">
                      {w.damageDice}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#0ac8b9] mt-0.5">
                    {w.category} · {w.damageType}
                  </div>
                  <p className="text-xs text-[#a0b0c8] mt-1.5 line-clamp-2">{w.desc}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1e3550]/80">
                  <span className="font-mono text-xs font-bold text-[#facc15] tabular-nums">{price} GG</span>
                  <button
                    type="button"
                    disabled={gold < price}
                    onClick={() => handleBuyWeapon(w)}
                    className="px-3 py-1.5 rounded bg-[#102845] hover:bg-[#173b63] disabled:opacity-40 border border-[#0ac8b9]/70 text-xs font-semibold text-white cursor-pointer"
                  >
                    Buy &amp; Equip
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'armor' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[56vh] overflow-y-auto pr-1">
          {filteredGear.map((g) => {
            const price = getGearPrice(g);
            return (
              <div
                key={g.id}
                className="bg-[#07111e]/95 border border-[#1e3550] hover:border-[#c89b3c]/60 rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-[#f0e6d2]">{g.name}</h4>
                    {g.baseAc ? (
                      <span className="text-xs font-mono font-bold text-[#0ac8b9] shrink-0 tabular-nums">
                        AC {g.baseAc}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-[#c89b3c] shrink-0">{g.category}</span>
                    )}
                  </div>
                  <p className="text-xs text-[#a0b0c8] mt-1.5 line-clamp-2">{g.desc || g.effect}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1e3550]/80">
                  <span className="font-mono text-xs font-bold text-[#facc15] tabular-nums">{price} GG</span>
                  <button
                    type="button"
                    disabled={gold < price}
                    onClick={() => handleBuyGear(g)}
                    className="px-3 py-1.5 rounded bg-[#102845] hover:bg-[#173b63] disabled:opacity-40 border border-[#0ac8b9]/70 text-xs font-semibold text-white cursor-pointer"
                  >
                    Purchase
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'potions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[56vh] overflow-y-auto pr-1">
          {filteredPotions.map((p) => {
            const price = getPotionPrice(p);
            return (
              <div
                key={p.id}
                className="bg-[#07111e]/95 border border-[#1e3550] hover:border-emerald-400/60 rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-[#f0e6d2]">{p.name}</h4>
                    <span className="text-[10px] font-mono text-emerald-300 shrink-0">{p.rarity}</span>
                  </div>
                  <div className="text-[11px] text-cyan-300 mt-0.5">{p.effect}</div>
                  <p className="text-xs text-[#a0b0c8] mt-1 line-clamp-2">{p.desc}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1e3550]/80">
                  <span className="font-mono text-xs font-bold text-[#facc15] tabular-nums">{price} GG</span>
                  <button
                    type="button"
                    disabled={gold < price}
                    onClick={() => handleBuyPotion(p)}
                    className="px-3 py-1.5 rounded bg-emerald-950 hover:bg-emerald-900 disabled:opacity-40 border border-emerald-400/70 text-xs font-semibold text-emerald-100 cursor-pointer"
                  >
                    Buy Elixir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'sell' && (
        <div className="bg-[#07111e]/95 border border-[#1e3550] rounded-xl p-4">
          {(character.inventory || []).length === 0 ? (
            <p className="text-xs text-[#7e91ab] py-6 text-center">
              Your pack has no tradeable items right now. Defeat Arena foes or complete Story Chapters to gather loot!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[52vh] overflow-y-auto">
              {(character.inventory || []).map((itemName, idx) => (
                <div
                  key={`${itemName}-${idx}`}
                  className="p-3 rounded-lg bg-[#040b14] border border-[#1e3550] flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-[#f0e6d2] truncate" title={itemName}>
                    {itemName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSellInventoryItem(idx, itemName)}
                    className="px-2.5 py-1 rounded bg-[#2a1f0a] hover:bg-[#3d2d0f] border border-[#c89b3c] text-[11px] font-mono font-bold text-[#facc15] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Sell +12 GG
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
