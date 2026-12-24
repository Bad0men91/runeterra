import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Gift, Dices, Sparkles, Shield, PackageCheck, Coins, BookOpen, Sword, FlaskConical, AlertCircle, RefreshCw, CheckCircle, Lock, Key, ArrowRight } from 'lucide-react';
import { EquippedWeapon, Wallet, WorldBook } from '../types';
import { AnimatedBookReaderModal } from './AnimatedBookReaderModal';

interface LootItem {
  id: string;
  name: string;
  type: 'weapon' | 'currency' | 'potion' | 'book' | 'item';
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Epic' | 'Legendary' | 'Mythic';
  amount?: number;
  currencyKey?: keyof Wallet;
  weaponData?: EquippedWeapon;
  potionEffect?: string;
  bookContent?: string;
  description: string;
  transferred?: boolean;
}

interface ContainerConfig {
  id: string;
  name: string;
  icon: string;
  dc: number;
  bonusRarityMinRoll: number;
  color: string;
  bgGradient: string;
  borderColor: string;
  description: string;
}

const CONTAINERS: ContainerConfig[] = [
  {
    id: 'crate',
    name: 'Bilgewater Dockside Crate',
    icon: '📦',
    dc: 5,
    bonusRarityMinRoll: 18,
    color: 'text-amber-300',
    bgGradient: 'from-[#2a1d0f] to-[#1a1208]',
    borderColor: 'border-amber-700/60',
    description: 'A salt-stained timber crate strapped with iron bands. Contains starter supplies, potions, and Silver Serpents.',
  },
  {
    id: 'lockbox',
    name: 'Piltover Hextech Lockbox',
    icon: '🧰',
    dc: 10,
    bonusRarityMinRoll: 16,
    color: 'text-cyan-300',
    bgGradient: 'from-[#0d222e] to-[#08131c]',
    borderColor: 'border-cyan-500/60',
    description: 'A brass-and-cobalt clockwork strongbox humming with Hextech tumblers. Guards Enforcer gear and Gold Gears.',
  },
  {
    id: 'gilded',
    name: 'Masterwork Hextech Chest',
    icon: '🪙',
    dc: 14,
    bonusRarityMinRoll: 14,
    color: 'text-yellow-300',
    bgGradient: 'from-[#33280c] to-[#1c1606]',
    borderColor: 'border-yellow-500/70',
    description: 'An ornate gilded Hextech coffer forged by Piltover master artificers. High chance for rare League artifacts.',
  },
  {
    id: 'vault',
    name: 'Shuriman Sun-Disc Vault Coffer',
    icon: '🏛️',
    dc: 17,
    bonusRarityMinRoll: 12,
    color: 'text-[var(--gold-bright)]',
    bgGradient: 'from-[#38260b] via-[#241705] to-[#38260b]',
    borderColor: 'border-[var(--gold)]',
    description: 'An ancient golden sandstone coffer sealed beneath the buried capital of Shurima with Ascended sigils.',
  },
  {
    id: 'relic',
    name: 'World Rune Reliquary',
    icon: '🔮',
    dc: 20,
    bonusRarityMinRoll: 10,
    color: 'text-purple-300',
    bgGradient: 'from-[#281138] to-[#14081c]',
    borderColor: 'border-purple-500/80',
    description: 'A pulsing obsidian vault inscribed with Runeterra’s primordial runes. Protected by Ryze’s arcane wards.',
  },
  {
    id: 'mimic',
    name: 'Suspicious Void Rift Chest (Trap?)',
    icon: '👾',
    dc: 12,
    bonusRarityMinRoll: 15,
    color: 'text-rose-400',
    bgGradient: 'from-[#360d16] to-[#1c060b]',
    borderColor: 'border-rose-600/80',
    description: 'A violet chest pulsing with chittering Void energy. Rolling a 1–3 triggers a Voidling ambush!',
  },
];

// Sample loot pools categorized by rarity
const LOOT_POOLS = {
  Common: [
    { type: 'currency', name: 'Bilgewater Silver Serpents', amount: 15, currencyKey: 'silverSerpents', rarity: 'Common', description: '15 gleaming Silver Serpents minted at Slaughter Docks.' },
    { type: 'potion', name: 'Health Potion', potionEffect: 'Restores 1d4 + 2 HP', rarity: 'Common', description: 'Classic ruby-red crimson health tonic carried by every champion.' },
    { type: 'item', name: 'Control Ward', rarity: 'Common', description: 'Reveals invisible foes and traps within 30 ft when placed.' },
    { type: 'weapon', name: 'Doran’s Blade', weaponData: { name: 'Doran’s Blade', category: 'Melee', damageDice: '1d6+1', damageType: 'Slashing', keyAbility: 'str', properties: 'Light, +1 HP on melee hit (1/turn)' }, rarity: 'Common', description: 'Masterwork starter blade favored by rising Runeterra champions.' },
  ],
  Uncommon: [
    { type: 'currency', name: 'Piltover Gold Gears', amount: 35, currencyKey: 'goldGears', rarity: 'Uncommon', description: '35 crisp Gold Gears stamped with the Sun Gates emblem.' },
    { type: 'potion', name: 'Refillable Potion', potionEffect: 'Restores 2d4 + 2 HP (2 charges, refills on Long Rest)', rarity: 'Uncommon', description: 'Emerald alchemy flask brewed in Piltover apothecaries.' },
    { type: 'item', name: 'Boots of Swiftness', rarity: 'Uncommon', description: 'Winged leather boots granting +10 ft movement speed and resistance to slow effects.' },
    { type: 'weapon', name: 'Serrated Dirk', weaponData: { name: 'Serrated Dirk', category: 'Melee', damageDice: '1d6+2', damageType: 'Piercing', keyAbility: 'dex', finesse: true, properties: 'Finesse, Light, Lethality (+2 armor pierce)' }, rarity: 'Uncommon', description: 'A jagged Noxian assassin dagger built to shear through armor.' },
    { type: 'book', name: 'Tactical Codex of the Trifarix', bookContent: 'Contains Noxian war-band formations authored by Swain and Darius.', rarity: 'Uncommon', description: 'A crimson leather treatise from the Immortal Bastion.' },
  ],
  Rare: [
    { type: 'currency', name: 'Noxian Imperial Marks', amount: 25, currencyKey: 'noxianMarks', rarity: 'Rare', description: '25 iron-and-gold Noxian Marks worth 5 Gold Gears each.' },
    { type: 'currency', name: 'Refined Hex Crystals', amount: 2, currencyKey: 'hexCrystals', rarity: 'Rare', description: '2 radiant sapphire Hextech crystals humming with arcane power.' },
    { type: 'potion', name: 'Corrupting Potion', potionEffect: 'Restores 4d4 + 4 HP & adds +1d4 necrotic burn on attacks for 1 min', rarity: 'Rare', description: 'Swirling purple alchemy draught prized by skirmishers.' },
    { type: 'weapon', name: 'Hextech Rocketbelt', weaponData: { name: 'Hextech Rocketbelt', category: 'Ranged', damageDice: '2d6', damageType: 'Fire / Force', keyAbility: 'int', properties: 'Dash 15 ft + fire 5 arcane bolts (1/short rest)' }, rarity: 'Rare', description: 'A Piltover artificer harness capable of explosive rocket bursts.' },
    { type: 'item', name: 'Zhonya’s Hourglass', rarity: 'Rare', description: 'Once per short rest, enter golden stasis (immune to all damage/effects) until your next turn.' },
  ],
  'Very Rare': [
    { type: 'currency', name: 'Chest of Piltover Gold Gears', amount: 180, currencyKey: 'goldGears', rarity: 'Very Rare', description: 'A heavy brass coffer containing 180 Gold Gears.' },
    { type: 'potion', name: 'Elixir of Wrath', potionEffect: '+2 to Attack & Damage rolls and lifesteal for 1 hour', rarity: 'Very Rare', description: 'Crimson Noxian battle draught boiling with fury.' },
    { type: 'weapon', name: 'Black Cleaver', weaponData: { name: 'Black Cleaver', category: 'Melee', damageDice: '2d6 + 1d6 Slashing', damageType: 'Slashing', keyAbility: 'str', properties: 'Heavy, Two-Handed, Carve (-1 enemy AC per hit, stacks 3x)' }, rarity: 'Very Rare', description: 'An iconic obsidian-edged Noxian war axe that shatters plate armor.' },
    { type: 'book', name: 'Morellonomicon Grimoire', bookContent: 'Unlocks forbidden Shadow & Arcane spells that inflict Grievous Wounds.', rarity: 'Very Rare', description: 'A glowing emerald-and-ebony grimoire crackling with cursed energy.' },
  ],
  Legendary: [
    { type: 'currency', name: 'Piltover Council Bounty Vault', amount: 350, currencyKey: 'goldGears', rarity: 'Legendary', description: 'A massive chest of 350 Gold Gears issued by the Piltover Council!' },
    { type: 'currency', name: 'Cache of Prime Hex Crystals', amount: 8, currencyKey: 'hexCrystals', rarity: 'Legendary', description: '8 pure Hextech crystals prized across Piltover and Zaun.' },
    { type: 'potion', name: 'Elixir of Sorcery', potionEffect: 'Restores 10d4 + 20 HP & +3 Spell Attack/DC for 1 hour', rarity: 'Legendary', description: 'Luminous azure arcane essence bottled at Mount Targon.' },
    { type: 'weapon', name: 'Infinity Edge', weaponData: { name: 'Infinity Edge', category: 'Melee', damageDice: '2d8 + 2', damageType: 'Slashing / Force', keyAbility: 'str', properties: 'Heavy, Critical Hits on 19-20 deal triple dice damage' }, rarity: 'Legendary', description: 'Runeterra’s most famed golden greatsword, forged to strike with fatal precision.' },
    { type: 'item', name: 'Warmog’s Armor', rarity: 'Legendary', description: 'Grants +30 Max HP and regenerates 10 HP per round when out of combat.' },
  ],
  Mythic: [
    { type: 'currency', name: 'Shuriman Ascended Hoard', amount: 600, currencyKey: 'goldGears', rarity: 'Mythic', description: 'An astonishing 600 Gold Gears from the buried Sun-Disc treasury!' },
    { type: 'weapon', name: 'Trinity Force Relic Blade', weaponData: { name: 'Trinity Force', category: 'Melee', damageDice: '2d8 + 2d6 Radiant', damageType: 'Slashing / Radiant', keyAbility: 'str', properties: 'Versatile, Spellblade (+2d6 bonus force damage after casting a spell or skill)' }, rarity: 'Mythic', description: 'A triad of legendary Runeterra armaments fused into one supreme relic.' },
    { type: 'item', name: 'Guardian Angel Aegis', rarity: 'Mythic', description: 'Grants +2 AC; once per long rest upon dropping to 0 HP, revive in golden stasis with half Max HP.' },
  ],
};

export const LootChestTab: React.FC = () => {
  const { characters, saveCharacter, books, showToast, triggerBurst } = useCampaign();
  const [readingLootBook, setReadingLootBook] = useState<WorldBook | null>(null);

  const [selectedContainer, setSelectedContainer] = useState<ContainerConfig>(CONTAINERS[0]);
  const [selectedCharId, setSelectedCharId] = useState<string>(characters[0]?.id || '');
  
  // Rolling & Loot State
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [manualRoll, setManualRoll] = useState<string>('');
  const [lastRollResult, setLastRollResult] = useState<{ d20: number; isNat1: boolean; isNat20: boolean } | null>(null);
  const [generatedLoot, setGeneratedLoot] = useState<LootItem[]>([]);
  const [openedChestAnimation, setOpenedChestAnimation] = useState<boolean>(false);
  const [mimicAttack, setMimicAttack] = useState<string | null>(null);

  const activeChar = characters.find(c => c.id === selectedCharId) || characters[0];

  const handleRollDice = (customRollVal?: number) => {
    setIsRolling(true);
    setOpenedChestAnimation(false);
    setMimicAttack(null);

    setTimeout(() => {
      const d20 = customRollVal !== undefined ? customRollVal : Math.floor(Math.random() * 20) + 1;
      const isNat1 = d20 === 1;
      const isNat20 = d20 === 20;

      setLastRollResult({ d20, isNat1, isNat20 });
      setIsRolling(false);
      setOpenedChestAnimation(true);

      // Handle Mimic Trap
      if (selectedContainer.id === 'mimic' && d20 <= 3) {
        setMimicAttack('👾 TRAP TRIGGERED! The chest snaps its razor teeth! Taking 2d6 piercing damage!');
        setGeneratedLoot([]);
        triggerBurst(window.innerWidth / 2, 300, { count: 25, colors: ['#e11d48', '#881337', '#000000'] });
        showToast('👾 Mimic Attack! 0 Loot Found.');
        return;
      }

      // Generate Loot based on roll & container
      if (isNat1) {
        setGeneratedLoot([]);
        showToast('💀 Critical Failure (Nat 1)! The chest is empty except for cobwebs.');
        triggerBurst(window.innerWidth / 2, 300, { count: 8, colors: ['#64748b', '#334155'] });
      } else {
        const lootList: LootItem[] = [];

        // Determine number of items (1 to 4 items depending on container & roll)
        let itemQuantity = 1;
        if (d20 >= 10) itemQuantity = 2;
        if (d20 >= 16) itemQuantity = 3;
        if (isNat20) itemQuantity = 4;

        for (let i = 0; i < itemQuantity; i++) {
          // Determine Rarity
          let rarityKey: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary' | 'Mythic' = 'Common';

          if (isNat20) {
            rarityKey = i === 0 ? 'Mythic' : 'Legendary';
          } else if (d20 >= 18) {
            rarityKey = i === 0 ? 'Legendary' : 'Very Rare';
          } else if (d20 >= 14) {
            rarityKey = i === 0 ? 'Very Rare' : 'Rare';
          } else if (d20 >= 8) {
            rarityKey = i === 0 ? 'Rare' : 'Uncommon';
          } else if (d20 >= 4) {
            rarityKey = 'Uncommon';
          } else {
            rarityKey = 'Common';
          }

          const pool = LOOT_POOLS[rarityKey] || LOOT_POOLS.Common;
          const randomPicked = pool[Math.floor(Math.random() * pool.length)];

          lootList.push({
            id: `loot-${Date.now()}-${i}`,
            name: randomPicked.name,
            type: randomPicked.type as any,
            rarity: rarityKey as any,
            amount: randomPicked.amount,
            currencyKey: randomPicked.currencyKey as any,
            weaponData: (randomPicked as any).weaponData,
            potionEffect: (randomPicked as any).potionEffect,
            bookContent: (randomPicked as any).bookContent,
            description: randomPicked.description,
            transferred: false,
          });
        }

        setGeneratedLoot(lootList);
        triggerBurst(window.innerWidth / 2, 300, { count: isNat20 ? 35 : 18, spread: 80 });
        if (isNat20) {
          showToast('🎉 NAT 20 CRITICAL SUCCESS! Legendary & Mythic Loot Found!');
        } else {
          showToast(`🎁 Chest Opened! Found ${lootList.length} items!`);
        }
      }
    }, 600);
  };

  const handleManualRollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(manualRoll, 10);
    if (!isNaN(val) && val >= 1 && val <= 20) {
      handleRollDice(val);
      setManualRoll('');
    } else {
      showToast('Please enter a valid d20 roll between 1 and 20.');
    }
  };

  const applyLootToCharacter = (baseChar: import('../types').Character, item: LootItem) => {
    const nextChar = { ...baseChar };
    if (item.type === 'currency' && item.currencyKey && item.amount) {
      const curWallet = nextChar.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
      const key = item.currencyKey;
      const currentVal = curWallet[key] || 0;
      nextChar.wallet = {
        ...curWallet,
        [key]: currentVal + item.amount,
      };
      nextChar.ledger = [
        ...(nextChar.ledger || []),
        {
          id: `ledg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          currency: String(key),
          amount: item.amount,
          direction: 'earn',
          note: `Found in ${selectedContainer.name}`,
          date: new Date().toLocaleDateString(),
        }
      ];
    } else if (item.type === 'weapon' && item.weaponData) {
      nextChar.equippedWeapons = [...(nextChar.equippedWeapons || []), item.weaponData];
    } else {
      const itemText = item.potionEffect
        ? `${item.name} (${item.potionEffect})`
        : `${item.name} [${item.rarity}]`;
      nextChar.inventory = [...(nextChar.inventory || []), itemText];
    }
    return nextChar;
  };

  // Transfer single loot item to selected character
  const handleTransferItem = async (item: LootItem, e?: React.MouseEvent) => {
    if (!activeChar) {
      showToast('Please select a character to transfer loot to!');
      return;
    }

    if (item.transferred) return;

    const updatedChar = applyLootToCharacter(activeChar, item);
    await saveCharacter(updatedChar);

    // Mark item as transferred in state
    setGeneratedLoot(prev => prev.map(i => i.id === item.id ? { ...i, transferred: true } : i));

    if (e) triggerBurst(e.clientX, e.clientY, { count: 8 });
    showToast(`✨ Transferred ${item.name} to ${activeChar.name}!`);
  };

  // Transfer ALL generated items to selected character atomically
  const handleTransferAll = async (e: React.MouseEvent) => {
    if (!activeChar) return;
    const untransferred = generatedLoot.filter(i => !i.transferred);
    if (untransferred.length === 0) {
      showToast('All loot items have already been transferred!');
      return;
    }

    let updatedChar = { ...activeChar };
    for (const item of untransferred) {
      updatedChar = applyLootToCharacter(updatedChar, item);
    }

    await saveCharacter(updatedChar);
    const transferredIds = new Set(untransferred.map(i => i.id));
    setGeneratedLoot(prev => prev.map(i => transferredIds.has(i.id) ? { ...i, transferred: true } : i));
    triggerBurst(e.clientX, e.clientY, { count: 25, spread: 70 });
    showToast(`🎒 All ${untransferred.length} items transferred to ${activeChar.name}!`);
  };

  const getRarityBadge = (rarity: LootItem['rarity']) => {
    switch (rarity) {
      case 'Mythic':
        return 'bg-pink-950/90 border-pink-500 text-pink-300 font-bold animate-pulse';
      case 'Legendary':
        return 'bg-white/95 border-slate-200 text-slate-900 font-bold shadow-[0_0_12px_rgba(255,255,255,0.4)]';
      case 'Very Rare':
      case 'Epic':
        return 'bg-purple-950/90 border-purple-400 text-purple-200';
      case 'Rare':
        return 'bg-blue-950/90 border-blue-400 text-blue-200';
      case 'Uncommon':
        return 'bg-emerald-950/90 border-emerald-400 text-emerald-200';
      default:
        return 'bg-slate-900/90 border-slate-600 text-slate-300';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16" id="section-loot-generator">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-[var(--bg-elev-2)] via-[#2c200e] to-[var(--bg-elev-2)] border-2 border-[var(--gold)] rounded-xl p-4 sm:p-6 shadow-2xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/1793392986334_37d87444.jpg"
                alt="Party Vault"
                className="w-12 h-12 rounded-full object-cover border-2 border-[var(--gold)] shadow-md shrink-0"
              />
              <div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--gold-bright)] tracking-wide">
                  Party Vault & Loot Generator
                </h2>
                <p className="text-xs sm:text-sm text-[var(--parchment-dim)] mt-0.5">
                  Roll d20 to open crates, gilded vaults, or ancient relics &bull; Instant transfer to character equipment & purses!
                </p>
              </div>
            </div>
          </div>

          {/* Active Character Selector */}
          <div className="flex items-center gap-2 bg-[var(--bg)] border border-[var(--line-gold)] px-3 py-1.5 rounded-lg text-xs">
            <span className="text-[var(--parchment-dim)] shrink-0">Opening Hero:</span>
            {characters.length > 0 ? (
              <select
                value={selectedCharId}
                onChange={(e) => setSelectedCharId(e.target.value)}
                className="bg-[var(--bg-elev)] border border-[var(--gold)] text-[var(--gold-bright)] font-bold text-xs px-2.5 py-1 rounded focus:outline-none"
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.className} Lvl {c.level})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-rose-400 font-bold">No Characters Created</span>
            )}
          </div>
        </div>
      </div>

      {/* Container Selection Grid */}
      <div className="space-y-2">
        <h3 className="font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-[var(--gold)]" />
          1. Choose Chest / Container Type
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {CONTAINERS.map((c) => {
            const isSelected = selectedContainer.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedContainer(c);
                  setGeneratedLoot([]);
                  setLastRollResult(null);
                  setMimicAttack(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between space-y-2 ${
                  isSelected
                    ? `bg-gradient-to-b ${c.bgGradient} ${c.borderColor} ring-2 ring-[var(--gold)] shadow-xl transform scale-[1.02]`
                    : 'bg-[var(--bg-elev)] border-[var(--line)] hover:border-[var(--gold)]/60 text-[var(--parchment-dim)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-2xl">{c.icon}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border bg-[var(--bg)] ${c.color}`}>
                    DC {c.dc}
                  </span>
                </div>

                <div>
                  <h4 className={`font-display font-bold text-xs ${isSelected ? c.color : 'text-[var(--parchment)]'}`}>
                    {c.name}
                  </h4>
                  <p className="text-[10px] text-[var(--parchment-dim)] line-clamp-2 mt-1">
                    {c.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Roll Stage */}
      <div className={`bg-gradient-to-br ${selectedContainer.bgGradient} border-2 ${selectedContainer.borderColor} rounded-2xl p-6 sm:p-8 shadow-2xl text-center space-y-6 relative overflow-hidden`}>
        {/* Container Title Header */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[var(--bg)]/80 border border-[var(--gold)]/60 text-xs font-mono text-[var(--gold-bright)]">
            <span>Container Selected:</span>
            <strong>{selectedContainer.name}</strong>
            <span className="text-white">[{selectedContainer.icon}]</span>
          </div>
          <p className="text-xs text-[var(--parchment-dim)] max-w-lg mx-auto pt-1">
            {selectedContainer.description}
          </p>
        </div>

        {/* Big Interactive Chest / Die Stage */}
        <div className="flex flex-col items-center justify-center space-y-4 py-4">
          <div className={`text-7xl sm:text-8xl transition-transform duration-500 ${isRolling ? 'animate-bounce scale-110' : openedChestAnimation ? 'scale-105' : 'hover:scale-105'}`}>
            {isRolling ? '🎲' : openedChestAnimation ? '🎁' : selectedContainer.icon}
          </div>

          {/* Roll Outcome Badge if available */}
          {lastRollResult && !isRolling && (
            <div className="animate-fade-in space-y-1">
              <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl text-lg font-mono font-bold border shadow-xl ${
                lastRollResult.isNat20
                  ? 'bg-slate-100 border-white text-slate-950 font-bold animate-pulse shadow-[0_0_20px_rgba(255,255,255,0.6)]'
                  : lastRollResult.isNat1
                  ? 'bg-rose-950 border-rose-500 text-rose-300'
                  : lastRollResult.d20 >= selectedContainer.dc
                  ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                  : 'bg-slate-900 border-slate-600 text-slate-300'
              }`}>
                <span>d20 Roll Result:</span>
                <span className="text-2xl">{lastRollResult.d20}</span>
                {lastRollResult.isNat20 && <span>🎉 NAT 20!</span>}
                {lastRollResult.isNat1 && <span>💀 NAT 1!</span>}
              </div>
            </div>
          )}

          {/* Mimic Attack Warning */}
          {mimicAttack && (
            <div className="p-3 bg-rose-950/90 border border-rose-500 rounded-lg text-xs text-rose-200 font-bold animate-pulse max-w-md mx-auto">
              {mimicAttack}
            </div>
          )}
        </div>

        {/* Action Controls: Roll Button & Manual Roll Input */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => handleRollDice()}
            disabled={isRolling}
            className="px-6 py-3 bg-[var(--gold)] hover:bg-[var(--gold-bright)] text-[var(--ink)] font-display font-bold text-sm uppercase tracking-wider rounded-xl shadow-xl hover:scale-105 transition-all flex items-center gap-2.5 disabled:opacity-50 min-h-[48px]"
          >
            <Dices className={`w-5 h-5 ${isRolling ? 'animate-spin' : ''}`} />
            <span>{isRolling ? 'Rolling d20...' : '🎲 Roll d20 & Open Chest'}</span>
          </button>

          <form onSubmit={handleManualRollSubmit} className="flex items-center gap-2 bg-[var(--bg)]/90 border border-[var(--line-gold)] p-1.5 rounded-xl shrink-0">
            <input
              type="number"
              min="1"
              max="20"
              placeholder="Table d20 roll"
              value={manualRoll}
              onChange={(e) => setManualRoll(e.target.value)}
              className="w-28 bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment)] text-xs px-2.5 py-1.5 rounded focus:outline-none focus:border-[var(--gold)]"
            />
            <button
              type="submit"
              disabled={isRolling || !manualRoll}
              className="px-3 py-1.5 bg-[var(--bg-elev-2)] hover:bg-[var(--gold)] hover:text-[var(--ink)] text-[var(--gold-bright)] font-mono text-xs rounded transition-colors disabled:opacity-40"
            >
              Apply
            </button>
          </form>
        </div>
      </div>

      {/* Generated Loot Display & Transfer Panel */}
      {generatedLoot.length > 0 && (
        <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] rounded-xl p-5 sm:p-6 shadow-2xl space-y-4 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line-gold)] pb-3">
            <div>
              <h3 className="font-display font-bold text-xl text-[var(--gold-bright)] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--gold)]" />
                Revealed Chest Loot ({generatedLoot.length} Items Found)
              </h3>
              <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                Transfer items individually or all-at-once to <strong className="text-[var(--gold-bright)]">{activeChar?.name || 'Character'}</strong>.
              </p>
            </div>

            <button
              onClick={handleTransferAll}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-display font-bold text-xs uppercase tracking-wider rounded-lg shadow-lg transition-transform hover:scale-105 flex items-center gap-2"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Transfer ALL Loot to {activeChar?.name || 'Hero'} 🎒</span>
            </button>
          </div>

          {/* Loot Items Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {generatedLoot.map((item) => (
              <div
                key={item.id}
                className={`border rounded-xl p-4 space-y-3 transition-all flex flex-col justify-between ${
                  item.transferred
                    ? 'bg-emerald-950/20 border-emerald-500/40 opacity-75'
                    : 'bg-[var(--bg)] border-[var(--line-gold)] hover:border-[var(--gold-bright)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {item.type === 'weapon' && '⚔️'}
                        {item.type === 'currency' && '💰'}
                        {item.type === 'potion' && '🧪'}
                        {item.type === 'book' && '📖'}
                        {item.type === 'item' && '🛡️'}
                      </span>
                      <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                        {item.name}
                      </h4>
                    </div>

                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase shrink-0 ${getRarityBadge(item.rarity)}`}>
                      {item.rarity}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--parchment)] leading-relaxed">
                    {item.description}
                  </p>

                  {/* Weapon Stats Preview */}
                  {item.weaponData && (
                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-[11px] font-mono text-[var(--gold)] flex flex-wrap gap-2">
                      <span>Dmg: {item.weaponData.damageDice} ({item.weaponData.damageType})</span>
                      <span>Category: {item.weaponData.category}</span>
                    </div>
                  )}

                  {/* Potion Effect Preview */}
                  {item.potionEffect && (
                    <div className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-[11px] font-mono text-emerald-300">
                      ✨ Effect: {item.potionEffect}
                    </div>
                  )}
                </div>

                {/* Transfer Action Footer */}
                <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">
                    Status: {item.transferred ? 'Transferred 🎒' : 'In Chest'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {item.type === 'book' && (
                      <button
                        type="button"
                        onClick={() => {
                          const matching = (books || []).find(b => b.name.toLowerCase() === item.name.toLowerCase()) || {
                            id: item.id,
                            name: item.name,
                            author: 'Runeterran Chronicler',
                            content: item.bookContent || item.description,
                            pages: [item.bookContent || item.description],
                            coverStyle: 'leather' as const,
                          };
                          setReadingLootBook(matching);
                        }}
                        className="px-2.5 py-1.5 rounded text-xs font-serif font-bold bg-amber-600/20 hover:bg-amber-600/40 text-amber-300 border border-amber-500/40 flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read Book</span>
                      </button>
                    )}

                    <button
                      onClick={(e) => handleTransferItem(item, e)}
                      disabled={item.transferred}
                      className={`px-3 py-1.5 rounded text-xs font-display font-bold transition-colors flex items-center gap-1.5 ${
                        item.transferred
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40 cursor-default'
                          : 'bg-[var(--gold)] hover:bg-[var(--gold-bright)] text-[var(--ink)] shadow cursor-pointer'
                      }`}
                    >
                      {item.transferred ? (
                        <>
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Transferred</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>Transfer to {activeChar?.name || 'Hero'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Animated Morrowind-Style Book Reader Modal */}
      {readingLootBook && (
        <AnimatedBookReaderModal
          book={readingLootBook}
          onClose={() => setReadingLootBook(null)}
        />
      )}
    </div>
  );
};
