import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Character, EquippedWeapon, EquippedArmor, GearItem } from '../types';
import { Hammer, Sparkles, Flame, Shield, Dices, Package, CheckCircle2, ChevronRight, Wand2, Skull, RefreshCw, Layers } from 'lucide-react';

interface MonsterDrop {
  id: string;
  name: string;
  sourceMonster: string;
  category: 'Drake' | 'Void' | 'Titan' | 'Demon' | 'Shadow Isles' | 'Beast' | 'Undead' | 'Elemental' | 'Chemtech';
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary';
  icon: string;
  enchantmentEffect: string;
  statBonus: string;
  description: string;
}

const HARVESTABLE_DROPS: MonsterDrop[] = [
  {
    id: 'cloud_drake_scale',
    name: 'Cloud Drake Gale-Scale',
    sourceMonster: 'Cloud Drake of the Rift',
    category: 'Drake',
    rarity: 'Rare',
    icon: '🐉',
    enchantmentEffect: '+1d6 Lightning Damage & Tailwind Surge',
    statBonus: '+1 AC & +10 ft Movement Speed',
    description: 'An iridescent storm-charged scale humming with Piltover-grade atmospheric static.'
  },
  {
    id: 'infernal_drake_core',
    name: 'Infernal Drake Cinder Core',
    sourceMonster: 'Infernal Drake of the Rift',
    category: 'Drake',
    rarity: 'Very Rare',
    icon: '🔥',
    enchantmentEffect: '+1d8 Fire Damage & Infernal Cinder Burst on Crit',
    statBonus: '+15 Fire Resistance & +2 Bonus Attack Damage',
    description: 'A molten magma crystal harvested from deep within an Infernal Drake’s roaring heart.'
  },
  {
    id: 'vilemaw_silk',
    name: 'Vilemaw Shadow-Silk Gland',
    sourceMonster: 'Vilemaw of the Shadow Isles',
    category: 'Shadow Isles',
    rarity: 'Very Rare',
    icon: '🕸️',
    enchantmentEffect: 'Ensnaring Black-Mist Web on hit (DC 14 Str save)',
    statBonus: '+10 ft Climbing Speed & Advantage on Stealth',
    description: 'Tensile spectral silk spun in the Twisted Treeline, binding targets in eerie shadow-threads.'
  },
  {
    id: 'mountain_krug_plate',
    name: 'Ancient Krug Petricite-Iron Core',
    sourceMonster: 'Ancient Krug Stone-Golem',
    category: 'Titan',
    rarity: 'Rare',
    icon: '⚒️',
    enchantmentEffect: 'Seismic Knockback (5 ft pushed back on heavy strike)',
    statBonus: '+2 AC or +1d4 Physical Melee Damage',
    description: 'Dense volcanic-basalt alloy infused with Ornn’s Hearth-Home forging runes.'
  },
  {
    id: 'azakana_horn',
    name: 'Crimson Azakana Horn',
    sourceMonster: 'Ionian Azakana Blood-Demon',
    category: 'Demon',
    rarity: 'Very Rare',
    icon: '😈',
    enchantmentEffect: 'Omnivamp Drain (Heal 1d4 HP on melee critical hits)',
    statBonus: '+1 Intimidation Check & +1 Attack Roll',
    description: 'A twisted scarlet horn radiating predatory spiritual malice.'
  },
  {
    id: 'baron_nashor_fang',
    name: 'Baron Nashor Acid-Fang',
    sourceMonster: 'Baron Nashor of the Void Rift',
    category: 'Void',
    rarity: 'Legendary',
    icon: '👾',
    enchantmentEffect: '+2d6 Acid/Void Damage & Armor Shred',
    statBonus: '+1 Spell Save DC or +2 Melee Damage',
    description: 'An amethyst serpent-fang dripping with corrosive Void bile that melts Demacian steel.'
  },
  {
    id: 'raptor_quill',
    name: 'Crimson Raptor Razor-Feather',
    sourceMonster: 'Crimson Raptor Matriarch',
    category: 'Beast',
    rarity: 'Uncommon',
    icon: '🦅',
    enchantmentEffect: 'Piercing Bleed Barbs (+1d4 Slashing Damage)',
    statBonus: '+10 ft Ranged Weapon Distance',
    description: 'A serrated crimson plume prized by Noxian scouts and Ionian fletchers.'
  },
  {
    id: 'jaull_kraken_gland',
    name: 'Bilgewater Jaull-Fish Ink Gland',
    sourceMonster: 'Abyssal Serpent Isles Leviathan',
    category: 'Elemental',
    rarity: 'Legendary',
    icon: '🐙',
    enchantmentEffect: 'Ocean Drake Surge & Blinding Abyssal Ink (15 ft radius)',
    statBonus: 'Water Breathing & Swim Speed 30 ft',
    description: 'Deep-sea leviathan essence blessed by Nagakabouros that bends Bilgewater tides.'
  },
  {
    id: 'cassiopeia_scale',
    name: 'Shuriman Petrifying Serpent Eye',
    sourceMonster: 'Cursed Shuriman Tomb Serpent',
    category: 'Elemental',
    rarity: 'Very Rare',
    icon: '🐍',
    enchantmentEffect: 'Petrifying Gaze (Targets roll DC 14 Con save or slow to stone)',
    statBonus: '+2 Advantage on Intimidation Checks',
    description: 'A calcified golden ophidian eye steeped in ancient Shuriman tomb curses.'
  },
  {
    id: 'black_mist_shard',
    name: 'Harrowing Black Mist Soul-Shard',
    sourceMonster: 'Karthus’s Shadow Isles Choir Wraith',
    category: 'Undead',
    rarity: 'Legendary',
    icon: '💀',
    enchantmentEffect: 'Requiem Soul-Drain (+1d8 Necrotic Damage & +3 Temp HP)',
    statBonus: 'Immunity to Black Mist Fear & Instant-Kill Wards',
    description: 'An emerald-black crystal shard forged from the Ruination of Helia.'
  },
  {
    id: 'gromp_venom_sac',
    name: 'Chem-Mutated Gromp Venom Sac',
    sourceMonster: 'Venomous Sump Gromp',
    category: 'Chemtech',
    rarity: 'Uncommon',
    icon: '🧪',
    enchantmentEffect: 'Corrosive Chem-Toxin (+1d6 Poison/Acid Damage for 3 turns)',
    statBonus: 'Bypasses Heavy Armor Hardness',
    description: 'A glowing emerald toxin gland harvested from the runoff pools beneath Zaun.'
  },
  {
    id: 'silverwing_feather',
    name: 'Demacian Silverwing Crest Plume',
    sourceMonster: 'High Silvermere Silverwing',
    category: 'Beast',
    rarity: 'Rare',
    icon: '🪶',
    enchantmentEffect: 'Feather Fall Aura & Swift Valor Strike (+1 Attack Action)',
    statBonus: '+15 ft Movement Speed',
    description: 'A gleaming white-and-gold pinion blessed by the high crags of Demacia.'
  },
  {
    id: 'blue_sentinel_heartwood',
    name: 'Blue Sentinel Ancient Heartwood',
    sourceMonster: 'Rift Blue Sentinel Golem',
    category: 'Elemental',
    rarity: 'Rare',
    icon: '🪵',
    enchantmentEffect: 'Crest of Insight (+3 Natural AC & Mana Regeneration)',
    statBonus: '+1 HP & +2 Mana Regeneration per combat turn',
    description: 'Rune-carved stone and living bark pulsing with pure azure leyline energy.'
  },
  {
    id: 'rift_herald_eye',
    name: 'Rift Herald Void-Carapace Eye',
    sourceMonster: 'Shelly the Rift Herald',
    category: 'Void',
    rarity: 'Legendary',
    icon: '👁️',
    enchantmentEffect: 'Siege Charge Shatter & Void Prism Ray (Disintegration/Slow)',
    statBonus: 'True-Sight 60 ft stealth & ward detection',
    description: 'A pulsing violet crystalline eye pried from the Rift Herald’s armored dorsal shell.'
  }
];

const ITEM_BASES = [
  { name: 'B.F. Greatsword', type: 'Weapon', dice: '2d6', damageType: 'Slashing', category: 'Melee', keyAbility: 'str' },
  { name: 'Freljordian Recurve Bow', type: 'Weapon', dice: '1d8', damageType: 'Piercing', category: 'Ranged', keyAbility: 'dex' },
  { name: 'Piltover Hextech Staff', type: 'Weapon', dice: '1d8', damageType: 'Bludgeoning / Arcane', category: 'Melee', keyAbility: 'int' },
  { name: 'Noxian War-Axe / Warhammer', type: 'Weapon', dice: '1d10', damageType: 'Bludgeoning', category: 'Melee', keyAbility: 'str' },
  { name: 'Ionian Shadow Dagger', type: 'Weapon', dice: '1d6', damageType: 'Piercing', category: 'Melee', keyAbility: 'dex' },
  { name: 'Demacian Petricite Plate Armor', type: 'Armor', baseAc: 18, armorType: 'Heavy', minStr: 15, stealthDisadvantage: true },
  { name: 'Zaun Scout Leather Armor', type: 'Armor', baseAc: 12, armorType: 'Light', stealthDisadvantage: false },
  { name: 'Elemental Drake-Scale Mail', type: 'Armor', baseAc: 14, armorType: 'Medium', dexCap: 2, stealthDisadvantage: true },
  { name: 'Freljordian Hearth-Iron Shield', type: 'Armor', baseAc: 2, armorType: 'Shield', stealthDisadvantage: false },
];

const PRESET_ENCHANTMENTS = [
  'Infernal Cinder (+1d6 Fire Damage on Hit)',
  'True-Ice Chill (Slows target speed by 10 ft)',
  'Crimson Omnivamp (Heal 1d4 HP on Critical Strike)',
  'Petricite Ward (+2 AC against elemental & arcane attacks)',
  'Arcane Comet (+1 Spell Save DC & +2 Mana Points)',
  'Cloud Drake Haste (+10 ft Movement Speed & +1 Initiative)',
  'Hextech Shockwave (Pushes targets 10 ft away on 20 roll)',
  'Void Penetration (Bypasses resistance to physical damage)'
];

export const RunicForgeTab: React.FC = () => {
  const { characters, saveCharacters, showToast, triggerBurst } = useCampaign();

  // Harvest state
  const [partyMaterials, setPartyMaterials] = useState<MonsterDrop[]>([
    HARVESTABLE_DROPS[0],
    HARVESTABLE_DROPS[2],
    HARVESTABLE_DROPS[3],
  ]);
  const [selectedHarvestMonster, setSelectedHarvestMonster] = useState<string>(HARVESTABLE_DROPS[0].sourceMonster);
  const [harvestLog, setHarvestLog] = useState<string | null>(null);

  // Forging state
  const [selectedDropId1, setSelectedDropId1] = useState<string>(HARVESTABLE_DROPS[0].id);
  const [selectedDropId2, setSelectedDropId2] = useState<string>('');
  const [selectedBaseIndex, setSelectedBaseIndex] = useState<number>(0);
  const [itemRarity, setItemRarity] = useState<'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary' | 'Artifact'>('Rare');
  const [customName, setCustomName] = useState<string>('');
  const [customEnchantment, setCustomEnchantment] = useState<string>(PRESET_ENCHANTMENTS[0]);
  const [targetCharacterId, setTargetCharacterId] = useState<string>(characters[0]?.id || '');

  // Harvesting Handler
  const handleHarvestMonster = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 12, spread: 35 });
    
    // Pick random drop based on selected source monster or random drop
    const available = HARVESTABLE_DROPS.filter(d => d.sourceMonster === selectedHarvestMonster);
    const drop = available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : HARVESTABLE_DROPS[Math.floor(Math.random() * HARVESTABLE_DROPS.length)];

    const rollQty = 1 + Math.floor(Math.random() * 2);
    setPartyMaterials(prev => [...prev, drop]);
    
    const msg = `⚔️ Harvest Successful! Obtained ${rollQty}x ${drop.name} (${drop.rarity}) from ${drop.sourceMonster}!`;
    setHarvestLog(msg);
    showToast(msg);
  };

  // Forging Handler
  const handleForgeArmament = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 25, spread: 50, colors: ['#ffd700', '#ff4500', '#00ffff'] });

    const drop1 = HARVESTABLE_DROPS.find(d => d.id === selectedDropId1);
    const drop2 = HARVESTABLE_DROPS.find(d => d.id === selectedDropId2);
    const base = ITEM_BASES[selectedBaseIndex];

    const baseTitle = customName.trim() || `${drop1 ? drop1.name.split(' ')[0] : 'Runic'} ${base.name}`;

    const enchantmentText = [
      customEnchantment,
      drop1?.enchantmentEffect,
      drop2?.enchantmentEffect
    ].filter(Boolean).join(' • ');

    if (base.type === 'Weapon') {
      const forgedWeapon: EquippedWeapon = {
        name: `[${itemRarity}] ${baseTitle}`,
        category: base.category,
        damageDice: base.dice || '1d8',
        damageType: `${base.damageType} & Magic`,
        keyAbility: (base.keyAbility as any) || 'str',
        properties: `Rarity: ${itemRarity} | ${enchantmentText}`,
        proficient: true,
      };

      if (targetCharacterId) {
        const char = characters.find(c => c.id === targetCharacterId);
        if (char) {
          const updatedChar: Character = {
            ...char,
            equippedWeapons: [...char.equippedWeapons, forgedWeapon],
            inventory: [...char.inventory, `Forged: ${forgedWeapon.name}`],
          };
          const updated = characters.map(c => c.id === char.id ? updatedChar : c);
          saveCharacters(updated);
          showToast(`⚒️ ${forgedWeapon.name} forged and equipped on ${char.name}!`);
        }
      } else {
        showToast(`⚒️ ${forgedWeapon.name} forged and placed in Party Armory!`);
      }
    } else {
      // Armor or Shield
      const forgedArmor: EquippedArmor = {
        name: `[${itemRarity}] ${baseTitle}`,
        armorType: (base.armorType as any) || 'Medium',
        baseAc: (base.baseAc || 12) + (itemRarity === 'Legendary' ? 2 : itemRarity === 'Very Rare' || itemRarity === 'Rare' ? 1 : 0),
        dexCap: base.dexCap,
        minStr: base.minStr,
        stealthDisadvantage: base.stealthDisadvantage || false,
        description: `Rarity: ${itemRarity} | ${enchantmentText}`,
      };

      if (targetCharacterId) {
        const char = characters.find(c => c.id === targetCharacterId);
        if (char) {
          const updatedChar: Character = {
            ...char,
            equippedArmor: [...(char.equippedArmor || []), forgedArmor],
            inventory: [...char.inventory, `Forged: ${forgedArmor.name}`],
          };
          const updated = characters.map(c => c.id === char.id ? updatedChar : c);
          saveCharacters(updated);
          showToast(`⚒️ ${forgedArmor.name} forged and equipped on ${char.name}!`);
        }
      } else {
        showToast(`⚒️ ${forgedArmor.name} forged and stored in Party Armory!`);
      }
    }
  };

  const drop1 = HARVESTABLE_DROPS.find(d => d.id === selectedDropId1);
  const drop2 = HARVESTABLE_DROPS.find(d => d.id === selectedDropId2);
  const baseObj = ITEM_BASES[selectedBaseIndex];

  return (
    <div className="space-y-6 animate-fade-in" id="section-forge">
      {/* Title */}
      <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[var(--line)] pb-3">
        <div className="flex items-center gap-2">
          <Hammer className="w-6 h-6 text-[var(--gold-bright)] animate-pulse" />
          <div>
            <h2 className="font-display font-bold text-2xl text-[var(--gold-bright)]">
              Blacksmith's Runic Forge & Monster Harvesting
            </h2>
            <p className="text-xs text-[var(--parchment-dim)]">
              Harvest elemental materials from Runeterra's monsters &amp; fuse them into legendary enchanted armaments
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Monster Harvesting Station */}
        <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/60 rounded-lg p-4 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 border-b border-[var(--line)] pb-2">
            <Skull className="w-5 h-5 text-[var(--ember-bright)]" />
            <h3 className="font-display font-bold text-base text-[var(--gold-bright)] uppercase tracking-wider">
              1. Monster Harvesting Station
            </h3>
          </div>

          <div>
            <label className="block text-xs font-mono text-[var(--parchment-dim)] uppercase mb-1">
              Select Defeated Monster Prey:
            </label>
            <select
              value={selectedHarvestMonster}
              onChange={(e) => setSelectedHarvestMonster(e.target.value)}
              className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
            >
              {Array.from(new Set(HARVESTABLE_DROPS.map(d => d.sourceMonster))).map((mon, i) => (
                <option key={i} value={mon}>
                  {mon}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleHarvestMonster}
            className="btn solid w-full py-2.5 text-xs flex items-center justify-center gap-2"
          >
            <Dices className="w-4 h-4 text-[var(--gold)]" />
            <span>Harvest Monster Drops & Core</span>
          </button>

          {harvestLog && (
            <div className="p-2.5 bg-[var(--bg)] border border-[var(--gold)]/50 text-[var(--gold-bright)] rounded text-xs animate-fade-in font-mono">
              {harvestLog}
            </div>
          )}

          <div className="pt-2 border-t border-[var(--line)] space-y-2">
            <div className="flex justify-between items-center text-xs font-mono uppercase text-[var(--parchment-dim)]">
              <span>Harvested Materials Stash</span>
              <span className="text-[var(--gold-bright)]">{partyMaterials.length} items</span>
            </div>

            <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
              {partyMaterials.map((mat, idx) => (
                <div key={idx} className="p-2 bg-[var(--bg)] border border-[var(--line)] rounded flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{mat.icon}</span>
                    <div>
                      <div className="font-bold text-[var(--parchment)]">{mat.name}</div>
                      <div className="text-[10px] text-[var(--parchment-dim)]">{mat.rarity} &middot; {mat.category}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDropId1(mat.id);
                      showToast(`Selected ${mat.name} for Forge Primary Slot`);
                    }}
                    className="btn small text-[10px] py-1 px-2"
                  >
                    + Use
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center & Right Column: The Runic Forge */}
        <div className="lg:col-span-2 bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] rounded-lg p-5 space-y-5 shadow-2xl relative overflow-hidden">
          <div className="flex justify-between items-center border-b border-[var(--line)] pb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-6 h-6 text-[var(--ember-bright)] animate-bounce" />
              <h3 className="font-display font-bold text-lg text-[var(--gold-bright)]">
                2. The Anvil of Runic Transmutation
              </h3>
            </div>
            <div className="px-3 py-1 bg-[var(--gold)]/10 border border-[var(--gold)] rounded text-xs font-mono text-[var(--gold-bright)] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Magma Heat: 1400°C</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Primary Monster Component Drop */}
            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Primary Monster Material Drop:
              </label>
              <select
                value={selectedDropId1}
                onChange={(e) => setSelectedDropId1(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              >
                {HARVESTABLE_DROPS.map((drop) => (
                  <option key={drop.id} value={drop.id}>
                    {drop.icon} {drop.name} ({drop.rarity})
                  </option>
                ))}
              </select>
              {drop1 && (
                <p className="text-[10px] text-[var(--parchment-dim)] italic mt-1">
                  Enchantment: {drop1.enchantmentEffect}
                </p>
              )}
            </div>

            {/* Secondary Monster Component Drop (Optional) */}
            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Secondary Catalyst Material (Optional):
              </label>
              <select
                value={selectedDropId2}
                onChange={(e) => setSelectedDropId2(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="">-- None (Single Material Forge) --</option>
                {HARVESTABLE_DROPS.map((drop) => (
                  <option key={drop.id} value={drop.id}>
                    {drop.icon} {drop.name} ({drop.rarity})
                  </option>
                ))}
              </select>
              {drop2 && (
                <p className="text-[10px] text-[var(--parchment-dim)] italic mt-1">
                  Catalyst: {drop2.enchantmentEffect}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Base Equipment */}
            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Armament Base Template:
              </label>
              <select
                value={selectedBaseIndex}
                onChange={(e) => setSelectedBaseIndex(Number(e.target.value))}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              >
                {ITEM_BASES.map((b, i) => (
                  <option key={i} value={i}>
                    {b.name} ({b.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Item Rarity */}
            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Craft Rarity Level:
              </label>
              <select
                value={itemRarity}
                onChange={(e) => setItemRarity(e.target.value as any)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="Common">Common</option>
                <option value="Uncommon">Uncommon</option>
                <option value="Rare">Rare</option>
                <option value="Very Rare">Very Rare</option>
                <option value="Legendary">Legendary</option>
                <option value="Artifact">Artifact</option>
              </select>
            </div>

            {/* Target Character Assignee */}
            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Recipient Adventurer:
              </label>
              <select
                value={targetCharacterId}
                onChange={(e) => setTargetCharacterId(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              >
                <option value="">-- Party Armory Stash --</option>
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.className})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Enchantment & Custom Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Custom Item Title (Optional):
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={`e.g. ${drop1 ? drop1.name.split(' ')[0] : 'Hextech'} Sunfire Edge`}
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-[var(--gold-bright)] uppercase mb-1">
                Runic Enchantment Effect:
              </label>
              <input
                type="text"
                value={customEnchantment}
                onChange={(e) => setCustomEnchantment(e.target.value)}
                placeholder="Select or enter custom enchantment..."
                className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] text-xs p-2.5 rounded focus:border-[var(--gold)] focus:outline-none"
              />
            </div>
          </div>

          {/* Preset Enchantment Quick Buttons */}
          <div>
            <span className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase block mb-1">
              Quick Select Preset Enchantments:
            </span>
            <div className="flex flex-wrap gap-1">
              {PRESET_ENCHANTMENTS.map((enc, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCustomEnchantment(enc)}
                  className="px-2 py-1 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded text-[10px] text-[var(--parchment-dim)] hover:text-[var(--gold-bright)] transition-colors"
                >
                  {enc.split(' ')[0]} {enc.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>

          {/* Forging Live Blueprint Preview Card */}
          <div className="p-4 bg-[var(--bg)] border-2 border-[var(--gold)] rounded-lg space-y-2 relative">
            <div className="font-mono text-xs uppercase text-[var(--gold-bright)] tracking-wider flex items-center gap-1.5">
              <Wand2 className="w-4 h-4 text-[var(--gold)]" />
              <span>Forge Blueprint Outcome Preview</span>
            </div>
            <div className="flex justify-between items-start">
              <div>
                <div className="font-display font-bold text-lg text-[var(--gold-bright)]">
                  [{itemRarity}] {customName.trim() || `${drop1 ? drop1.name.split(' ')[0] : 'Runic'} ${baseObj.name}`}
                </div>
                <div className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  Type: {baseObj.type} &middot; Base Stats: {baseObj.dice ? `Damage ${baseObj.dice} ${baseObj.damageType}` : `Base AC ${baseObj.baseAc}`}
                </div>
              </div>
              <span className="px-2 py-1 rounded text-xs font-mono bg-[var(--gold)]/20 text-[var(--gold-bright)] font-bold">
                {itemRarity}
              </span>
            </div>
            <p className="text-xs text-[var(--parchment-dim)] italic border-t border-[var(--line)] pt-2 mt-2">
              <strong>Enchantments:</strong> {customEnchantment} {drop1 ? `• ${drop1.enchantmentEffect}` : ''} {drop2 ? `• ${drop2.enchantmentEffect}` : ''}
            </p>
          </div>

          {/* Ignite Forge Button */}
          <button
            type="button"
            onClick={handleForgeArmament}
            className="btn solid w-full py-3 text-sm font-bold flex items-center justify-center gap-2"
          >
            <Hammer className="w-5 h-5 text-[var(--gold)] animate-pulse" />
            <span>Ignite Runic Forge & Transmute Armament</span>
          </button>
        </div>
      </div>
    </div>
  );
};
