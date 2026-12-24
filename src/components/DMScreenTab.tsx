import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useCampaign } from '../context/CampaignContext';
import { CompendiumTab } from './CompendiumTab';
import { DMEstatesTab } from './DMEstatesTab';
import { DMMailOfficeTab } from './DMMailOfficeTab';
import { DMAdminArmoryTab } from './DMAdminArmoryTab';
import { DMLiveEventsTab } from './DMLiveEventsTab';
import { CoopAdminConsole } from './coop/CoopAdminConsole';
import { useAuth } from '../context/AuthContext';
import { ADMIN_EMAIL } from '../data/coopMultiplayerData';
import { 
  Shield, BookOpen, Clock, FileText, Download, Upload, Plus, Trash2, X, 
  Gift, Sparkles, Coins, Award, Package, Swords, Waves, Compass, Flame, Skull, RefreshCw, Zap, Landmark, Mail
} from 'lucide-react';
import { Character, Wallet, WorldBook } from '../types';
import { AnimatedBookReaderModal } from './AnimatedBookReaderModal';
import { AdminBookWriterModal } from './AdminBookWriterModal';

interface GeneratedLoot {
  hexCrystals: number;
  goldGears: number;
  silverSerpents: number;
  noxianMarks: number;
  bronzeCogs: number;
  materials: string[];
  items: string[];
  title: string;
  description: string;
}

export interface GeneratedEncounterMonster {
  name: string;
  count: number;
  cr: string;
  hp: number;
  ac: number;
}

export interface GeneratedEncounter {
  title: string;
  biome: string;
  difficulty: string;
  monsters: GeneratedEncounterMonster[];
  environmentHazard: string;
  tacticalHook: string;
  weather: string;
}

const SAMPLE_MAGIC_ITEMS = [
  'Infinity Edge (+2 Crit Strike Greatsword)',
  'Boots of Swiftness (Stealth & Speed Advantage)',
  'Refillable Shimmer & Health Elixir (8d4+8 HP)',
  'Banshee\'s Veil Amulet (Spell Shield)',
  'Hextech Rocketbelt (Dash & Bolt Volley)',
  'Warmog\'s Heart Talisman (Con Score set to 19)',
  'Petricite Cloak of Protection (+1 AC & Magic Saves)',
  'Luden\'s Companion Wand (7 Arcane Charges)',
  'Yordle Portal Satchel (500 lbs capacity)',
  'Rapid Firecannon Bracers (+2 Ranged Damage)',
  'Duskblade Shadow Vial (1 Hour Invisibility)',
  'Zhonya\'s Stasis Hourglass (1 Charge)'
];

const FORGE_MATERIALS = [
  'Baron Nashor Acid Gland',
  'Shadow Isles Mistwraith Ectoplasm',
  'Noxian Basilisk Venom Sac',
  'Demacian Silverwing Crest Feather',
  'Ionian Spirit Blossom Heartwood',
  'Voidling Carapace Shard',
  'Bilgewater Sea-Serpent Ink',
  'Infernal Drake Fire Scale',
  'Rift Herald Void-Eye Core',
  'Zaun Stabilized Hexcore Conduit'
];

export const DMScreenTab: React.FC = () => {
  const { user, loginWithGoogle } = useAuth();
  const { 
    campaign, saveCampaign, activeDMTab, setActiveDMTab, dmUnlocked,
    monsters, characters, saveCharacters, showToast, triggerBurst,
    books, deleteCompendiumItem 
  } = useCampaign();
  const isGoogleAdmin = Boolean(
    user && !user.isAnonymous && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const [initName, setInitName] = useState('');
  const [initValue, setInitValue] = useState(10);
  const [initHp, setInitHp] = useState(10);
  const [showAddInitModal, setShowAddInitModal] = useState(false);

  // Scriptorium & Tome Writer State
  const [readingBook, setReadingBook] = useState<WorldBook | null>(null);
  const [writingBook, setWritingBook] = useState<boolean>(false);
  const [editingBook, setEditingBook] = useState<WorldBook | null>(null);

  // Loot Generator State
  const [lootTier, setLootTier] = useState<'minor' | 'major' | 'legendary' | 'harvest'>('minor');
  const [generatedLoot, setGeneratedLoot] = useState<GeneratedLoot | null>(null);
  const [awardRecipientId, setAwardRecipientId] = useState<string>('');

  // Wildlife & Encounter Generator State
  const [encounterBiome, setEncounterBiome] = useState<'ocean' | 'sky' | 'land' | 'volcanic' | 'cult'>('ocean');
  const [encounterDifficulty, setEncounterDifficulty] = useState<'moderate' | 'challenging' | 'deadly'>('moderate');
  const [generatedEncounter, setGeneratedEncounter] = useState<GeneratedEncounter | null>(null);

  if (!dmUnlocked) {
    return (
      <div className="hextech-panel p-8 max-w-lg mx-auto my-12 text-center space-y-3 border-red-700/60">
        <Shield className="w-10 h-10 text-red-400 mx-auto" />
        <h2 className="font-display text-xl font-bold text-[#f0e6d2]">Restricted Admin Console</h2>
        <p className="text-xs text-[#a0b0c8]">
          Administrative tools and moderation controls are locked. Only authorized Admins may access this area.
        </p>
      </div>
    );
  }

  const dmTabs = [
    { id: 'coop_moderation', label: '🛡️ Co-op Live Admin & Bans', icon: Shield },
    { id: 'live_events', label: '⚡ Puzzles, Whispers & Live Events', icon: Zap },
    { id: 'armory_grant', label: '👑 Admin Armory & Item Granter', icon: Award },
    { id: 'scriptorium', label: '📖 Scriptorium (Book Writer)', icon: BookOpen },
    { id: 'bestiary', label: 'Bestiary', icon: BookOpen },
    { id: 'initiative', label: 'Initiative Tracker', icon: Clock },
    { id: 'encounters', label: '⚔️ Wildlife & Encounters', icon: Swords },
    { id: 'loot', label: '🎁 Random Loot Generator', icon: Gift },
    { id: 'estates', label: '🏰 Estates & Land Registry', icon: Landmark },
    { id: 'courier', label: '📬 Courier & Post Office', icon: Mail },
    { id: 'notes', label: 'DM Secret Notes', icon: FileText },
    { id: 'backup', label: 'Backup & Export', icon: Download },
  ];

  const handleGenerateLoot = (e?: React.MouseEvent) => {
    let hexCrystals = 0;
    let goldGears = 0;
    let silverSerpents = 0;
    let noxianMarks = 0;
    let bronzeCogs = 0;
    let matsCount = 1;
    let itemsCount = 1;
    let title = '';
    let desc = '';

    if (lootTier === 'minor') {
      title = '🥉 Minor Zaun & Rift Cache (CR 0-4)';
      hexCrystals = Math.floor(Math.random() * 3) + 1;
      goldGears = Math.floor(Math.random() * 250) + 50;
      silverSerpents = Math.floor(Math.random() * 500) + 100;
      bronzeCogs = Math.floor(Math.random() * 150) + 25;
      matsCount = 1;
      itemsCount = 1;
      desc = 'A chem-sealed iron locker hidden beneath the Sump docks. Contains standard Runeterra coinage and monster spoils.';
    } else if (lootTier === 'major') {
      title = '🥈 Piltover Hextech Vault (CR 5-10)';
      hexCrystals = Math.floor(Math.random() * 12) + 5;
      goldGears = Math.floor(Math.random() * 1500) + 500;
      noxianMarks = Math.floor(Math.random() * 40) + 15;
      matsCount = 2;
      itemsCount = 2;
      desc = 'A reinforced clockwork vault bearing the crest of Piltover. Rich in Hex Crystals and iconic League armaments.';
    } else if (lootTier === 'legendary') {
      title = '🥇 Elder Drake & Baron Hoard (CR 11-20)';
      hexCrystals = Math.floor(Math.random() * 40) + 15;
      goldGears = Math.floor(Math.random() * 5000) + 2000;
      noxianMarks = Math.floor(Math.random() * 120) + 50;
      matsCount = 3;
      itemsCount = 3;
      desc = 'A legendary trove of pulsing Hex Crystals, minted Gold Gears, and Mythic-grade Runeterran artifacts.';
    } else {
      title = '👾 Epic Monster Harvest & Trophy Drop';
      hexCrystals = Math.floor(Math.random() * 6) + 2;
      goldGears = Math.floor(Math.random() * 300) + 100;
      silverSerpents = Math.floor(Math.random() * 200) + 50;
      matsCount = 3;
      itemsCount = 1;
      desc = 'Harvested organs, drake scales, and Void cores salvaged directly from defeated apex Runeterran monsters.';
    }

    // Roll random materials
    const mats: string[] = [];
    const matPool = [...FORGE_MATERIALS].sort(() => 0.5 - Math.random());
    for (let i = 0; i < matsCount; i++) {
      if (matPool[i]) mats.push(matPool[i]);
    }

    // Roll random items
    const items: string[] = [];
    const itemPool = [...SAMPLE_MAGIC_ITEMS].sort(() => 0.5 - Math.random());
    for (let i = 0; i < itemsCount; i++) {
      if (itemPool[i]) items.push(itemPool[i]);
    }

    const result: GeneratedLoot = {
      hexCrystals,
      goldGears,
      silverSerpents,
      noxianMarks,
      bronzeCogs,
      materials: mats,
      items,
      title,
      description: desc
    };

    setGeneratedLoot(result);
    if (e) {
      triggerBurst(e.clientX, e.clientY, { count: 20, spread: 60, colors: ['#c89b3c', '#0ac8b9', '#a855f7'] });
    }
    showToast(`Generated ${title}!`);
  };

  const handleAwardToCharacter = async () => {
    if (!generatedLoot || !awardRecipientId) {
      showToast('Please select a champion recipient');
      return;
    }

    const targetChar = characters.find(c => c.id === awardRecipientId);
    if (!targetChar) return;

    const w = targetChar.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
    const updatedWallet: Wallet = {
      ...w,
      hexCrystals: (w.hexCrystals || 0) + generatedLoot.hexCrystals,
      goldGears: (w.goldGears || 0) + generatedLoot.goldGears,
      silverSerpents: (w.silverSerpents || 0) + generatedLoot.silverSerpents,
      noxianMarks: (w.noxianMarks || 0) + generatedLoot.noxianMarks,
      bronzeCogs: (w.bronzeCogs || 0) + generatedLoot.bronzeCogs,
    };

    // Add materials and items to inventory
    const newItems = [...generatedLoot.materials, ...generatedLoot.items];
    const updatedInventory = [...(targetChar.inventory || []), ...newItems];

    const updatedChar: Character = {
      ...targetChar,
      wallet: updatedWallet,
      inventory: updatedInventory
    };

    const updatedList = characters.map(c => c.id === targetChar.id ? updatedChar : c);
    await saveCharacters(updatedList);

    showToast(`Awarded loot to ${targetChar.name}! (+${generatedLoot.hexCrystals} Hex Crystals, +${generatedLoot.goldGears} Gold Gears, & ${newItems.length} items)`);
    setGeneratedLoot(null);
  };

  const handleDistributeToParty = async () => {
    if (!generatedLoot || characters.length === 0) {
      showToast('No champions in campaign roster to award!');
      return;
    }

    const count = characters.length;
    const crystalsPer = Math.floor(generatedLoot.hexCrystals / count);
    const goldPer = Math.floor(generatedLoot.goldGears / count);

    const updatedList = characters.map(c => {
      const w = c.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
      return {
        ...c,
        wallet: {
          ...w,
          hexCrystals: (w.hexCrystals || 0) + crystalsPer,
          goldGears: (w.goldGears || 0) + goldPer,
        }
      };
    });

    await saveCharacters(updatedList);
    showToast(`Distributed coins equally! Each champion received +${crystalsPer} Hex Crystals & +${goldPer} Gold Gears!`);
  };

  const handleAddInitiative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initName.trim()) return;

    const newCombatant = {
      id: Math.random().toString(36).substring(2, 9),
      name: initName,
      init: initValue,
      hp: initHp,
      maxHp: initHp,
    };

    const updatedList = [...(campaign.initiative || []), newCombatant];
    await saveCampaign({ initiative: updatedList });

    setInitName('');
    setShowAddInitModal(false);
    showToast('Combatant added to initiative');
  };

  const handleAdjustHp = async (id: string, delta: number) => {
    const list = campaign.initiative || [];
    const updated = list.map((c) => {
      if (c.id === id) {
        const nextHp = Math.max(0, Math.min(c.maxHp, c.hp + delta));
        return { ...c, hp: nextHp };
      }
      return c;
    });
    await saveCampaign({ initiative: updated });
  };

  const handleRemoveInitiative = async (id: string) => {
    const list = campaign.initiative || [];
    await saveCampaign({ initiative: list.filter((c) => c.id !== id) });
  };

  const handleGenerateEncounter = (e?: React.MouseEvent) => {
    if (e) triggerBurst(e.clientX, e.clientY, { count: 12, spread: 35 });

    let title = '';
    let hazard = '';
    let hook = '';
    let weather = '';
    let monsterList: GeneratedEncounterMonster[] = [];

    if (encounterBiome === 'ocean') {
      if (encounterDifficulty === 'moderate') {
        title = '🦈 Bilgewater Razorfin Wharf Hunt';
        hazard = 'Serpent Isles Riptide: Swimmers must pass DC 12 Athletics check each round or be pulled 15 ft seaward.';
        hook = 'A freshly shipwrecked Slaughter Docks smuggler skiff is capsized; a locked waterproof Silver Serpent lockbox is tied to the mast.';
        weather = 'Heavy Bilgewater sea mist and 6-foot rolling swells.';
        monsterList = [
          { name: 'Bilgewater Razorfin Shark', count: 2, cr: '2', hp: 45, ac: 12 },
          { name: 'Rift Scuttler Brute', count: 1, cr: '3', hp: 59, ac: 13 },
        ];
      } else if (encounterDifficulty === 'challenging') {
        title = '⚡ Drowned Ripper & Black-Mist Tide Ambush';
        hazard = 'Spectral Sea-Bloom: Water glows eerie Harrowing teal. Underwater stealth is at disadvantage; attacks have +1.';
        hook = 'A ghostly Jaull-Fish circles a sunken Noxian warship; drowned Bilgewater sailors point frantically at a breach in the hull.';
        weather = 'Midnight calm with glowing spectral waves.';
        monsterList = [
          { name: 'Spectral Jaull-Fish', count: 1, cr: '5', hp: 76, ac: 14 },
          { name: 'Abyssal Reef Moray', count: 2, cr: '1', hp: 28, ac: 12 },
          { name: 'Bilgewater Ripper Wraith', count: 1, cr: '3', hp: 59, ac: 13 },
        ];
      } else {
        title = '🌊 Terror of the Serpent Isles Trench';
        hazard = 'Nagakabouros Whirlpool: On initiative 20, a massive maelstrom pulls all floating vessels 25 ft toward the center.';
        hook = 'A colossal Elder Jaull-Fish and an Ocean Drake rise from the Bilgewater trench chasing a Piltover salvage cruiser carrying Hex-relics.';
        weather = 'Violent Serpent Isles tempest gale with blinding squalls.';
        monsterList = [
          { name: 'Elder Jaull-Fish Leviathan', count: 1, cr: '10', hp: 180, ac: 16 },
          { name: 'Ocean Drake', count: 1, cr: '7', hp: 125, ac: 16 },
        ];
      }
    } else if (encounterBiome === 'sky') {
      if (encounterDifficulty === 'moderate') {
        title = '🦅 Screaming Talons of Mount Targon';
        hazard = 'Targonian Downdraft: Winged flight requires 10 ft extra movement to ascend.';
        hook = 'A Celestial Crest-Hawk and feral Vastayan sky-raiders circle high over a Solari pilgrimage trail.';
        weather = 'High-altitude icy squall and thin mountain air.';
        monsterList = [
          { name: 'Targonian Storm-Hawk', count: 1, cr: '4', hp: 68, ac: 14 },
          { name: 'Mountain Raptor Scout', count: 2, cr: '1', hp: 38, ac: 11 },
        ];
      } else if (encounterDifficulty === 'challenging') {
        title = '👑 Demacian Silverwing Aerial Ambush';
        hazard = 'Static Cloud Drake Squall: Metal weapons hum with static; critical hits deal an additional 1d8 lightning.';
        hook = 'Two Rogue Silverwings and a Cloud Drake circle a Piltover sky-bridge where a Hextech caravan is stranded.';
        weather = 'Thick cloud cover with sudden thermal updrafts.';
        monsterList = [
          { name: 'Demacian Silverwing', count: 2, cr: '5', hp: 84, ac: 15 },
          { name: 'Cloud Drake', count: 1, cr: '7', hp: 120, ac: 16 },
        ];
      } else {
        title = '🌪️ Elder Drake & Mountain Skyward Clash';
        hazard = 'Gale Vortex: Small or Medium creatures must succeed on DC 14 Strength save or be knocked prone.';
        hook = 'A furious Cloud Drake is clashing with an Infernal Drake above Mount Targon\'s upper ridge.';
        weather = 'Category 5 storm winds.';
        monsterList = [
          { name: 'Elder Dragon', count: 1, cr: '15', hp: 248, ac: 18 },
          { name: 'Cloud Drake', count: 1, cr: '7', hp: 120, ac: 16 },
        ];
      }
    } else if (encounterBiome === 'land') {
      if (encounterDifficulty === 'moderate') {
        title = '🌲 Summoner Jungle Prowlers';
        hazard = 'Barbed Bramble Thickets: Crossing costs 15 ft extra movement or takes 1d4 piercing.';
        hook = 'A pack of Crimson Raptors and a Krugs pair are stalking an injured Piltover surveyor.';
        weather = 'Humid downpour with dense canopy shade.';
        monsterList = [
          { name: 'Crimson Raptor', count: 2, cr: '2', hp: 45, ac: 13 },
          { name: 'Ancient Krug', count: 1, cr: '4', hp: 78, ac: 17 },
        ];
      } else if (encounterDifficulty === 'challenging') {
        title = '❄️ Freljordian Frost Peak Stalker';
        hazard = 'Sub-zero Blizzard: DC 12 Constitution save each hour or gain 1 level of exhaustion.';
        hook = 'A Frostguard Yeti and Ice Troll have denned inside an abandoned Freljordian supply outpost.';
        weather = 'Freezing whiteout snowstorm.';
        monsterList = [
          { name: 'Freljordian Ice Troll', count: 1, cr: '5', hp: 92, ac: 14 },
          { name: 'Murk Wolf Alpha', count: 2, cr: '3', hp: 58, ac: 14 },
        ];
      } else {
        title = '🦖 Noxian Basilisk & Rift Herald Siege';
        hazard = 'Void Resonance: The earth splits with purple fissures; DC 13 Con save or movement reduced to 10 ft.';
        hook = 'Armored Noxian Basilisks and a Void-touched Rift Herald have cornered a caravan against Shuriman ruins.';
        weather = 'Choking sand & Void-static squall.';
        monsterList = [
          { name: 'Noxian War-Basilisk', count: 2, cr: '5', hp: 92, ac: 16 },
          { name: 'Rift Herald', count: 1, cr: '10', hp: 180, ac: 17 },
        ];
      }
    } else if (encounterBiome === 'volcanic') {
      if (encounterDifficulty === 'moderate') {
        title = '🌋 Zaun Chem-Vent & Gromp Ambush';
        hazard = 'Chemtech Smog: Disadvantage on Perception checks that rely on sight or smell.';
        hook = 'Rogue Zaunite Sump-Scrappers have baited a volatile Gromp near a ruptured chem-pipeline.';
        weather = 'Glowing emerald haze and warm vents.';
        monsterList = [
          { name: 'Zaun Chem-Scrapper', count: 2, cr: '2', hp: 36, ac: 13 },
          { name: 'Venomous Gromp', count: 1, cr: '4', hp: 82, ac: 14 },
        ];
      } else if (encounterDifficulty === 'challenging') {
        title = '🔥 Infernal Drake Brood Strike';
        hazard = 'Cinder Vent Geysers: Initiative 20 erupts 3d6 fire damage to random 10 ft radius.';
        hook = 'An Infernal Drake is scorching a Noxian frontier trail, flanked by prowling fire-touched hounds.';
        weather = 'Intense heatwave (DC 11 Con save against dehydration).';
        monsterList = [
          { name: 'Infernal Drake', count: 1, cr: '7', hp: 135, ac: 17 },
          { name: 'Crimson Raptor', count: 2, cr: '2', hp: 45, ac: 13 },
        ];
      } else {
        title = '🐉 Wrath of Baron Nashor';
        hazard = 'Corrosive Void Acid: Acid pools erupt across the pit; DC 14 Dex save or take 3d6 acid damage.';
        hook = 'Baron Nashor has burst through the fractured Void Rift, challenging every champion in sight.';
        weather = 'Violet Void lightning and roaring tremors.';
        monsterList = [
          { name: 'Baron Nashor', count: 1, cr: '18', hp: 290, ac: 19 },
          { name: 'Voidling Swarm', count: 2, cr: '4', hp: 65, ac: 14 },
        ];
      }
    } else {
      // cult
      if (encounterDifficulty === 'moderate') {
        title = '🕯️ Shadow Isles Black Mist Incursion';
        hazard = 'Harrowing Fog: Casting 1st+ level spells requires DC 11 Concentration check.';
        hook = 'Black Mist cultists are corrupting a stolen shipment of Piltover Hextech scrolls.';
        weather = 'Unnatural twilight and creeping teal mist.';
        monsterList = [
          { name: 'Shadow Isles Mistwraith', count: 2, cr: '3', hp: 48, ac: 13 },
          { name: 'Voidling', count: 2, cr: '2', hp: 38, ac: 12 },
        ];
      } else if (encounterDifficulty === 'challenging') {
        title = '🩸 Noxian Crimson Circle Hemomancy Rite';
        hazard = 'Blood-Siphon Dread: Wisdom save DC 13 or frightened by Vladimir’s crimson wards for 1 minute.';
        hook = 'Aristocratic Crimson Circle hemomancers have lured travelers into an Immortal Bastion catacomb to fuel a forbidden blood ritual.';
        weather = 'Crimson-tinted twilight impenetrable by normal torches beyond 15 ft.';
        monsterList = [
          { name: 'Crimson Circle Hemomancer', count: 2, cr: '5', hp: 82, ac: 15 },
          { name: 'Sion’s Grey-Legion Thrall', count: 2, cr: '2', hp: 44, ac: 12 },
        ];
      } else {
        title = '💀 Harrowing Requiem of the Shadow Isles';
        hazard = 'Black Mist Ruination: At the start of their turn, living creatures within 20 ft take 1d6 necrotic damage.';
        hook = 'A Shadow Isles Mist-Reaper is channeling Karthus’s Requiem through a cracked Helian soul-lantern as Iron Order wraiths converge.';
        weather = 'Emerald Harrowing fog and howling spectral wails.';
        monsterList = [
          { name: 'Shadow Isles Mist-Reaper', count: 1, cr: '9', hp: 132, ac: 16 },
          { name: 'Hecarim’s Iron-Order Rider', count: 2, cr: '5', hp: 88, ac: 16 },
          { name: 'Icathian Void Cultist', count: 2, cr: '3', hp: 48, ac: 13 },
        ];
      }
    }

    setGeneratedEncounter({
      title,
      biome: encounterBiome,
      difficulty: encounterDifficulty,
      monsters: monsterList,
      environmentHazard: hazard,
      tacticalHook: hook,
      weather,
    });
    showToast(`⚔️ Encounter generated: ${title}`);
  };

  const handleSendEncounterToInitiative = async () => {
    if (!generatedEncounter) return;

    const currentInitiative = campaign.initiative || [];
    const newCombatants: Array<{ id: string; name: string; init: number; hp: number; maxHp: number }> = [];

    generatedEncounter.monsters.forEach(m => {
      for (let i = 1; i <= m.count; i++) {
        const roll = Math.floor(Math.random() * 20) + 1 + 2; // d20 + +2 dex mod
        const suffix = m.count > 1 ? ` #${i}` : '';
        newCombatants.push({
          id: `enc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          name: `${m.name}${suffix}`,
          init: roll,
          hp: m.hp,
          maxHp: m.hp,
        });
      }
    });

    const updated = [...currentInitiative, ...newCombatants];
    await saveCampaign({ initiative: updated });
    showToast(`Added ${newCombatants.length} combatants to Initiative Tracker!`);
    setActiveDMTab('initiative');
  };

  const handleExportBackup = () => {
    const stateSnapshot = {
      campaign,
      monsters,
      exportDate: new Date().toISOString(),
    };
    const jsonStr = JSON.stringify(stateSnapshot, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `runeterra-campaign-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Campaign backup exported');
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.campaign) {
          await saveCampaign(data.campaign);
          showToast('Campaign restored successfully!');
        }
      } catch {
        showToast('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 animate-fade-in" id="section-dm">
      <div className="flex items-center gap-2 mb-2">
        <Shield className="w-6 h-6 text-[var(--gold-bright)]" />
        <h2 className="font-display font-bold text-xl text-[var(--gold-bright)]">
          Dungeon Master Screen
        </h2>
      </div>

      {/* DM Subtabs */}
      <div className="flex gap-2 border-b border-[var(--line)] pb-2 overflow-x-auto">
        {dmTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeDMTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveDMTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-display transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--gold)] text-[var(--ink)] font-bold'
                  : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] hover:text-[var(--parchment)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* LIVE EVENTS, HEXTECH PUZZLES & SENTIENT WEAPON WHISPERS */}
      {activeDMTab === 'coop_moderation' && (
        <CoopAdminConsole
          adminLabel={user?.displayName || 'Dungeon Master'}
          canWriteCloudAdmin={isGoogleAdmin}
          onRequireGoogleAdmin={loginWithGoogle}
          onToast={showToast}
        />
      )}

      {activeDMTab === 'live_events' && <DMLiveEventsTab />}

      {/* ADMIN ARMORY & FULL ITEM GRANTER */}
      {activeDMTab === 'armory_grant' && (
        <DMAdminArmoryTab />
      )}

      {/* SCRIPTORIUM & TOME WRITER */}
      {activeDMTab === 'scriptorium' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#09090b] border border-[#27272a] rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 text-xl shadow-inner">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base text-zinc-100">
                  Scriptorium & World Tome Archive ({books?.length || 0} Volumes)
                </h3>
                <p className="text-xs text-zinc-400">
                  Write, bind, and manage multi-page open-world books (up to 150 pages). Books automatically appear in Town Markets, character inventories, and loot chests.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingBook(null);
                setWritingBook(true);
              }}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-600/30 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Write New World Book</span>
            </button>
          </div>

          {(books || []).length === 0 ? (
            <div className="p-8 rounded-xl bg-[#18181b] border border-[#27272a] text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto text-2xl shadow-inner">
                📖
              </div>
              <h3 className="font-serif font-bold text-base text-zinc-100">Scriptorium Archives Empty</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
                All AI-created books have been cleared. As an Administrator, only you can write, upload custom cover art, and publish up to 150-page manuscripts into the realm.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBook(null);
                    setWritingBook(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Write First World Book</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(books || []).map((b) => {
                const pageCount = b.pages?.length || (b.content ? Math.max(1, Math.ceil(b.content.split(/\s+/).length / 200)) : 1);
                const coverStyle = b.coverStyle || 'leather';
                const coverBorder = 
                  coverStyle === 'dragonhide' ? 'border-red-900/60 bg-gradient-to-br from-red-950/40 to-zinc-950' :
                  coverStyle === 'arcane' ? 'border-indigo-800/60 bg-gradient-to-br from-indigo-950/40 to-zinc-950' :
                  coverStyle === 'ironbound' ? 'border-zinc-600/60 bg-gradient-to-br from-zinc-800/40 to-zinc-950' :
                  coverStyle === 'velvet' ? 'border-emerald-900/60 bg-gradient-to-br from-emerald-950/40 to-zinc-950' :
                  coverStyle === 'bone' ? 'border-zinc-400/50 bg-gradient-to-br from-zinc-900 to-zinc-950' :
                  coverStyle === 'ancient' ? 'border-amber-800/60 bg-gradient-to-br from-amber-950/40 to-zinc-950' :
                  'border-[#3f2010] bg-gradient-to-br from-[#241208]/60 to-zinc-950';

                return (
                  <div
                    key={b.id}
                    className={`border rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all hover:border-amber-500/60 shadow-lg ${coverBorder}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-lg bg-black/60 border border-amber-500/40 flex items-center justify-center text-xl shrink-0 shadow-inner overflow-hidden">
                            {b.coverImage ? (
                              <img src={b.coverImage} alt="Cover" className="w-full h-full object-cover rounded-lg" />
                            ) : (
                              b.coverEmblem || '📖'
                            )}
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold block">
                              {b.category || 'Tome & Lore'}
                            </span>
                            <h4 className="font-serif font-bold text-sm text-zinc-100 line-clamp-1">
                              {b.name}
                            </h4>
                          </div>
                        </div>

                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 border border-zinc-700 text-zinc-300 shrink-0">
                          🪙 {b.costGold || 25} GP
                        </span>
                      </div>

                      {b.subtitle && (
                        <p className="font-serif italic text-xs text-amber-200/80 line-clamp-1">
                          {b.subtitle}
                        </p>
                      )}

                      <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {b.description || b.content}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-zinc-400 pt-1">
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                          📄 {pageCount} {pageCount === 1 ? 'Page' : 'Pages'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 truncate max-w-[150px]">
                          📍 {b.locationFound || 'Open World'}
                        </span>
                        <span className="text-zinc-500 italic truncate">
                          By {b.author || 'Anonymous'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => setReadingBook(b)}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-amber-600/20 hover:bg-amber-600/40 text-amber-200 border border-amber-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingBook(b);
                          setWritingBook(true);
                        }}
                        className="py-1.5 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs transition-colors cursor-pointer"
                        title="Edit manuscript"
                      >
                        ✏️ Edit
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm(`Remove volume "${b.name}" from world archives?`)) {
                            await deleteCompendiumItem('books', b.id);
                            showToast(`Removed "${b.name}" from world lore.`);
                          }
                        }}
                        className="py-1.5 px-2 rounded-lg bg-zinc-850 hover:bg-rose-950 text-rose-400 border border-zinc-800 hover:border-rose-700 text-xs transition-colors cursor-pointer"
                        title="Delete volume"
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

      {/* BESTIARY */}
      {activeDMTab === 'bestiary' && (
        <CompendiumTab kind="monsters" />
      )}

      {/* INITIATIVE TRACKER */}
      {activeDMTab === 'initiative' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-base text-[var(--gold-bright)]">Initiative Order</h3>
            <button
              onClick={() => setShowAddInitModal(true)}
              className="btn solid text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Combatant
            </button>
          </div>

          <div className="space-y-2">
            {((campaign.initiative || []).slice().sort((a, b) => b.init - a.init)).map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap justify-between items-center p-3 bg-[var(--bg-elev-2)] border border-[var(--line)] rounded text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[var(--gold-bright)] text-sm w-8 text-center bg-[var(--bg)] py-1 rounded">
                    {c.init}
                  </span>
                  <span className="font-display font-bold text-[var(--parchment)]">{c.name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAdjustHp(c.id, -1)}
                    className="w-6 h-6 border border-[var(--line)] rounded flex items-center justify-center font-bold hover:bg-[var(--gold)] hover:text-black"
                  >
                    −
                  </button>
                  <span className="font-mono text-xs w-16 text-center">
                    {c.hp} / {c.maxHp} HP
                  </span>
                  <button
                    onClick={() => handleAdjustHp(c.id, 1)}
                    className="w-6 h-6 border border-[var(--line)] rounded flex items-center justify-center font-bold hover:bg-[var(--gold)] hover:text-black"
                  >
                    +
                  </button>
                  <button
                    onClick={() => handleRemoveInitiative(c.id)}
                    className="text-[var(--ember-bright)] hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WILDLIFE & ENCOUNTER GENERATOR */}
      {activeDMTab === 'encounters' && (
        <div className="space-y-4">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/80 rounded-lg p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-start border-b border-[var(--line)] pb-3 flex-wrap gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
                  <Swords className="w-5 h-5 text-[var(--gold)]" />
                  <span>Wilderness, Ocean & Sky Encounter Generator</span>
                </h3>
                <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  Roll tactical combat &amp; wildlife encounters tailored to Runeterra's land, sky, Void, and ocean habitats.
                </p>
              </div>
            </div>

            {/* Selector Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Biome Selection */}
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1.5 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[var(--gold)]" />
                  <span>Select Habitat / Biome</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {[
                    { id: 'ocean', label: '🌊 Bilgewater & Serpent Seas', desc: 'Razorfins, Jaull-Fish, Ocean Drakes' },
                    { id: 'sky', label: '🦅 Mount Targon & High Skies', desc: 'Silverwings, Cloud Drakes, Elder Dragon' },
                    { id: 'land', label: '🌲 Ixtal, Freljord & Rift Wilds', desc: 'Raptors, Krugs, Ice Trolls, Rift Herald' },
                    { id: 'volcanic', label: '🌋 Zaun Sump & Baron Pit', desc: 'Gromps, Infernal Drakes, Baron Nashor' },
                    { id: 'cult', label: '🕯️ Shadow Isles & Black Rose', desc: 'Mistwraiths, Hemomancers, Void Cults' },
                  ].map(b => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setEncounterBiome(b.id as any)}
                      className={`p-2 rounded text-left border transition-all ${
                        encounterBiome === b.id
                          ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold shadow-sm'
                          : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)]'
                      }`}
                    >
                      <div className="text-xs">{b.label}</div>
                      <div className="text-[10px] opacity-75 font-mono">{b.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Selection & Roll Button */}
              <div className="flex flex-col justify-between space-y-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1.5">
                    Threat / Difficulty Level
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'moderate', label: 'Moderate', desc: 'CR 1-4' },
                      { id: 'challenging', label: 'Challenging', desc: 'CR 4-7' },
                      { id: 'deadly', label: 'Deadly / Boss', desc: 'CR 8+' },
                    ].map(d => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setEncounterDifficulty(d.id as any)}
                        className={`p-2 rounded text-center border text-xs transition-all ${
                          encounterDifficulty === d.id
                            ? 'bg-[var(--gold)]/25 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-[var(--parchment)]'
                        }`}
                      >
                        <div>{d.label}</div>
                        <div className="text-[10px] font-mono opacity-80">{d.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateEncounter}
                  className="w-full py-3 bg-gradient-to-r from-[var(--gold)] via-[var(--gold-bright)] to-[var(--gold)] text-black font-display font-bold uppercase tracking-wider text-xs sm:text-sm rounded shadow-lg hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  <Swords className="w-4 h-4" />
                  <span>Roll Tactical Encounter</span>
                </button>
              </div>
            </div>

            {/* Generated Encounter Card */}
            {generatedEncounter && (
              <div className="mt-4 pt-4 border-t border-[var(--line)] space-y-4 animate-in fade-in duration-200">
                <div className="flex flex-wrap justify-between items-center gap-2 bg-[var(--bg)] p-3.5 rounded-lg border border-[var(--gold)]/40">
                  <div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--gold)]/15 text-[var(--gold-bright)] border border-[var(--gold)]/30 mr-2">
                      {generatedEncounter.difficulty}
                    </span>
                    <h4 className="font-display font-bold text-base sm:text-lg text-[var(--gold-bright)] inline">
                      {generatedEncounter.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendEncounterToInitiative}
                    className="btn solid text-xs py-1.5 px-3 flex items-center gap-1.5 shadow-md"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Send to Initiative Tracker</span>
                  </button>
                </div>

                {/* Weather & Hazard Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-xs space-y-1">
                    <div className="font-mono text-[10px] text-[var(--gold)] uppercase font-semibold flex items-center gap-1">
                      <span>Atmospheric Weather</span>
                    </div>
                    <p className="text-[var(--parchment)]">{generatedEncounter.weather}</p>
                  </div>
                  <div className="p-3 bg-[var(--bg-elev)] border border-amber-500/30 rounded text-xs space-y-1">
                    <div className="font-mono text-[10px] text-amber-400 uppercase font-semibold flex items-center gap-1">
                      <span>⚠️ Environmental Hazard / Complication</span>
                    </div>
                    <p className="text-[var(--parchment)]">{generatedEncounter.environmentHazard}</p>
                  </div>
                </div>

                {/* Monster Combatants List */}
                <div>
                  <div className="text-xs font-mono uppercase text-[var(--parchment-dim)] mb-2 flex items-center gap-1.5">
                    <span>Creatures Encountered:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {generatedEncounter.monsters.map((m, idx) => (
                      <div key={idx} className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg flex items-center justify-between">
                        <div>
                          <div className="font-display font-bold text-sm text-[var(--parchment)]">
                            {m.count > 1 ? `${m.count}x ` : ''}{m.name}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--gold)]">
                            CR {m.cr} &middot; AC {m.ac}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="px-2 py-1 bg-rose-950/60 border border-rose-600/40 text-rose-300 font-mono text-xs rounded">
                            {m.hp} HP
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* DM Tactical Hook */}
                <div className="p-3.5 bg-[var(--gold)]/10 border border-[var(--gold)]/40 rounded-lg text-xs space-y-1">
                  <div className="font-mono text-[10px] text-[var(--gold-bright)] uppercase font-bold flex items-center gap-1">
                    <span>🎯 Tactical Hook & Scenario Seed</span>
                  </div>
                  <p className="text-[var(--parchment)] leading-relaxed italic">
                    "{generatedEncounter.tacticalHook}"
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RANDOM LOOT & TREASURE CHEST GENERATOR */}
      {activeDMTab === 'loot' && (
        <div className="space-y-4">
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/80 rounded-lg p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-3">
              <div>
                <h3 className="font-display font-bold text-base text-[var(--gold-bright)] flex items-center gap-2">
                  <Gift className="w-5 h-5 text-[var(--gold)] animate-bounce" />
                  <span>Random Loot & Treasure Chest Generator</span>
                </h3>
                <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
                  Generate instant hoard drops including Hex Crystals 💎 (Superior Arcane Currency), Gold Gears, Forge Materials, &amp; Iconic League Items.
                </p>
              </div>
            </div>

            {/* Hoard Tier Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setLootTier('minor')}
                className={`p-3 rounded border text-left text-xs transition-all ${
                  lootTier === 'minor'
                    ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                }`}
              >
                <div className="font-display text-sm">🥉 Minor Cache</div>
                <div className="text-[10px] font-mono opacity-80 mt-1">CR 0 - 4 Dungeon</div>
              </button>

              <button
                type="button"
                onClick={() => setLootTier('major')}
                className={`p-3 rounded border text-left text-xs transition-all ${
                  lootTier === 'major'
                    ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                }`}
              >
                <div className="font-display text-sm">🥈 Imperial Vault</div>
                <div className="text-[10px] font-mono opacity-80 mt-1">CR 5 - 10 Treasury</div>
              </button>

              <button
                type="button"
                onClick={() => setLootTier('legendary')}
                className={`p-3 rounded border text-left text-xs transition-all ${
                  lootTier === 'legendary'
                    ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                }`}
              >
                <div className="font-display text-sm">🥇 Elder Drake &amp; Baron Hoard</div>
                <div className="text-[10px] font-mono opacity-80 mt-1">CR 11 - 20 Hoard</div>
              </button>

              <button
                type="button"
                onClick={() => setLootTier('harvest')}
                className={`p-3 rounded border text-left text-xs transition-all ${
                  lootTier === 'harvest'
                    ? 'bg-[var(--gold)]/20 border-[var(--gold)] text-[var(--gold-bright)] font-bold'
                    : 'bg-[var(--bg)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                }`}
              >
                <div className="font-display text-sm">👾 Monster Trophy</div>
                <div className="text-[10px] font-mono opacity-80 mt-1">Boss Harvest Drop</div>
              </button>
            </div>

            <button
              type="button"
              onClick={handleGenerateLoot}
              className="btn solid w-full py-3 text-sm flex items-center justify-center gap-2 font-display uppercase tracking-wider"
            >
              <Sparkles className="w-4 h-4" />
              <span>Roll & Generate Treasure Chest</span>
            </button>

            {/* Generated Loot Display */}
            {generatedLoot && (
              <div className="bg-[var(--bg)] border-2 border-[var(--gold)] rounded-lg p-4 space-y-4 animate-fade-in shadow-2xl">
                <div className="flex justify-between items-start border-b border-[var(--line)] pb-2">
                  <div>
                    <h4 className="font-display font-bold text-base text-[var(--gold-bright)]">
                      {generatedLoot.title}
                    </h4>
                    <p className="text-xs text-[var(--parchment-dim)] italic">
                      {generatedLoot.description}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono px-2.5 py-1 bg-[var(--gold)]/20 border border-[var(--gold)] rounded text-[var(--gold-bright)]">
                    Ready to Award
                  </span>
                </div>

                {/* Coin breakdown with Superior Currency Hex Crystals emphasized */}
                <div>
                  <div className="text-xs font-mono text-[var(--parchment-dim)] uppercase mb-2">
                    Coins &amp; Currencies Found:
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 bg-cyan-950/40 border border-cyan-500/60 rounded text-center">
                      <div className="font-display font-bold text-lg text-cyan-300">
                        💎 {generatedLoot.hexCrystals}
                      </div>
                      <div className="text-[9px] font-mono text-cyan-300 uppercase">
                        Hex Crystals (Superior)
                      </div>
                    </div>

                    <div className="p-2.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-center">
                      <div className="font-display font-bold text-lg text-[var(--gold-bright)]">
                        ⚙️ {generatedLoot.goldGears}
                      </div>
                      <div className="text-[9px] font-mono text-[var(--parchment-dim)] uppercase">
                        Gold Gears
                      </div>
                    </div>

                    {generatedLoot.silverSerpents > 0 && (
                      <div className="p-2.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-center">
                        <div className="font-display font-bold text-lg text-[var(--parchment)]">
                          🐍 {generatedLoot.silverSerpents}
                        </div>
                        <div className="text-[9px] font-mono text-[var(--parchment-dim)] uppercase">
                          Silver Serpents
                        </div>
                      </div>
                    )}

                    {generatedLoot.noxianMarks > 0 && (
                      <div className="p-2.5 bg-[var(--bg-elev)] border border-[var(--line)] rounded text-center">
                        <div className="font-display font-bold text-lg text-rose-400">
                          ⚔️ {generatedLoot.noxianMarks}
                        </div>
                        <div className="text-[9px] font-mono text-[var(--parchment-dim)] uppercase">
                          Noxian Marks
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Forged Runic Materials */}
                {generatedLoot.materials.length > 0 && (
                  <div>
                    <div className="text-xs font-mono text-[var(--parchment-dim)] uppercase mb-1.5 flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-[var(--gold)]" />
                      <span>Runic Forge Materials Harvested:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {generatedLoot.materials.map((m, idx) => (
                        <span key={idx} className="px-3 py-1.5 bg-[var(--gold)]/10 border border-[var(--gold)]/60 text-xs text-[var(--gold-bright)] rounded flex items-center gap-1.5">
                          <span>⚒️</span>
                          <span>{m}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Magic Armaments & Items */}
                {generatedLoot.items.length > 0 && (
                  <div>
                    <div className="text-xs font-mono text-[var(--parchment-dim)] uppercase mb-1.5 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[var(--gold)]" />
                      <span>Forged Magic Items & Artifacts:</span>
                    </div>
                    <div className="space-y-1">
                      {generatedLoot.items.map((it, idx) => (
                        <div key={idx} className="p-2 bg-[var(--bg-elev)] border border-[var(--line)] text-xs text-[var(--parchment)] rounded flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-[var(--gold-bright)] shrink-0" />
                          <span>{it}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Award Actions Bar */}
                <div className="pt-2 border-t border-[var(--line)] space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2 items-center">
                    <select
                      value={awardRecipientId}
                      onChange={(e) => setAwardRecipientId(e.target.value)}
                      className="w-full sm:w-auto flex-1 bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-2.5 rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                    >
                      <option value="">-- Choose Character Recipient --</option>
                      {characters.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.className} Lv {c.level})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleAwardToCharacter}
                      className="btn solid text-xs py-2.5 px-4 w-full sm:w-auto flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Award className="w-4 h-4" />
                      <span>Award Entire Hoard to Character</span>
                    </button>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleDistributeToParty}
                      className="btn text-xs py-2 px-3 flex items-center gap-1.5 border-[var(--line)]"
                    >
                      <Coins className="w-3.5 h-3.5 text-[var(--gold)]" />
                      <span>Split Coins Equally to All Party Members</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ESTATES & LAND REGISTRY (DM ADMIN) */}
      {activeDMTab === 'estates' && (
        <DMEstatesTab />
      )}

      {/* COURIER & POST OFFICE (DM ADMIN) */}
      {activeDMTab === 'courier' && (
        <DMMailOfficeTab />
      )}

      {/* DM NOTES */}
      {activeDMTab === 'notes' && (
        <div className="space-y-3">
          <h3 className="font-display text-base text-[var(--gold-bright)]">DM Secret Notes & Spoilers</h3>
          <textarea
            value={campaign.dmNotes || ''}
            onChange={(e) => saveCampaign({ dmNotes: e.target.value })}
            rows={12}
            placeholder="Record secret plot hooks, trap mechanics, villain motives, and loot tables..."
            className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-4 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
      )}

      {/* BACKUP & EXPORT */}
      {activeDMTab === 'backup' && (
        <div className="space-y-4 bg-[var(--bg-elev-2)] border border-[var(--line)] p-5 rounded-lg">
          <h3 className="font-display text-base text-[var(--gold-bright)]">Campaign Data Snapshot</h3>
          <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
            Export a full JSON snapshot of your campaign data to save offline or transfer across devices.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={handleExportBackup}
              className="btn solid text-xs py-2.5 px-4 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export Full Campaign JSON</span>
            </button>

            <label className="btn text-xs py-2.5 px-4 flex items-center justify-center gap-2 cursor-pointer border-[var(--line)]">
              <Upload className="w-4 h-4" />
              <span>Restore Campaign File</span>
              <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
            </label>
          </div>
        </div>
      )}

      {/* Add Initiative Modal Portal */}
      {showAddInitModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddInitModal(false);
          }}
        >
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] text-[var(--parchment)] p-6 rounded-lg max-w-sm w-full space-y-3 shadow-2xl relative">
            <button 
              type="button"
              onClick={() => setShowAddInitModal(false)} 
              className="absolute top-4 right-4 text-[var(--parchment-dim)] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-lg text-[var(--gold-bright)]">Add Combatant to Order</h3>

            <form onSubmit={handleAddInitiative} className="space-y-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Name</label>
                <input
                  type="text"
                  value={initName}
                  onChange={(e) => setInitName(e.target.value)}
                  placeholder="e.g. Noxian Legionnaire or Voidling"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Initiative</label>
                  <input
                    type="number"
                    value={initValue}
                    onChange={(e) => setInitValue(Number(e.target.value) || 0)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] text-center focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">Max HP</label>
                  <input
                    type="number"
                    value={initHp}
                    onChange={(e) => setInitHp(Number(e.target.value) || 1)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-xs text-[var(--parchment)] text-center focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>
              </div>

              <button type="submit" className="btn solid text-xs py-2 w-full">Add Combatant</button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Animated Morrowind-Style Book Reader Modal */}
      {readingBook && (
        <AnimatedBookReaderModal
          book={readingBook}
          onClose={() => setReadingBook(null)}
        />
      )}

      {/* Admin Book Writer Scriptorium Modal */}
      {writingBook && (
        <AdminBookWriterModal
          editingBook={editingBook}
          onClose={() => {
            setWritingBook(false);
            setEditingBook(null);
          }}
        />
      )}
    </div>
  );
};
