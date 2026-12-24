import {
  SoloAuthorableScene,
  SoloRegionId,
  SoloStoryProgress,
  StatScores,
} from '../types';
import type { SoloEnemyTemplate } from './soloStoryData';

// =============================================================================
// 10-CHAPTER CAMPAIGN STRUCTURE ("THE IRON RETURN")
// =============================================================================

export interface SoloChapterInfo {
  chapter: number;
  title: string;
  regionId: SoloRegionId;
  summary: string;
}

export const SOLO_TEN_CHAPTERS: SoloChapterInfo[] = [
  {
    chapter: 1,
    title: 'Prologue · The Iron Pulse',
    regionId: 'piltover',
    summary: 'Uncover the five corrupted Runestones beneath Piltover Academy with High Archivist Seren.',
  },
  {
    chapter: 2,
    title: 'Sump & Sparks',
    regionId: 'zaun',
    summary: 'Team up with Nyx "Sparks" Krell in Zaun’s fissures to shatter the Chem-Soul Anchor and expose Sump smugglers.',
  },
  {
    chapter: 3,
    title: 'Salt & Leviathan Bones',
    regionId: 'bilgewater',
    summary: 'Sail beside Captain Maren Blacktide to break the Drowned Iron Anchor and quell the dockside mutiny.',
  },
  {
    chapter: 4,
    title: 'The Petricite Oath',
    regionId: 'demacia',
    summary: 'Earn Commander Aldric Crownguard’s trust, cleanse the Whispering Shrine, and rally the Demacian Vanguard.',
  },
  {
    chapter: 5,
    title: 'Glacier of Broken Chains',
    regionId: 'freljord',
    summary: 'Consult Hearth-Seer Torvald in the howling snows to shatter the Frost-Forged Anchor and claim Ornn’s blessing.',
  },
  {
    chapter: 6,
    title: 'Whispers Beneath the Blossom',
    regionId: 'ionia',
    summary: 'Walk the Spirit Veil with Elder Shiori to sever the Spirit-Torn Anchor and restore the Kinkou lanterns.',
  },
  {
    chapter: 7,
    title: 'Lanterns in the Black Mist',
    regionId: 'shadow_isles',
    summary: 'Fight through Helia’s ruins beside Sentinel Kaelen to break the fifth and final Black Mist Anchor.',
  },
  {
    chapter: 8,
    title: 'The War Council of Piltover',
    regionId: 'piltover',
    summary: 'Convene your recruited allies from across Runeterra, decipher Mordekaiser’s mortal name, and forge the battle plan.',
  },
  {
    chapter: 9,
    title: 'The Siege Road to Noxus',
    regionId: 'noxus',
    summary: 'Parley with Pale Envoy Velia of the Black Rose and crush Mordekaiser’s vanguard lieutenant before the Bastion gates.',
  },
  {
    chapter: 10,
    title: 'The Iron Citadel Finale',
    regionId: 'noxus',
    summary: 'Lead your united allies into the Immortal Bastion to shatter Vornak, Aspect of the Iron Revenant.',
  },
];

// =============================================================================
// NPC BOND TIER SYSTEM (STRANGER -> ALLY -> TRUSTED -> SWORN COMPANION)
// =============================================================================

export interface NpcBondTier {
  label: 'Distrustful' | 'Stranger' | 'Acquaintance' | 'Trusted' | 'Bonded Ally' | 'Sworn Companion';
  tierIndex: number; // -1 to 4
  colorClass: string;
  barPct: number;
  nextThreshold: number | null;
}

export function getNpcBondTier(score: number): NpcBondTier {
  const clamped = Math.max(-4, Math.min(8, score || 0));
  if (clamped >= 8) {
    return {
      label: 'Sworn Companion',
      tierIndex: 4,
      colorClass: 'text-[#facc15]',
      barPct: 100,
      nextThreshold: null,
    };
  }
  if (clamped >= 5) {
    return {
      label: 'Bonded Ally',
      tierIndex: 3,
      colorClass: 'text-[#0ac8b9]',
      barPct: 68 + Math.round(((clamped - 5) / 3) * 30),
      nextThreshold: 8,
    };
  }
  if (clamped >= 3) {
    return {
      label: 'Trusted',
      tierIndex: 2,
      colorClass: 'text-emerald-300',
      barPct: 45 + (clamped - 3) * 11,
      nextThreshold: 5,
    };
  }
  if (clamped >= 1) {
    return {
      label: 'Acquaintance',
      tierIndex: 1,
      colorClass: 'text-sky-300',
      barPct: 22 + (clamped - 1) * 11,
      nextThreshold: 3,
    };
  }
  if (clamped <= -2) {
    return {
      label: 'Distrustful',
      tierIndex: -1,
      colorClass: 'text-rose-400',
      barPct: 6,
      nextThreshold: 0,
    };
  }
  return {
    label: 'Stranger',
    tierIndex: 0,
    colorClass: 'text-[#a0b0c8]',
    barPct: Math.max(10, (clamped + 2) * 8),
    nextThreshold: 1,
  };
}

// =============================================================================
// WAR READINESS & RECRUITABLE ALLY ROSTER (MATTERS IN CHAPTER 10 FINALE!)
// =============================================================================

export interface SoloAllyDef {
  npcId: string;
  name: string;
  factionName: string;
  regionId: SoloRegionId;
  recruitFlag: string;
  warPower: number;
  loyaltyQuestId: string;
  loyaltyQuestTitle: string;
  loyaltySceneId: string;
  finaleAssistName: string;
  finaleAssistDesc: string;
  finaleAssistKind: 'damage' | 'true_damage' | 'stun_burst' | 'heal' | 'shield';
  finaleDice: string;
  finaleQuote: string;
}

export const SOLO_ALLY_ROSTER: SoloAllyDef[] = [
  {
    npcId: 'archivist_seren',
    name: 'High Archivist Seren Valen',
    factionName: 'Piltover Academy Relay Corps',
    regionId: 'piltover',
    recruitFlag: 'ally_piltover_recruited',
    warPower: 14,
    loyaltyQuestId: 'sq_piltover_vaults',
    loyaltyQuestTitle: 'The Whispering Astrolabe Cipher',
    loyaltySceneId: 'piltover_sidequest_vault',
    finaleAssistName: 'Hextech Resonance Beam',
    finaleAssistDesc: 'Fires a calibrated Academy hex-lance that disrupts spectral armor (2d6+2 Hextech damage).',
    finaleAssistKind: 'damage',
    finaleDice: '2d6+2',
    finaleQuote: '“My relays are locked onto the Bastion’s ley-spire—fire on my mark!”',
  },
  {
    npcId: 'courier_nyx',
    name: 'Nyx "Sparks" Krell',
    factionName: 'Zaun Firelight Runners',
    regionId: 'zaun',
    recruitFlag: 'ally_zaun_recruited',
    warPower: 14,
    loyaltyQuestId: 'sq_zaun_smugglers',
    loyaltyQuestTitle: 'Sump 9 Smuggler Ring (Nyx’s Brother)',
    loyaltySceneId: 'zaun_sidequest_smugglers',
    finaleAssistName: 'Firelight Flash-Chem Barrage',
    finaleAssistDesc: 'Nyx’s hover-crew dives through the smoke, stunning the boss and dealing 2d8+4 chem damage!',
    finaleAssistKind: 'stun_burst',
    finaleDice: '2d8+4',
    finaleQuote: '“Hold your breath, shiny! Firelights just dropped a gift down his iron collar!”',
  },
  {
    npcId: 'captain_maren',
    name: 'Captain Maren Blacktide',
    factionName: 'Bilgewater Free Fleet',
    regionId: 'bilgewater',
    recruitFlag: 'ally_bilgewater_recruited',
    warPower: 15,
    loyaltyQuestId: 'sq_bilgewater_mutiny',
    loyaltyQuestTitle: 'The Ghost-Hulk Mutiny',
    loyaltySceneId: 'bilgewater_sidequest_mutiny',
    finaleAssistName: 'Iron Wake Broadside Salvo',
    finaleAssistDesc: 'Unleashes harpoon-chain mortar fire across the courtyard for massive 3d8+6 damage!',
    finaleAssistKind: 'damage',
    finaleDice: '3d8+6',
    finaleQuote: '“Harpoons away, lads! Let’s see how that tin-can floats with six iron anchors in his gut!”',
  },
  {
    npcId: 'commander_aldric',
    name: 'Commander Aldric Crownguard',
    factionName: 'Demacian Petricite Vanguard',
    regionId: 'demacia',
    recruitFlag: 'ally_demacia_recruited',
    warPower: 15,
    loyaltyQuestId: 'sq_demacia_shrine',
    loyaltyQuestTitle: 'The Whispering Petricite Shrine',
    loyaltySceneId: 'demacia_sidequest_shrine',
    finaleAssistName: 'Petricite Shield-Wall',
    finaleAssistDesc: 'Aldric’s vanguard locks shields around you, granting +22 Shield and +4 Mana!',
    finaleAssistKind: 'shield',
    finaleDice: '2d6+16',
    finaleQuote: '“For Demacia—and for every living soul on Runeterra! Stand behind our petricite!”',
  },
  {
    npcId: 'shaman_torvald',
    name: 'Hearth-Seer Torvald',
    factionName: 'Avarosan Hearth-Guard',
    regionId: 'freljord',
    recruitFlag: 'ally_freljord_recruited',
    warPower: 14,
    loyaltyQuestId: 'sq_freljord_cairn',
    loyaltyQuestTitle: 'The Frost-Wolf Ancestor Cairn',
    loyaltySceneId: 'freljord_sidequest_cairn',
    finaleAssistName: 'Hearth-Ram’s Living Flame',
    finaleAssistDesc: 'Ornn’s ember warmth surges through you, healing +24 HP and restoring +8 Mana!',
    finaleAssistKind: 'heal',
    finaleDice: '3d6+14',
    finaleQuote: '“Drink deep of the mountain’s warmth, friend. Winter will not claim you tonight!”',
  },
  {
    npcId: 'elder_shiori',
    name: 'Spirit-Weaver Shiori',
    factionName: 'Ionian Kinkou & Spirit Keepers',
    regionId: 'ionia',
    recruitFlag: 'ally_ionia_recruited',
    warPower: 14,
    loyaltyQuestId: 'sq_ionia_lanterns',
    loyaltyQuestTitle: 'The Severed Spirit Lanterns',
    loyaltySceneId: 'ionia_sidequest_lanterns',
    finaleAssistName: 'Spirit-Blossom Severance',
    finaleAssistDesc: 'Cuts the iron soul-tethers for 3d6+5 True Damage and grants +10 Shield.',
    finaleAssistKind: 'true_damage',
    finaleDice: '3d6+5',
    finaleQuote: '“The First Lands remember balance. Your borrowed souls go free, Revenant!”',
  },
  {
    npcId: 'sentinel_kaelen',
    name: 'Sentinel Kaelen',
    factionName: 'Sentinels of Light',
    regionId: 'shadow_isles',
    recruitFlag: 'ally_shadow_recruited',
    warPower: 14,
    loyaltyQuestId: 'sq_shadow_patrol',
    loyaltyQuestTitle: 'The Lost Sentinel Watch',
    loyaltySceneId: 'shadow_sidequest_patrol',
    finaleAssistName: 'Relic-Light Piercing Shot',
    finaleAssistDesc: 'Fires a blinding Helian relic beam for 3d8+5 radiant True Damage!',
    finaleAssistKind: 'true_damage',
    finaleDice: '3d8+5',
    finaleQuote: '“Hold still, tin-king—I’ve been saving this last Helian bolt just for your helm!”',
  },
  {
    npcId: 'envoy_velia',
    name: 'Pale Envoy Velia',
    factionName: 'The Black Rose Pact',
    regionId: 'noxus',
    recruitFlag: 'ally_noxus_recruited',
    warPower: 12,
    loyaltyQuestId: 'sq_noxus_sabotage',
    loyaltyQuestTitle: 'Sabotage the Iron Vanguard',
    loyaltySceneId: 'noxus_ch9_siege_road',
    finaleAssistName: 'Mirage Chains of the Rose',
    finaleAssistDesc: 'Velia’s illusionary sigils bind and stun the Iron Herald while dealing 2d10+4 arcane damage!',
    finaleAssistKind: 'stun_burst',
    finaleDice: '2d10+4',
    finaleQuote: '“Oh darling, did you really think LeBlanc wouldn’t leave a thorn in Mordekaiser’s throne?”',
  },
];

export function getRecruitedAllies(progress: SoloStoryProgress): SoloAllyDef[] {
  // Players MUST work to earn an ally's bond (Trust >= 5) by conversing, completing loyalty quests,
  // and proving they truly remember the NPC's story! If Trust falls below 5 (e.g., failing personal questions), they step back.
  return SOLO_ALLY_ROSTER.filter((ally) => (progress.npcTrust?.[ally.npcId] ?? 0) >= 5);
}

export function computeWarReadiness(progress: SoloStoryProgress): number {
  const recruited = getRecruitedAllies(progress);
  const allyScore = recruited.reduce((sum, a) => sum + a.warPower, 0);
  const runestoneScore = (progress.runestonesCollected?.length || 0) * 6;
  const sideQuestScore = (progress.completedSideQuests?.length || 0) * 5;
  const bonusScore = Number(progress.warReadiness || 0);
  return Math.min(100, Math.round(allyScore + runestoneScore + sideQuestScore + bonusScore));
}

// =============================================================================
// REGIONAL LOCATION HUB DEFINITIONS (ALIVE OPEN-WORLD DISTRICTS)
// =============================================================================

export interface SoloRegionHubConfig {
  regionId: SoloRegionId;
  hubTitle: string;
  districtFlavor: string;
  talkNpcId: string;
  talkSceneId: string;
  exploreSceneId: string;
  sideQuestId: string;
  sideQuestTitle: string;
  sideQuestSceneId: string;
  mainLeadLabel: string;
  mainLeadSceneId: string;
}

export const SOLO_REGION_HUBS: Record<SoloRegionId, SoloRegionHubConfig> = {
  piltover: {
    regionId: 'piltover',
    hubTitle: 'Piltover Brass Promenade & Academy',
    districtFlavor: 'Sun-gates chime overhead as airships dock and scholars whisper about the Iron Pulse.',
    talkNpcId: 'archivist_seren',
    talkSceneId: 'piltover_talk_seren',
    exploreSceneId: 'piltover_explore_clockwork',
    sideQuestId: 'sq_piltover_vaults',
    sideQuestTitle: 'The Whispering Astrolabe Cipher',
    sideQuestSceneId: 'piltover_sidequest_vault',
    mainLeadLabel: 'War Council (Ch. 8)',
    mainLeadSceneId: 'piltover_ch8_war_council',
  },
  zaun: {
    regionId: 'zaun',
    hubTitle: 'Zaun Promenade & Sump 9 Fissures',
    districtFlavor: 'Neon chem-valves hiss while Firelight hoverboards carve glowing arcs through the green mist.',
    talkNpcId: 'courier_nyx',
    talkSceneId: 'zaun_talk_nyx',
    exploreSceneId: 'zaun_explore_bazaar',
    sideQuestId: 'sq_zaun_smugglers',
    sideQuestTitle: 'Sump 9 Smuggler Ring',
    sideQuestSceneId: 'zaun_sidequest_smugglers',
    mainLeadLabel: 'Runestone I Lead',
    mainLeadSceneId: 'zaun_arrival',
  },
  bilgewater: {
    regionId: 'bilgewater',
    hubTitle: 'Slaughter Docks & Dead Man’s Pier',
    districtFlavor: 'Sea-monster cranes creak, salt-soaked captains wager Silver Serpents, and ghost-ships prowl the reef.',
    talkNpcId: 'captain_maren',
    talkSceneId: 'bilgewater_talk_maren',
    exploreSceneId: 'bilgewater_explore_docks',
    sideQuestId: 'sq_bilgewater_mutiny',
    sideQuestTitle: 'The Ghost-Hulk Mutiny',
    sideQuestSceneId: 'bilgewater_sidequest_mutiny',
    mainLeadLabel: 'Runestone II Lead',
    mainLeadSceneId: 'bilgewater_arrival',
  },
  demacia: {
    regionId: 'demacia',
    hubTitle: 'Silvermere Keep & Petricite Cloister',
    districtFlavor: 'White-stone banners snap in clean mountain wind while Vanguard scouts drill for the coming storm.',
    talkNpcId: 'commander_aldric',
    talkSceneId: 'demacia_talk_aldric',
    exploreSceneId: 'demacia_explore_forest',
    sideQuestId: 'sq_demacia_shrine',
    sideQuestTitle: 'The Whispering Petricite Shrine',
    sideQuestSceneId: 'demacia_sidequest_shrine',
    mainLeadLabel: 'Petricite Vanguard Lead',
    mainLeadSceneId: 'demacia_arrival',
  },
  freljord: {
    regionId: 'freljord',
    hubTitle: 'Rime-Hearth Camp & Glacier Cleft',
    districtFlavor: 'Mammoth-bone bonfires crackle against the howling blizzard as Avarosan scouts watch the ice.',
    talkNpcId: 'shaman_torvald',
    talkSceneId: 'freljord_talk_torvald',
    exploreSceneId: 'freljord_explore_glacier',
    sideQuestId: 'sq_freljord_cairn',
    sideQuestTitle: 'The Frost-Wolf Ancestor Cairn',
    sideQuestSceneId: 'freljord_sidequest_cairn',
    mainLeadLabel: 'Runestone III Lead',
    mainLeadSceneId: 'freljord_arrival',
  },
  ionia: {
    regionId: 'ionia',
    hubTitle: 'Navori Spirit Glade & Tea Pavilion',
    districtFlavor: 'Pink blossom petals drift past glowing spirit lanterns while Kinkou bells warn of iron roots.',
    talkNpcId: 'elder_shiori',
    talkSceneId: 'ionia_talk_shiori',
    exploreSceneId: 'ionia_explore_ruins',
    sideQuestId: 'sq_ionia_lanterns',
    sideQuestTitle: 'The Severed Spirit Lanterns',
    sideQuestSceneId: 'ionia_sidequest_lanterns',
    mainLeadLabel: 'Runestone IV Lead',
    mainLeadSceneId: 'ionia_arrival',
  },
  shadow_isles: {
    regionId: 'shadow_isles',
    hubTitle: 'Helia Harbor Ruins & Sentinel Beacon',
    districtFlavor: 'Relic-stone lamps carve a bright sanctuary against the whispering emerald fog of the Black Mist.',
    talkNpcId: 'sentinel_kaelen',
    talkSceneId: 'shadow_talk_kaelen',
    exploreSceneId: 'shadow_explore_vaults',
    sideQuestId: 'sq_shadow_patrol',
    sideQuestTitle: 'The Lost Sentinel Watch',
    sideQuestSceneId: 'shadow_sidequest_patrol',
    mainLeadLabel: 'Runestone V Lead',
    mainLeadSceneId: 'shadow_arrival',
  },
  noxus: {
    regionId: 'noxus',
    hubTitle: 'Immortal Bastion Outer Gate & Siege Road',
    districtFlavor: 'Black iron banners roar over torchlit ramparts as the sky cracks with green Ochnun lightning.',
    talkNpcId: 'envoy_velia',
    talkSceneId: 'noxus_talk_velia',
    exploreSceneId: 'noxus_explore_warroad',
    sideQuestId: 'sq_noxus_sabotage',
    sideQuestTitle: 'Siege Road: Crush Dread-General Kaelor (Ch. 9)',
    sideQuestSceneId: 'noxus_ch9_siege_road',
    mainLeadLabel: 'Chapter 10 Finale',
    mainLeadSceneId: 'noxus_ch10_alliance_rally',
  },
  shurima: {
    regionId: 'shurima',
    hubTitle: 'Sun Disc Plaza & Sunken Archive',
    districtFlavor: 'Blazing sandstone colonnades shimmer above buried Ascended vaults and caravan bazaars.',
    talkNpcId: 'seeker_azira',
    talkSceneId: 'shurima_talk_azira',
    exploreSceneId: 'shurima_explore_dunes',
    sideQuestId: 'sq_shurima_sundisc',
    sideQuestTitle: 'Relight the Solar Prism',
    sideQuestSceneId: 'shurima_sidequest_prism',
    mainLeadLabel: 'Sun Disc Ruins',
    mainLeadSceneId: 'shurima_arrival',
  },
  targon: {
    regionId: 'targon',
    hubTitle: 'Silver Spire Ridge & Pilgrim Camp',
    districtFlavor: 'Star-etched stone shrines overlook a sea of glowing clouds while cosmic bells chime on the peak.',
    talkNpcId: 'stargazer_lyra',
    talkSceneId: 'targon_talk_lyra',
    exploreSceneId: 'targon_explore_ridge',
    sideQuestId: 'sq_targon_starfall',
    sideQuestTitle: 'Recover the Fallen Star-Shard',
    sideQuestSceneId: 'targon_sidequest_starfall',
    mainLeadLabel: 'Celestial Peak',
    mainLeadSceneId: 'targon_arrival',
  },
  ixtal: {
    regionId: 'ixtal',
    hubTitle: 'Ixaocan Jade Terrace & Canopy Gate',
    districtFlavor: 'Waterfalls spill off sculpted jade pyramids while elemental mists shroud the hidden rainforest.',
    talkNpcId: 'weaver_kael',
    talkSceneId: 'ixtal_talk_kael',
    exploreSceneId: 'ixtal_explore_canopy',
    sideQuestId: 'sq_ixtal_axioms',
    sideQuestTitle: 'Harmonize the Elemental Ley-Pillar',
    sideQuestSceneId: 'ixtal_sidequest_axioms',
    mainLeadLabel: 'Ixaocan Veil',
    mainLeadSceneId: 'ixtal_arrival',
  },
  bandle_city: {
    regionId: 'bandle_city',
    hubTitle: 'Bandlewood Lantern Square & Portal Tree',
    districtFlavor: 'Giggling Yordle scouts zip between floating toadstool stalls and swirling spirit-realm doorways.',
    talkNpcId: 'keeper_pip',
    talkSceneId: 'bandle_talk_pip',
    exploreSceneId: 'bandle_explore_market',
    sideQuestId: 'sq_bandle_portals',
    sideQuestTitle: 'Mend the Mischievous Portal Compass',
    sideQuestSceneId: 'bandle_sidequest_portals',
    mainLeadLabel: 'Spirit Glade',
    mainLeadSceneId: 'bandle_arrival',
  },
  icathia: {
    regionId: 'icathia',
    hubTitle: 'Horizon Watch Outpost & Violet Rift',
    districtFlavor: 'Salt-crusted ruins crackle with amethyst arcs as Horizon Watch wardens keep the Void contained.',
    talkNpcId: 'watcher_zarek',
    talkSceneId: 'icathia_talk_zarek',
    exploreSceneId: 'icathia_explore_wastes',
    sideQuestId: 'sq_icathia_rift',
    sideQuestTitle: 'Seal the Ochnun-Void Fracture',
    sideQuestSceneId: 'icathia_sidequest_rift',
    mainLeadLabel: 'The Void Rift',
    mainLeadSceneId: 'icathia_arrival',
  },
  howling_abyss: {
    regionId: 'howling_abyss',
    hubTitle: 'Watchers’ Bridge & Avarosan Gatehouse',
    districtFlavor: 'Gale-force snow whips across massive carved statues towering over an unfathomable frozen chasm.',
    talkNpcId: 'warden_gretta',
    talkSceneId: 'abyss_talk_gretta',
    exploreSceneId: 'abyss_explore_bridge',
    sideQuestId: 'sq_abyss_braziers',
    sideQuestTitle: 'Kindle the True-Ice Signal Braziers',
    sideQuestSceneId: 'abyss_sidequest_braziers',
    mainLeadLabel: 'Watchers’ Bridge',
    mainLeadSceneId: 'abyss_arrival',
  },
};

// =============================================================================
// EXTRA SIDE-QUEST & CHAPTER 9 LIEUTENANT ENEMIES
// =============================================================================

export const SOLO_OPEN_WORLD_ENEMIES: Record<string, SoloEnemyTemplate> = {
  sq_zaun_smuggler_boss: {
    id: 'sq_zaun_smuggler_boss',
    name: 'Chem-Baron Fixer "Rust-Jaw"',
    title: 'Side Quest Boss · Sump 9 Smuggler Ring',
    regionId: 'zaun',
    tier: 'hunt',
    difficultyLabel: 'Tier II · Tactical',
    hp: 195,
    ac: 15,
    magicResist: 14,
    attackBonus: 7,
    initMod: 2,
    damageDice: '1d12+4',
    specialName: 'Pressurized Shimmer Cleave',
    specialDice: '2d8+5',
    specialType: 'physical',
    specialCooldown: 3,
    specialAoe: true,
    abilities: [
      {
        id: 'rustjaw_injector',
        name: 'Shimmer Surge Armor',
        kind: 'shield_buff',
        shieldAmount: 38,
        atkBuff: 2,
        cooldown: 4,
        description: 'Injects raw Shimmer for +38 Shield and +2 ATK.',
      },
      {
        id: 'rustjaw_clamp',
        name: 'Rusted Jaw-Clamp',
        kind: 'debuff_strike',
        damageDice: '1d12+3',
        damageType: 'physical',
        cooldown: 3,
        description: 'Crushes armor and inflicts Disadvantage for 2 rounds.',
      },
    ],
    enrageThresholdPct: 0.4,
    xpReward: 120,
    bpXpReward: 95,
    goldReward: 80,
    lootItemName: 'Nyx’s Firelight Signal Flare',
    lootBonusItems: ['Refillable Health Potion'],
    portraitTint: '#22c55e',
    sigil: '⚙️',
    taunt: '“Nyx’s little brother stays in the mines until the Iron Cult pays my shipping fee!”',
    victorySceneId: 'zaun_sidequest_resolved',
    grantsFlag: 'sq_zaun_smugglers_done',
  },
  sq_bilgewater_mutineer: {
    id: 'sq_bilgewater_mutineer',
    name: 'First Mate Briggs "Iron-Hook"',
    title: 'Side Quest Boss · Cursed Mutineer',
    regionId: 'bilgewater',
    tier: 'hunt',
    difficultyLabel: 'Tier III · Dangerous',
    hp: 245,
    ac: 16,
    magicResist: 14,
    attackBonus: 8,
    initMod: 3,
    damageDice: '2d8+4',
    specialName: 'Cursed Harpoon Drag',
    specialDice: '2d10+5',
    specialType: 'physical',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'briggs_bulwark',
        name: 'Drowned Captain’s Guard',
        kind: 'shield_buff',
        shieldAmount: 44,
        acBuff: 1,
        cooldown: 4,
        description: 'Raises a salt-iron guard (+44 Shield, +1 AC).',
      },
      {
        id: 'briggs_twin_slash',
        name: 'Hook & Pistol Barrage',
        kind: 'multi_strike',
        damageDice: '1d10+4',
        damageType: 'physical',
        cooldown: 3,
        description: 'Strikes twice in one turn with hook and flintlock.',
      },
    ],
    enrageThresholdPct: 0.45,
    xpReward: 145,
    bpXpReward: 110,
    goldReward: 95,
    silverReward: 30,
    lootItemName: 'Blacktide Fleet Signal Horn',
    lootBonusItems: ['Bilgewater Powder Flask'],
    portraitTint: '#0ea5e9',
    sigil: '⚓',
    taunt: '“Captain Maren’s too soft! The Iron Lord promised us ships that never sink!”',
    victorySceneId: 'bilgewater_sidequest_resolved',
    grantsFlag: 'sq_bilgewater_mutiny_done',
  },
  boss_noxus_lieutenant: {
    id: 'boss_noxus_lieutenant',
    name: 'Dread-General Kaelor',
    title: 'Chapter IX Boss · Mordekaiser’s Vanguard Lieutenant',
    regionId: 'noxus',
    tier: 'story_boss',
    difficultyLabel: 'Tier IV · Deadly',
    requiresAlliesTier: 'late_game',
    hp: 520,
    ac: 18,
    magicResist: 17,
    attackBonus: 11,
    initMod: 4,
    damageDice: '2d12+6',
    specialName: 'Soul-Iron Banner Slam',
    specialDice: '3d12+6',
    specialType: 'magic',
    specialCooldown: 2,
    specialAoe: true,
    abilities: [
      {
        id: 'kaelor_phalanx',
        name: 'Trifarian Soul-Iron Phalanx',
        kind: 'shield_buff',
        shieldAmount: 80,
        acBuff: 2,
        atkBuff: 1,
        cooldown: 4,
        description: 'Raises an iron war-ward (+80 Shield, +2 AC, +1 ATK).',
      },
      {
        id: 'kaelor_execute',
        name: 'Twin Halberd Execution',
        kind: 'multi_strike',
        damageDice: '2d10+5',
        damageType: 'physical',
        cooldown: 3,
        description: 'Strikes two targets in one turn with sweeping halberd arcs.',
      },
      {
        id: 'kaelor_dread_drain',
        name: 'Banner of Ruin Siphon',
        kind: 'drain_heal',
        damageDice: '2d8+5',
        damageType: 'magic',
        healAmount: 45,
        manaDrain: 6,
        cooldown: 3,
        description: 'Drains spirit energy (+45 HP heal, -6 Mana).',
      },
    ],
    enrageThresholdPct: 0.5,
    xpReward: 320,
    bpXpReward: 250,
    goldReward: 190,
    hexReward: 2,
    lootItemName: 'Shattered Vanguard Standard',
    lootBonusItems: ['Refillable Health Potion', 'Mana Tonic Vial'],
    lootWeapon: {
      name: 'Siege-Breaker Crimson Halberd',
      category: 'Melee',
      damageDice: '2d6+3',
      damageType: 'Armor-Piercing Slashing',
      keyAbility: 'str',
      properties: 'Reach, Anti-Iron, Chapter 9 Relic',
    },
    portraitTint: '#ef4444',
    sigil: '🚩',
    taunt: '“No rabble of Piltover scribes and Bilgewater rats crosses the Siege Road alive!”',
    victorySceneId: 'noxus_ch9_victory',
    grantsFlag: 'defeated_noxus_lieutenant',
  },
};

// =============================================================================
// RANDOM NON-COMBAT OVERWORLD TRAVEL EVENTS (D20 SKILL CHECKS & SECRETS)
// =============================================================================

export interface SoloWorldEventChoice {
  id: string;
  label: string;
  sublabel: string;
  skillCheck?: { skillKey: string; skillLabel: string; ability: keyof StatScores; dc: number };
  costGold?: number;
  successText: string;
  failText?: string;
  reward: {
    xp?: number;
    bpXp?: number;
    goldGears?: number;
    hexCrystals?: number;
    healHp?: number;
    restoreMana?: number;
    itemName?: string;
    warReadiness?: number;
    flag?: string;
  };
}

export interface SoloWorldEventDef {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  accentHex: string;
  description: string;
  choices: SoloWorldEventChoice[];
}

export const SOLO_WORLD_EVENTS: SoloWorldEventDef[] = [
  {
    id: 'we_gilded_caravan',
    title: 'The Gilded Hextech Peddler',
    subtitle: 'Overworld Encounter · Traveling Merchant',
    icon: '🐪',
    accentHex: '#facc15',
    description:
      'A whistling Piltover tinker waves you down beside a clockwork-drawn wagon hung with glowing lanterns. "Well met, traveler! I salvaged rare supplies from an abandoned academy convoy—care to trade or swap tales of the road?"',
    choices: [
      {
        id: 'buy_relic_pack',
        label: 'Buy Rare Salvage Tonic & Hex-Cell (25 GG)',
        sublabel: 'Guaranteed full heal + rare Hex Crystal',
        costGold: 25,
        successText: 'The peddler grins, tossing you a warm crystal vial and a sparkling Hex Crystal!',
        reward: { healHp: 30, restoreMana: 15, hexCrystals: 1, xp: 35, bpXp: 25 },
      },
      {
        id: 'haggle_charm',
        label: 'Trade road intel for free supplies',
        sublabel: 'Charm check (DC 12)',
        skillCheck: { skillKey: 'charm', skillLabel: 'Charm', ability: 'cha', dc: 12 },
        successText: 'Your warnings about Iron Cult patrols save the merchant’s route—he insists you take a reward!',
        failText: 'He chuckles at your tall tale, tosses you a warm biscuit (+8 HP), and rolls onward.',
        reward: { goldGears: 35, xp: 55, bpXp: 35, warReadiness: 3 },
      },
      {
        id: 'move_on',
        label: 'Wish him safe passage and continue',
        sublabel: 'Quick rest by his campfire (+10 HP)',
        successText: 'You share a mug of spiced cider before continuing down the sunlit road.',
        reward: { healHp: 10, xp: 20 },
      },
    ],
  },
  {
    id: 'we_stranded_courier',
    title: 'Stranded Wayfarer Caravan',
    subtitle: 'Overworld Encounter · Rescue on the Road',
    icon: '🧭',
    accentHex: '#0ac8b9',
    description:
      'An overturned merchant cart blocks a muddy bend. Two bruised couriers are trying to pull a heavy crate out of a ravine before dusk falls and wild beasts catch their scent.',
    choices: [
      {
        id: 'heave_cart',
        label: 'Heave the overturned cart free yourself',
        sublabel: 'Grit check (DC 12)',
        skillCheck: { skillKey: 'grit', skillLabel: 'Grit', ability: 'str', dc: 12 },
        successText: 'With a mighty heave you right the wagon! The grateful couriers reward you and pledge supplies to the War Effort.',
        failText: 'Together you salvage the crates by hand—hard work, though they still share a small pouch of coin.',
        reward: { goldGears: 45, xp: 65, bpXp: 45, warReadiness: 5 },
      },
      {
        id: 'tend_wounds',
        label: 'Patch their wounds and guide them to safety',
        sublabel: "Healer's Hand check (DC 11)",
        skillCheck: { skillKey: 'healersHand', skillLabel: "Healer's Hand", ability: 'wis', dc: 11 },
        successText: 'Your steady field medicine gets both couriers walking again—they hand you an enchanted Wayfarer Charm!',
        failText: 'You bind their scrapes cleanly enough to reach the nearest signpost.',
        reward: { xp: 60, bpXp: 45, itemName: 'Wayfarer’s Lucky Compass', warReadiness: 4 },
      },
    ],
  },
  {
    id: 'we_ancient_shrine',
    title: 'Mysterious Runic Wayside Shrine',
    subtitle: 'Overworld Encounter · Forgotten Magic',
    icon: '✨',
    accentHex: '#c084fc',
    description:
      'Half-buried in moss beside the trail stands an ancient obelisk humming with soft golden harmonics—untouched by Mordekaiser’s green necromancy. Faint glyphs pulse as you step close.',
    choices: [
      {
        id: 'attune_shrine',
        label: 'Decipher and attune to the ancient glyphs',
        sublabel: 'Rune-Lore check (DC 13)',
        skillCheck: { skillKey: 'runeLore', skillLabel: 'Rune-Lore', ability: 'int', dc: 13 },
        successText: 'Warm golden light floods your veins! Your vitality and mana surge to full and ancient wisdom clicks into place.',
        failText: 'The runes flicker softly, restoring a gentle measure of focus before dimming.',
        reward: { healHp: 35, restoreMana: 20, xp: 80, bpXp: 50, warReadiness: 4 },
      },
      {
        id: 'offer_coin',
        label: 'Leave a respectful offering (10 GG) and pray',
        sublabel: 'Guaranteed blessing & Battle Pass XP',
        costGold: 10,
        successText: 'A chime echoes across the hills as a protective shimmer settles over your armor.',
        reward: { healHp: 20, restoreMana: 15, xp: 45, bpXp: 45 },
      },
    ],
  },
  {
    id: 'we_rival_scouts',
    title: 'Iron Cult Signal Scouts',
    subtitle: 'Overworld Encounter · Espionage Opportunity',
    icon: '🦅',
    accentHex: '#f43f5e',
    description:
      'Through the treeline you spot two hooded Order of Mitna Rachnun scouts lighting a green flare to relay patrol schedules toward the Immortal Bastion. They haven’t noticed you yet.',
    choices: [
      {
        id: 'steal_cipher',
        label: 'Shadowstep close and lift their dispatch satchel',
        sublabel: 'Shadowstep check (DC 13)',
        skillCheck: { skillKey: 'shadowstep', skillLabel: 'Shadowstep', ability: 'dex', dc: 13 },
        successText: 'Clean as a whisper! You steal their Bastion patrol schedules—a huge boost to War Readiness!',
        failText: 'A twig snaps and they bolt into the brush, dropping a handful of gold gears as they flee.',
        reward: { xp: 85, bpXp: 60, warReadiness: 7, flag: 'stole_cult_dispatches', itemName: 'Iron Cult Patrol Cipher' },
      },
      {
        id: 'falsify_flare',
        label: 'Tamper with their signal flare to misdirect their legion',
        sublabel: 'Guile check (DC 12)',
        skillCheck: { skillKey: 'guile', skillLabel: 'Guile', ability: 'cha', dc: 12 },
        successText: 'You swap their green wick for a harmless blue spark—sending an entire Iron Cult column marching the wrong way!',
        failText: 'The flare sputters out early, delaying their report by a few hours.',
        reward: { xp: 75, bpXp: 55, goldGears: 30, warReadiness: 6 },
      },
    ],
  },
  {
    id: 'we_hextech_crate',
    title: 'Shattered Supply Drop Crate',
    subtitle: 'Overworld Encounter · Hidden Cache',
    icon: '📦',
    accentHex: '#38bdf8',
    description:
      'Half-sunken in a roadside gully sits a brass Piltover Expedition crate with a still-blinking Hextech cipher lock. Scratches along its lid show bandits tried—and failed—to pry it open.',
    choices: [
      {
        id: 'pick_hex_lock',
        label: 'Bypass the brass Hextech tumbler lock',
        sublabel: 'Locksmithing check (DC 12)',
        skillCheck: { skillKey: 'locksmith', skillLabel: 'Locksmithing', ability: 'dex', dc: 12 },
        successText: 'Click! Inside gleam pristine Gold Gears and an intact Hextech Crystal!',
        failText: 'The tumbler jams, though you pry a few loose coins from the outer clasp.',
        reward: { goldGears: 55, hexCrystals: 1, xp: 60, bpXp: 40 },
      },
      {
        id: 'smash_crate',
        label: 'Crack the rusted hinges with brute strength',
        sublabel: 'Brute Force check (DC 13)',
        skillCheck: { skillKey: 'bruteForce', skillLabel: 'Brute Force', ability: 'str', dc: 13 },
        successText: 'The hinges snap cleanly! You recover the emergency coin reserve and field tonic.',
        failText: 'Solid Piltover steel refuses to budge, leaving your knuckles bruised.',
        reward: { goldGears: 45, healHp: 15, xp: 55, bpXp: 35 },
      },
    ],
  },
];

// =============================================================================
// DYNAMIC TAVERN RUMORS & CASUAL COMPANION BANTER (BUILD BOND IN TAVERN!)
// =============================================================================

export interface DynamicTavernRumor {
  id: string;
  npcId: string;
  headline: string;
  quote: string;
  regionHint: SoloRegionId;
  conditionNote?: string;
}

export function buildDynamicTavernRumors(progress: SoloStoryProgress): DynamicTavernRumor[] {
  const list: DynamicTavernRumor[] = [];
  const stones = progress.runestonesCollected || [];
  const allies = getRecruitedAllies(progress);

  if (stones.length >= 3 && !progress.flags?.held_war_council) {
    list.push({
      id: 'dyn_war_council',
      npcId: 'archivist_seren',
      headline: 'Urgent Summons: Chapter 8 War Council in Piltover!',
      quote: `“With ${stones.length} Soul Anchors shattered, Mordekaiser’s legions are panicking. Return to Piltover’s War Council so our ${allies.length} recruited allies can finalize the Siege Plan!”`,
      regionHint: 'piltover',
      conditionNote: 'Unlocked by your progress',
    });
  }

  if (progress.flags?.sq_zaun_smugglers_done) {
    list.push({
      id: 'dyn_nyx_celebrate',
      npcId: 'courier_nyx',
      headline: 'Firelights Toast Your Name Across Zaun',
      quote:
        '“Hey, heard folks in the Sump are painting your emblem on their hoverboards! My brother’s safe at home and the whole crew is sharpening wrenches for Noxus.”',
      regionHint: 'zaun',
      conditionNote: 'Reacting to Sump 9 rescue',
    });
  } else {
    list.push({
      id: 'dyn_nyx_lead',
      npcId: 'courier_nyx',
      headline: 'Smugglers Grabbing Sump Kids for the Iron Cult',
      quote:
        '“Listen, shiny—if you swing by Zaun, don’t just hit the Runestone and bolt. Some bastard named Rust-Jaw’s holding my kid brother down in Sump 9. Help me crack his ring and the Firelights are yours.”',
      regionHint: 'zaun',
    });
  }

  if (progress.flags?.sq_bilgewater_mutiny_done) {
    list.push({
      id: 'dyn_maren_fleet',
      npcId: 'captain_maren',
      headline: 'The Iron Wake’s Cannons Are Loaded for Noxus',
      quote:
        '“Briggs’s mutiny is shark-bait and my crew’s singing shanties in your honor. Say the word at the Bastion and we’ll rain harpoons from the river!”',
      regionHint: 'bilgewater',
      conditionNote: 'Bilgewater Fleet Recruited',
    });
  } else {
    list.push({
      id: 'dyn_maren_lead',
      npcId: 'captain_maren',
      headline: 'Mutiny Brewing on the Slaughter Docks',
      quote:
        '“My own First Mate’s been taking cursed coin from Iron Cult recruiters. Pour me a rum and help me clean house in Bilgewater—I’ll owe you a full warship.”',
      regionHint: 'bilgewater',
    });
  }

  if (allies.length >= 2) {
    list.push({
      id: 'dyn_velia_ch9',
      npcId: 'envoy_velia',
      headline: 'Chapter 9 Warning: Dread-General Kaelor Holds the Siege Road',
      quote:
        '“How charming—you’ve actually gathered allies. Before you knock on Mordekaiser’s gate, come meet me on the Noxian Siege Road. Kaelor’s vanguard needs… pruning.”',
      regionHint: 'noxus',
      conditionNote: `${allies.length} Allies Ready`,
    });
  }

  list.push({
    id: 'dyn_grimm_gossip',
    npcId: 'barkeep_grimm',
    headline: 'Grimm’s Barroom Intelligence',
    quote:
      '“Folks forget half the war is won before a sword leaves its scabbard. Buy your companions a drink right here in my tavern, hear their stories, and they’ll follow you straight into Mitna Rachnun.”',
    regionHint: 'demacia',
  });

  return list;
}

export interface TavernBanterOption {
  id: string;
  label: string;
  tone: 'warm' | 'joke' | 'drink';
  costGold?: number;
  trustDelta: number;
  reply: string;
}

export interface TavernCompanionChat {
  npcId: string;
  greeting: string;
  secretNote: string;
  options: TavernBanterOption[];
}

export const SOLO_TAVERN_BANTER: Record<string, TavernCompanionChat> = {
  courier_nyx: {
    npcId: 'courier_nyx',
    greeting:
      'Nyx kicks her boots onto the barstool, tossing a glowing green spark-plug from hand to hand. “Whoa, look who survived the topside air! Grimm’s stew smells like old sump oil, so naturally I ordered two bowls. What’s the word, boss?”',
    secretNote: 'Loves sharp humor and anyone who treats Zaunites as equals.',
    options: [
      {
        id: 'nyx_joke',
        label: '“If your hoverboard crashes any faster, we won’t need Mordekaiser to flatten Zaun.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'Nyx snorts so hard she nearly drops her goggles. “Ha! Bold talk from someone who walks everywhere on two slow feet. Keep cracking wise like that and I might actually start liking you.”',
      },
      {
        id: 'nyx_story',
        label: 'Ask how she ended up leading the Firelight runners so young',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'Her grin softens. “Old chem-barons took my parents’ shop when I was twelve. Figured if nobody upstairs was gonna build us wings, I’d bolt some together out of scrap. Thanks for actually asking, shiny.”',
      },
      {
        id: 'nyx_round',
        label: 'Buy her a round of spiced Zaun fizz & honey-ribs (8 GG)',
        tone: 'drink',
        costGold: 8,
        trustDelta: 2,
        reply:
          'Her eyes go wide. “Real Piltover honey-ribs?! Okay, officially promoted from ‘useful topsider’ to ‘honorary Sump legend.’ Next time we’re in a tight spot, I’ve got your back.”',
      },
    ],
  },
  captain_maren: {
    npcId: 'captain_maren',
    greeting:
      'Captain Maren slams a barnacle-crusted tankard down, grinning with a gold tooth. “Well blow me down! A dry-lander who actually knows which end of a blade to hold. Pull up a crate—tell me you’ve got a story worth spilling rum over.”',
    secretNote: 'Respects grit, honesty, and good Bilgewater grog.',
    options: [
      {
        id: 'maren_joke',
        label: '“I heard the kraken you fought last month was actually just a very angry crab.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'Maren roars with laughter, slapping the table. “Har! Keep your mouth running like that and I’ll tie you to the bowsprit as bait! …Though it *did* have mighty big claws.”',
      },
      {
        id: 'maren_story',
        label: 'Ask why she hates the Iron Revenant’s cult so fiercely',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'Her laughter fades into quiet steel. “Lost my first ship and half my crew to the Black Mist ten years back. The sea takes fair toll—necromancers *steal*. I’ll sink every iron priest who dares touch my tides.”',
      },
      {
        id: 'maren_round',
        label: 'Order a bottle of Serpent-Isle Black Rum to split (10 GG)',
        tone: 'drink',
        costGold: 10,
        trustDelta: 2,
        reply:
          'Maren pours two brimming mugs and clinks yours hard. “To fair winds, fat bounties, and kicking Mordekaiser’s teeth back through the floor! You’re welcome aboard the Iron Wake anytime.”',
      },
    ],
  },
  commander_aldric: {
    npcId: 'commander_aldric',
    greeting:
      'Commander Aldric sits straight-backed even in a noisy tavern, nursing plain cider. “Champion. Grimm’s alehouse is hardly Silvermere’s barracks, yet I find myself needing a moment away from council politics. Will you join me?”',
    secretNote: 'Behind his rigid duty lies deep care for ordinary people.',
    options: [
      {
        id: 'aldric_joke',
        label: '“Take off the pauldrons for five minutes, Commander—the floorboards are groaning.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'A genuine, surprised laugh escapes him as he loosens his cloak clasp. “My sister used to say the exact same thing. Perhaps I do carry my armor into too many rooms.”',
      },
      {
        id: 'aldric_story',
        label: 'Ask what weighs on him when he looks toward Noxus',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'He lowers his voice. “Too many young recruits think glory is painless. I’ve written enough letters to grieving families for three lifetimes. If we march on the Bastion, I intend to bring them home.”',
      },
      {
        id: 'aldric_round',
        label: 'Treat him to Demacian orchard cider & roast venison (8 GG)',
        tone: 'drink',
        costGold: 8,
        trustDelta: 2,
        reply:
          'Aldric inclines his head warmly. “A taste of home before battle. You have a noble heart beneath that adventuring spirit—my shield stands beside yours.”',
      },
    ],
  },
  shaman_torvald: {
    npcId: 'shaman_torvald',
    greeting:
      'Hearth-Seer Torvald warms his scarred palms near Grimm’s fireplace, chuckling softly. “Ah, fire that does not freeze in five seconds! Sit, young wolf. My old bones have plenty of tales—and even more complaints.”',
    secretNote: 'Dry humor, deep reverence for Ornn and the Avarosan hearth.',
    options: [
      {
        id: 'torvald_joke',
        label: '“Careful, Torvald—stay near that hearth too long and you’ll thaw out completely.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'He cackles, smoke curling from his pipe. “If I melt into a puddle, promise to pour me over a Noxian’s boots so he slips into a ravine!”',
      },
      {
        id: 'torvald_story',
        label: 'Ask about the old songs of Ornn and the Three Sisters',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'His eyes reflect the embers. “Before iron kings boasted of crowns, the Hearth-Ram forged tools so mortals could survive the dark. Remember that when you face Mordekaiser: endurance outlasts cruelty.”',
      },
      {
        id: 'torvald_round',
        label: 'Buy him a steaming pitcher of spiced honey-mead (8 GG)',
        tone: 'drink',
        costGold: 8,
        trustDelta: 2,
        reply:
          'Torvald sighs in pure bliss after a long sip. “May the Hearth-Ram bless your hammer and your knees! When the horn blows at Noxus, my frost-guards will answer.”',
      },
    ],
  },
  archivist_seren: {
    npcId: 'archivist_seren',
    greeting:
      'Archivist Seren has three ink-stained scrolls balanced beside a triple-shot Piltover espresso. “Oh! Don’t move—your aura still smells faintly of Ochnun ozone. Wait… am I doing the obsessive scholar thing again? Sit down, please.”',
    secretNote: 'Brilliant, slightly chaotic, deeply afraid of letting Runeterra down.',
    options: [
      {
        id: 'seren_joke',
        label: '“Seren, blink twice if you haven’t slept since Tuesday.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'She groans and rubs her temples, laughing. “Monday, technically. Fine—hand me that napkin before I spill ink on another priceless astrolabe.”',
      },
      {
        id: 'seren_story',
        label: 'Ask why she risked expulsion to open the restricted Ochnun vaults',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'She closes her notebook softly. “The Council wanted to bury the warnings because panic hurts trade. Someone had to choose living people over ledgers. I’m glad you’re the one who answered my letter.”',
      },
      {
        id: 'seren_round',
        label: 'Order warm sweet-buns & herbal tea to replace her espresso (6 GG)',
        tone: 'drink',
        costGold: 6,
        trustDelta: 2,
        reply:
          'She smiles genuinely and actually sets down her quill. “You’re far too kind to a panicked librarian. Here—I’ll tune an extra Hextech ward for your next expedition.”',
      },
    ],
  },
  elder_shiori: {
    npcId: 'elder_shiori',
    greeting:
      'Spirit-Weaver Shiori sips jasmine tea amid the tavern din, entirely serene. “Even in loud harbors, the spirit wind carries laughter. Come, traveler—rest your shoulders a moment.”',
    secretNote: 'Values mindfulness, honesty, and dry ironic humor.',
    options: [
      {
        id: 'shiori_joke',
        label: '“Do the spirits ever complain about Grimm’s terrible singing?”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'Her eyes crinkle with amused delight. “Two ancestor foxes covered their ears and left ten minutes ago. Even harmony has its limits.”',
      },
      {
        id: 'shiori_story',
        label: 'Ask how she keeps calm while the Spirit Veil is bleeding',
        tone: 'warm',
        trustDelta: 1,
        reply:
          '“Grief does not vanish when we shout at it, friend. We weave around the wound until new blossoms grow. Your courage gives my students hope that dawn will come.”',
      },
      {
        id: 'shiori_round',
        label: 'Share a pot of rare Ionian Blossom Tea & dumplings (8 GG)',
        tone: 'drink',
        costGold: 8,
        trustDelta: 2,
        reply:
          'She bows gracefully. “A generous spirit invites generous winds. May the Blossom Veil walk with you all the way to Noxus.”',
      },
    ],
  },
  sentinel_kaelen: {
    npcId: 'sentinel_kaelen',
    greeting:
      'Sentinel Kaelen polishes his relic pistol under a dim lantern, glancing up with a crooked half-smile. “Look at that—sunlight, warm ale, and not a single screaming ghoul trying to chew my boots. Almost makes me nervous.”',
    secretNote: 'Uses gallows humor to mask survivor’s guilt from the Ruination.',
    options: [
      {
        id: 'kaelen_joke',
        label: '“Relax, Kaelen—Grimm’s mystery stew is scarier than anything in Helia.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'He laughs quietly, holstering his pistol. “Fair point. Pretty sure a chunk of that stew just blinked at me. Good to share a table with someone who doesn’t flinch.”',
      },
      {
        id: 'kaelen_story',
        label: 'Ask about the friends he’s still fighting to honor',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'He touches the scratched silver band on his wrist. “My old squad held the pier so civilians could sail out of the Mist. Every Anchor we shatter keeps their sacrifice from being in vain. Thanks for listening.”',
      },
      {
        id: 'kaelen_round',
        label: 'Buy him a tall mug of amber ale & hot stew (8 GG)',
        tone: 'drink',
        costGold: 8,
        trustDelta: 2,
        reply:
          'Kaelen raises his mug in a sharp salute. “To the living—and to putting iron tyrants back in the ground. Count my rifle in for the final push.”',
      },
    ],
  },
  envoy_velia: {
    npcId: 'envoy_velia',
    greeting:
      'Pale Envoy Velia swirls dark Noxian wine in a shadowed booth, smiling like a cat who owns the tavern. “Well, well—Runeterra’s favorite troublemaker walks right into my booth. Careful, darling; people might think we’re conspiring.”',
    secretNote: 'Respects sharp wit, boldness, and people who refuse to be intimidated.',
    options: [
      {
        id: 'velia_joke',
        label: '“I checked the wine for poison already, Velia—Relax.”',
        tone: 'joke',
        trustDelta: 1,
        reply:
          'She chuckles silkily. “Oh, I wouldn’t waste *good* poison on someone doing my dirty work for free. You’re far more entertaining alive.”',
      },
      {
        id: 'velia_story',
        label: 'Press her on why the Black Rose truly fears Mordekaiser',
        tone: 'warm',
        trustDelta: 1,
        reply:
          'For half a second her mask drops—revealing real, razor-sharp urgency. “Empires can be bent, darling. Mordekaiser does not rule—he erases. Even shadows need a living world to cast them.”',
      },
      {
        id: 'velia_round',
        label: 'Send over a decanter of vintage Noxian Crimson (12 GG)',
        tone: 'drink',
        costGold: 12,
        trustDelta: 2,
        reply:
          'Velia lifts an eyebrow, genuinely impressed. “Impeccable taste. Very well—I shall ensure the Black Rose opens the secret side-gate when you assault the Bastion.”',
      },
    ],
  },
};

// =============================================================================
// EXPANSIVE 10-CHAPTER MULTI-TURN DIALOGUE, SIDE QUESTS, EXPLORATION & FINALE
// (100% Standard SoloAuthorableScene — Fully Editable in Admin Story Studio!)
// =============================================================================

export const SOLO_OPEN_WORLD_SCENES: Record<string, SoloAuthorableScene> = {
  // ---------------- PILTOVER: MULTI-TURN SEREN, EXPLORATION, SIDE QUEST & CH. 8 WAR COUNCIL ----------------
  piltover_talk_seren: {
    id: 'piltover_talk_seren',
    regionId: 'piltover',
    chapter: 1,
    title: 'Heart-to-Heart · High Archivist Seren Valen',
    locationLabel: 'Piltover Academy · Observatory Balcony',
    npcId: 'archivist_seren',
    mood: 'alliance',
    text:
      'Seren leans over the brass rail overlooking the Sun-Gates, hair tousled by the sea breeze and ink smudged across her cheek. "Everyone at the Academy calls me paranoid for chasing old Ochnun ghost stories," she admits with a tired half-smile. "Truth is, I’ve never been out on the war-roads like you. What keeps you moving when an ancient Iron Revenant is knocking on the world’s door?"',
    choices: [
      {
        id: 'seren_empathy',
        label: '“Because scholars like you sound the alarm so the rest of us have a fighting chance.”',
        sublabel: 'Bond & Empathy · +1 Seren Trust',
        tone: 'emerald',
        trustDelta: { archivist_seren: 1 },
        nextSceneId: 'piltover_talk_seren_deep',
      },
      {
        id: 'seren_joke',
        label: '“Honestly? Half heroism, half making sure nobody burns down my favorite tavern.”',
        sublabel: 'Lighten the mood · +1 Seren Trust',
        tone: 'gold',
        trustDelta: { archivist_seren: 1 },
        nextSceneId: 'piltover_talk_seren_deep',
      },
      {
        id: 'seren_lore',
        label: 'Ask about Mordekaiser’s mortal name and how the 5 Anchors link together',
        sublabel: 'Rune-Lore check · Uncover Lore Clue',
        tone: 'teal',
        skillCheck: { skillKey: 'runeLore', skillLabel: 'Rune-Lore', ability: 'int', dc: 12 },
        addClue: 'Seren confirmed the 5 Soul Anchors form a pentagram centered on Noxus’s Immortal Bastion—shattering them strips Vornak’s armor.',
        reward: { xp: 45, bpXp: 30 },
        nextSceneId: 'piltover_talk_seren_deep',
      },
      {
        id: 'seren_loyalty_quest',
        label: 'Offer to help decode her locked Astrolabe Vault',
        sublabel: 'Start Seren’s Side Quest · Boost War Readiness',
        tone: 'violet',
        nextSceneId: 'piltover_sidequest_vault',
      },
      {
        id: 'seren_war_council',
        label: 'Convene the Chapter 8 War Council (Review Recruited Allies)',
        sublabel: 'Gather allies for the march on Noxus',
        tone: 'crimson',
        nextSceneId: 'piltover_ch8_war_council',
      },
      {
        id: 'seren_leave',
        label: 'Step back to the Promenade Hub to explore Piltover',
        sublabel: 'Return to Academy Hub',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_talk_seren_deep: {
    id: 'piltover_talk_seren_deep',
    regionId: 'piltover',
    chapter: 1,
    title: 'Seren’s Confession · The Academy Relay Pact',
    locationLabel: 'Piltover Academy · Observatory Balcony',
    npcId: 'archivist_seren',
    mood: 'triumph',
    text:
      'Seren laughs softly—the first real breath of relief she has taken all week. "Alright, champion. You’ve convinced me. If you’re risking your neck across all eight regions, I’m not staying hidden behind dusty shelves. I’ll wire Piltover’s long-range Hextech Relays directly to your signal stone. When you assault Noxus in Chapter 10, my Academy Corps will fire right on your coordinates!"',
    choices: [
      {
        id: 'seren_recruit_accept',
        label: 'Seal the pact — Recruit Piltover Academy Relay Corps!',
        sublabel: 'Recruits Seren for Chapter 10 Finale (+14 War Readiness)',
        tone: 'gold',
        recruitAllyId: 'archivist_seren',
        setFlags: { ally_piltover_recruited: true },
        trustDelta: { archivist_seren: 1 },
        reward: { xp: 60, bpXp: 45, hexCrystals: 1 },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'seren_ask_vault',
        label: 'Ask about the locked Whispering Astrolabe Vault',
        sublabel: 'Start Side Quest',
        tone: 'violet',
        nextSceneId: 'piltover_sidequest_vault',
      },
      {
        id: 'seren_back_hub',
        label: 'Return to the Piltover War Room',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_explore_clockwork: {
    id: 'piltover_explore_clockwork',
    regionId: 'piltover',
    chapter: 1,
    title: 'Explore District · The Clockwork Under-Bridge',
    locationLabel: 'Piltover · Brass Gearworks Alley',
    npcId: 'archivist_seren',
    mood: 'mystery',
    text:
      'Strolling beneath Piltover’s spinning brass aqueducts, you notice an old enforcer drop-box etched with a scratched iron crown—an Iron Cult dead-drop hidden right under the Council’s nose! Two clockwork automatons sweep past on routine patrol.',
    choices: [
      {
        id: 'pilt_pick_drop',
        label: 'Crack the cult dead-drop while the automatons pass',
        sublabel: 'Locksmithing check · Loot Gold & War Intel',
        tone: 'gold',
        skillCheck: { skillKey: 'locksmith', skillLabel: 'Locksmithing', ability: 'dex', dc: 12 },
        setFlags: { found_piltover_deaddrop: true },
        warReadinessDelta: 5,
        addClue: 'Intercepted a Piltover dead-drop proving Iron Cult financiers are bribing Zaun chem-smugglers.',
        reward: { goldGears: 45, xp: 65, bpXp: 40 },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'pilt_deduce_drop',
        label: 'Trace the arcane residue on the lock to map their spies',
        sublabel: 'Deduction check · +5 War Readiness',
        tone: 'teal',
        skillCheck: { skillKey: 'deduction', skillLabel: 'Deduction', ability: 'int', dc: 12 },
        warReadinessDelta: 5,
        reward: { xp: 75, bpXp: 45, hexCrystals: 1 },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'pilt_return_hub',
        label: 'Leave it undisturbed and head back to the Promenade',
        tone: 'emerald',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_sidequest_vault: {
    id: 'piltover_sidequest_vault',
    regionId: 'piltover',
    chapter: 2,
    title: 'Loyalty Side Quest · The Whispering Astrolabe Cipher',
    locationLabel: 'Piltover Academy · Sub-Vault 4',
    npcId: 'archivist_seren',
    mood: 'mystery',
    text:
      'Deep beneath the Academy sits a spinning golden astrolabe sealed in three concentric Ochnun rings. "My mentor locked this before he vanished," Seren says nervously. "Inside is the harmonic counter-code that disrupts Mordekaiser’s iron wards—and a personal relic I’ve been trying to unlock for five years. Help me align the rings!"',
    choices: [
      {
        id: 'sq_pilt_crypto',
        label: 'Decode the concentric Ochnun ring sequence',
        sublabel: 'Cryptography check · Complete Side Quest',
        tone: 'teal',
        skillCheck: { skillKey: 'cryptography', skillLabel: 'Cryptography', ability: 'int', dc: 12 },
        completeSideQuestId: 'sq_piltover_vaults',
        recruitAllyId: 'archivist_seren',
        setFlags: { sq_piltover_vaults_done: true, ally_piltover_recruited: true, learned_anchor_frequency: true },
        trustDelta: { archivist_seren: 2 },
        warReadinessDelta: 6,
        reward: { xp: 140, bpXp: 110, goldGears: 60, itemName: 'Seren’s Harmonic Lens' },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'sq_pilt_intuition',
        label: 'Listen to the hum of the brass rings and turn them by feel',
        sublabel: 'Intuition check · Complete Side Quest',
        tone: 'violet',
        skillCheck: { skillKey: 'intuition', skillLabel: 'Intuition', ability: 'wis', dc: 12 },
        completeSideQuestId: 'sq_piltover_vaults',
        recruitAllyId: 'archivist_seren',
        setFlags: { sq_piltover_vaults_done: true, ally_piltover_recruited: true, learned_anchor_frequency: true },
        trustDelta: { archivist_seren: 2 },
        warReadinessDelta: 6,
        reward: { xp: 140, bpXp: 110, goldGears: 60, itemName: 'Seren’s Harmonic Lens' },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'sq_pilt_pay_tinker',
        label: 'Hire a master clockwork locksmith to bypass the rings (40 GG)',
        sublabel: 'Guaranteed Side Quest Completion',
        tone: 'gold',
        requireGold: 40,
        completeSideQuestId: 'sq_piltover_vaults',
        recruitAllyId: 'archivist_seren',
        setFlags: { sq_piltover_vaults_done: true, ally_piltover_recruited: true, learned_anchor_frequency: true },
        trustDelta: { archivist_seren: 2 },
        warReadinessDelta: 6,
        reward: { xp: 125, bpXp: 100, itemName: 'Seren’s Harmonic Lens' },
        nextSceneId: 'piltover_hub',
      },
      {
        id: 'sq_pilt_back',
        label: 'Return later when better prepared',
        tone: 'emerald',
        nextSceneId: 'piltover_hub',
      },
    ],
  },
  piltover_ch8_war_council: {
    id: 'piltover_ch8_war_council',
    regionId: 'piltover',
    chapter: 8,
    title: 'Chapter VIII · The War Council of Runeterra',
    locationLabel: 'Piltover Grand War Chamber',
    npcId: 'archivist_seren',
    mood: 'triumph',
    text:
      'Hextech holo-projections illuminate the Great Table of Piltover. Messengers from every faction you’ve won over across Runeterra gather around the glowing map of Noxus. Seren unrolls her final translation: "Mordekaiser’s mortal name is SAHN-UZAL. Speak it in the Bastion’s shadow to shatter his Herald’s ward! Every ally you recruited across the realms is standing by to march on Chapter 9’s Siege Road—or you may roam further to strengthen our War Readiness first."',
    choices: [
      {
        id: 'ch8_claim_true_name',
        label: 'Memorize the True Name "Sahn-Uzal" & Formalize the War Plan',
        sublabel: 'Advances to Chapter 8 · Weakens Chapter 10 Final Boss (-20 HP)',
        tone: 'gold',
        advanceChapterTo: 8,
        setFlags: { held_war_council: true, spoke_true_name_finale: true },
        warReadinessDelta: 8,
        reward: { xp: 180, bpXp: 140, healHp: 25, restoreMana: 15 },
        addClue: 'War Council convened: Mordekaiser’s mortal name is SAHN-UZAL. Ready to march on Chapter 9 (Noxus Siege Road)!',
        nextSceneId: 'piltover_ch8_war_council',
      },
      {
        id: 'ch8_rally_speech',
        label: 'Deliver a rallying war-speech to unite your companions',
        sublabel: 'Diplomacy check · +10 War Readiness & +1 Trust',
        tone: 'emerald',
        skillCheck: { skillKey: 'diplomacy', skillLabel: 'Diplomacy', ability: 'cha', dc: 13 },
        advanceChapterTo: 8,
        warReadinessDelta: 10,
        trustDelta: { archivist_seren: 1, commander_aldric: 1, captain_maren: 1 },
        reward: { xp: 150, bpXp: 120 },
        nextSceneId: 'piltover_ch8_war_council',
      },
      {
        id: 'ch8_march_noxus',
        label: 'Sound the Horns — March on Chapter 9: The Siege Road to Noxus!',
        sublabel: 'Begin Overland March to Noxus',
        tone: 'crimson',
        advanceChapterTo: 9,
        setFlags: { held_war_council: true },
        travelToRegion: 'noxus',
      },
      {
        id: 'ch8_roam_more',
        label: 'Delay the assault — Keep roaming Runeterra to recruit more allies',
        sublabel: 'Return to Piltover Hub',
        tone: 'teal',
        nextSceneId: 'piltover_hub',
      },
    ],
  },

  // ---------------- ZAUN: MULTI-TURN NYX, EXPLORATION & SUMP 9 SMUGGLER RING ----------------
  zaun_talk_nyx: {
    id: 'zaun_talk_nyx',
    regionId: 'zaun',
    chapter: 2,
    title: 'Sump Banter · Nyx "Sparks" Krell',
    locationLabel: 'Zaun · Firelight Rooftop Perch',
    npcId: 'courier_nyx',
    mood: 'alliance',
    text:
      'Nyx dangles her boots off a rusted chem-pipe thirty feet above the glowing bazaar, flicking sparks from her copper gauntlet. "Alright, topside hero—most Pilties take one whiff of Zaun air and sprint back to the lifts. You’re still standing here. So tell me straight: are you just grabbing a shiny Runestone for the Academy, or do you actually give a damn about the folks living down here?"',
    choices: [
      {
        id: 'nyx_talk_empathy',
        label: '“Nobody down here deserves to be fuel for an iron tyrant. I’m here for Zaun too.”',
        sublabel: 'Bond & Empathy · +1 Nyx Trust',
        tone: 'emerald',
        trustDelta: { courier_nyx: 1 },
        nextSceneId: 'zaun_talk_nyx_secret',
      },
      {
        id: 'nyx_talk_banter',
        label: '“Hey, I survived Sump stew five minutes ago—clearly I’m practically a local.”',
        sublabel: 'Humor · +1 Nyx Trust',
        tone: 'gold',
        trustDelta: { courier_nyx: 1 },
        nextSceneId: 'zaun_talk_nyx_secret',
      },
      {
        id: 'nyx_talk_streetwise',
        label: 'Trade Sump rumors and spot the smuggler tags on her goggles',
        sublabel: 'Streetwise check · Uncover Side Quest Lead',
        tone: 'teal',
        skillCheck: { skillKey: 'streetwise', skillLabel: 'Streetwise', ability: 'cha', dc: 12 },
        trustDelta: { courier_nyx: 1 },
        reward: { xp: 55, bpXp: 35 },
        nextSceneId: 'zaun_talk_nyx_secret',
      },
      {
        id: 'nyx_talk_sidequest',
        label: '“Tell me about Rust-Jaw’s Smuggler Ring in Sump 9.”',
        sublabel: 'Jump to Nyx’s Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'zaun_sidequest_smugglers',
      },
      {
        id: 'nyx_talk_main',
        label: 'Head straight for the Chem-Soul Anchor (Runestone I)',
        sublabel: 'Main Story Lead',
        tone: 'crimson',
        nextSceneId: 'zaun_arrival',
      },
      {
        id: 'nyx_talk_explore',
        label: 'Explore the Zaun Neon Bazaar on your own',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'zaun_explore_bazaar',
      },
    ],
  },
  zaun_talk_nyx_secret: {
    id: 'zaun_talk_nyx_secret',
    regionId: 'zaun',
    chapter: 2,
    title: 'Nyx’s Secret · A Brother in Sump 9',
    locationLabel: 'Zaun · Firelight Rooftop Perch',
    npcId: 'courier_nyx',
    mood: 'mystery',
    text:
      'Nyx stops spinning her wrench and looks down at the green fog. "Okay… real talk. A chem-fixer called Rust-Jaw snatched my little brother, Pip, along with six other Sump runners to haul iron ore for Mordekaiser’s cult. Help me bust Sump 9 wide open, and I swear on every Firelight board in Zaun—we’ll fly straight into Noxus with you for the final fight!"',
    choices: [
      {
        id: 'nyx_accept_sq',
        label: '“Lead the way, Sparks. Nobody touches your brother.”',
        sublabel: 'Start Loyalty Side Quest: Sump 9 Smuggler Ring',
        tone: 'crimson',
        trustDelta: { courier_nyx: 1 },
        nextSceneId: 'zaun_sidequest_smugglers',
      },
      {
        id: 'nyx_give_coin',
        label: 'Slip her 25 GG to upgrade the Firelights’ gear right now',
        sublabel: 'Requires 25 GG · +2 Nyx Trust & Recruit Firelights',
        tone: 'gold',
        requireGold: 25,
        trustDelta: { courier_nyx: 2 },
        recruitAllyId: 'courier_nyx',
        setFlags: { ally_zaun_recruited: true },
        reward: { xp: 75, bpXp: 55 },
        nextSceneId: 'zaun_aftermath',
      },
      {
        id: 'nyx_back_main',
        label: 'Focus on the Chem-Soul Anchor first',
        tone: 'teal',
        nextSceneId: 'zaun_arrival',
      },
    ],
  },
  zaun_explore_bazaar: {
    id: 'zaun_explore_bazaar',
    regionId: 'zaun',
    chapter: 2,
    title: 'Explore District · The Sunken Chem-Bazaar',
    locationLabel: 'Zaun · Black-Pipe Alleyway',
    npcId: 'courier_nyx',
    mood: 'mystery',
    text:
      'Between sizzling noodle stalls and rattling glass condensers, a masked scrap-tinker holds up a humming canister stolen from an Iron Cult barge. "Ten seconds before the Enforcers turn the corner, friend—want to inspect it, buy it, or pickpocket their cult ledger?"',
    choices: [
      {
        id: 'zaun_exp_alchemy',
        label: 'Stabilize the unstable chem-canister into a healing draught',
        sublabel: 'Alchemy-Lore check · Heal & Gain Gold',
        tone: 'emerald',
        skillCheck: { skillKey: 'alchemyLore', skillLabel: 'Alchemy-Lore', ability: 'int', dc: 12 },
        reward: { healHp: 25, goldGears: 40, xp: 60, bpXp: 40 },
        nextSceneId: 'zaun_talk_nyx',
      },
      {
        id: 'zaun_exp_quickhand',
        label: 'Lift the Iron Cult supply ledger from the tinker’s belt',
        sublabel: 'Quickhand check · +5 War Readiness',
        tone: 'violet',
        skillCheck: { skillKey: 'quickhand', skillLabel: 'Quickhand', ability: 'dex', dc: 12 },
        warReadinessDelta: 5,
        addClue: 'Stolen Zaun ledger reveals Iron Cult munitions are shipping north toward Noxus.',
        reward: { xp: 70, bpXp: 45, goldGears: 35 },
        nextSceneId: 'zaun_talk_nyx',
      },
      {
        id: 'zaun_exp_buy',
        label: 'Buy a glowing Sump Spark-Charm (20 GG)',
        sublabel: 'Permanent item & +50 XP',
        tone: 'gold',
        requireGold: 20,
        reward: { itemName: 'Zaun Sump Spark-Charm', xp: 50, bpXp: 35 },
        nextSceneId: 'zaun_talk_nyx',
      },
    ],
  },
  zaun_sidequest_smugglers: {
    id: 'zaun_sidequest_smugglers',
    regionId: 'zaun',
    chapter: 2,
    title: 'Loyalty Side Quest · Sump 9 Smuggler Ring',
    locationLabel: 'Zaun · Rust-Jaw’s Loading Dock',
    npcId: 'courier_nyx',
    mood: 'danger',
    text:
      'Iron cages rattle above a green drainage canal while Rust-Jaw, a hulking chem-augmented bruiser, shouts orders over his smugglers. Nyx grips your sleeve, eyes blazing: "There’s Pip in the upper cage! We can cut the lock silently, bluff our way past his goons, or drop straight through the skylight and break his jaw!"',
    choices: [
      {
        id: 'sq_zaun_fight',
        label: 'Drop through the skylight and duel Rust-Jaw head-on!',
        sublabel: 'Battle Arena Fight · Rescues Pip & Recruits Zaun Firelights',
        tone: 'crimson',
        triggerBattleId: 'sq_zaun_smuggler_boss',
      },
      {
        id: 'sq_zaun_stealth',
        label: 'Shadowstep the catwalk and unlock the cages unseen',
        sublabel: 'Shadowstep check (DC 13) · Bloodless Rescue',
        tone: 'teal',
        skillCheck: { skillKey: 'shadowstep', skillLabel: 'Shadowstep', ability: 'dex', dc: 13 },
        completeSideQuestId: 'sq_zaun_smugglers',
        recruitAllyId: 'courier_nyx',
        setFlags: { sq_zaun_smugglers_done: true, ally_zaun_recruited: true },
        trustDelta: { courier_nyx: 2 },
        warReadinessDelta: 8,
        reward: { xp: 150, bpXp: 115, goldGears: 70, itemName: 'Nyx’s Firelight Signal Flare' },
        nextSceneId: 'zaun_sidequest_resolved',
        failDamageHp: 6,
      },
      {
        id: 'sq_zaun_intimidate',
        label: 'Bluff that Piltover’s Enforcer airships are surrounding Sump 9',
        sublabel: 'Dread check (DC 13)',
        tone: 'violet',
        skillCheck: { skillKey: 'dread', skillLabel: 'Dread', ability: 'cha', dc: 13 },
        completeSideQuestId: 'sq_zaun_smugglers',
        recruitAllyId: 'courier_nyx',
        setFlags: { sq_zaun_smugglers_done: true, ally_zaun_recruited: true },
        trustDelta: { courier_nyx: 2 },
        warReadinessDelta: 8,
        reward: { xp: 145, bpXp: 110, goldGears: 65, itemName: 'Nyx’s Firelight Signal Flare' },
        nextSceneId: 'zaun_sidequest_resolved',
      },
      {
        id: 'sq_zaun_retreat',
        label: 'Pull back and regroup at the rooftop',
        tone: 'emerald',
        nextSceneId: 'zaun_talk_nyx',
      },
    ],
  },
  zaun_sidequest_resolved: {
    id: 'zaun_sidequest_resolved',
    regionId: 'zaun',
    chapter: 2,
    title: 'Sworn Firelights · Pip Rescued!',
    locationLabel: 'Zaun · Firelight Safe-House',
    npcId: 'courier_nyx',
    mood: 'triumph',
    text:
      'Pip leaps into Nyx’s arms as cheers echo through the Firelight hideout. Nyx wipes her eyes quickly and grins up at you, pressing a gleaming green flare-pistol into your hand. "You’re officially family, champion. When you hit Noxus in the finale, fire that flare—me and every hoverboard in Zaun will drop right out of the clouds!"',
    choices: [
      {
        id: 'zaun_sq_finish_claim',
        label: 'Accept the Firelights’ Oath (+14 War Readiness · Ally Recruited)',
        sublabel: 'Unlocks Nyx’s Firelight Combat Assist in Chapter 10!',
        tone: 'gold',
        completeSideQuestId: 'sq_zaun_smugglers',
        recruitAllyId: 'courier_nyx',
        setFlags: { sq_zaun_smugglers_done: true, ally_zaun_recruited: true },
        trustDelta: { courier_nyx: 2 },
        nextSceneId: 'zaun_aftermath',
      },
    ],
  },

  // ---------------- BILGEWATER: MULTI-TURN MAREN, EXPLORATION & MUTINY SIDE QUEST ----------------
  bilgewater_talk_maren: {
    id: 'bilgewater_talk_maren',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'Deckside Parley · Captain Maren Blacktide',
    locationLabel: 'Bilgewater · Brigantine Iron Wake',
    npcId: 'captain_maren',
    mood: 'alliance',
    text:
      'Captain Maren boots a coil of wet anchor-chain aside and sizes you up with salt-stung eyes. "Another hero chasing glowing iron rocks, eh? Half the Slaughter Docks are whispering that the Iron Revenant’s fleet rises at midnight. Before I risk my ship’s keel for you, tell me what makes you different from every fool who fed the jaull-fish last week."',
    choices: [
      {
        id: 'maren_bold',
        label: '“Because I’m not asking for charity—I’m offering you first dibs on sinking necromancers.”',
        sublabel: 'Bold Wit · +1 Maren Trust',
        tone: 'gold',
        trustDelta: { captain_maren: 1 },
        nextSceneId: 'bilgewater_talk_maren_deep',
      },
      {
        id: 'maren_respect',
        label: '“I’ve heard how you saved three fishing crews from the Harrowing. Runeterra needs captains like you.”',
        sublabel: 'Respect & Bond · +1 Maren Trust',
        tone: 'emerald',
        trustDelta: { captain_maren: 1 },
        nextSceneId: 'bilgewater_talk_maren_deep',
      },
      {
        id: 'maren_dread',
        label: 'Challenge her stare down without blinking',
        sublabel: 'Dread check (DC 12) · Impress the Crew',
        tone: 'crimson',
        skillCheck: { skillKey: 'dread', skillLabel: 'Dread', ability: 'cha', dc: 12 },
        trustDelta: { captain_maren: 2 },
        reward: { xp: 60, bpXp: 40 },
        nextSceneId: 'bilgewater_talk_maren_deep',
      },
      {
        id: 'maren_sq_direct',
        label: 'Ask about the mutiny brewing among her crew',
        sublabel: 'Start Maren’s Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'bilgewater_sidequest_mutiny',
      },
      {
        id: 'maren_main_lead',
        label: 'Sail straight for Dead Man’s Reef (Runestone II)',
        sublabel: 'Main Story Lead',
        tone: 'teal',
        nextSceneId: 'bilgewater_arrival',
      },
      {
        id: 'maren_explore',
        label: 'Walk the Slaughter Docks for hidden salvage',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'bilgewater_explore_docks',
      },
    ],
  },
  bilgewater_talk_maren_deep: {
    id: 'bilgewater_talk_maren_deep',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'Maren’s Burden · Traitors Beneath Deck',
    locationLabel: 'Bilgewater · Captain’s Cabin',
    npcId: 'captain_maren',
    mood: 'danger',
    text:
      'Maren uncorks dark rum and lowers her voice. "You’ve got spine—I’ll give you that. Truth is, my First Mate Briggs has been taking cursed iron sovereigns from Mordekaiser’s recruiters, trying to turn half my free captains into ghost-corsairs. Help me break his mutiny on Pier 7, and the *Iron Wake* sails straight up the Noxian river with cannons blazing!"',
    choices: [
      {
        id: 'maren_start_mutiny',
        label: '“Grab your cutlass, Captain—let’s crash Briggs’s secret meeting.”',
        sublabel: 'Start Loyalty Side Quest: The Ghost-Hulk Mutiny',
        tone: 'crimson',
        nextSceneId: 'bilgewater_sidequest_mutiny',
      },
      {
        id: 'maren_fund_fleet',
        label: 'Pay off her crew’s hazard shares out of pocket (45 GG)',
        sublabel: 'Requires 45 GG · Instant Bilgewater Fleet Recruitment',
        tone: 'gold',
        requireGold: 45,
        recruitAllyId: 'captain_maren',
        setFlags: { ally_bilgewater_recruited: true },
        trustDelta: { captain_maren: 2 },
        reward: { xp: 90, bpXp: 65 },
        nextSceneId: 'bilgewater_aftermath',
      },
      {
        id: 'maren_back_reef',
        label: 'Head for the Drowned Iron Anchor first',
        tone: 'teal',
        nextSceneId: 'bilgewater_arrival',
      },
    ],
  },
  bilgewater_explore_docks: {
    id: 'bilgewater_explore_docks',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'Explore District · Leviathan Bone-Yard',
    locationLabel: 'Bilgewater · Slaughter Docks',
    npcId: 'barkeep_grimm',
    mood: 'mystery',
    text:
      'Beneath the towering ribcage of a freshly carved sea-leviathan, you spot a half-sunken Noxian cargo chest tangled in glowing kelp. One-Eyed Grimm whistles from a nearby barrel: "Careful, friend—harbor sharks and sticky fingers both love floating chests."',
    choices: [
      {
        id: 'bilge_exp_grip',
        label: 'Haul the heavy chest up onto the pier by main strength',
        sublabel: 'Iron Grip check (DC 12)',
        tone: 'gold',
        skillCheck: { skillKey: 'ironGrip', skillLabel: 'Iron Grip', ability: 'str', dc: 12 },
        reward: { goldGears: 55, silverSerpents: 25, xp: 65, bpXp: 40 },
        nextSceneId: 'bilgewater_talk_maren',
      },
      {
        id: 'bilge_exp_sense',
        label: 'Scan the pier for Iron Cult smugglers watching the drop',
        sublabel: 'Sharp Senses check · +5 War Readiness',
        tone: 'teal',
        skillCheck: { skillKey: 'sharpSenses', skillLabel: 'Sharp Senses', ability: 'wis', dc: 12 },
        warReadinessDelta: 5,
        reward: { xp: 75, bpXp: 50, goldGears: 30 },
        nextSceneId: 'bilgewater_talk_maren',
      },
      {
        id: 'bilge_exp_back',
        label: 'Return to Captain Maren’s pier',
        tone: 'emerald',
        nextSceneId: 'bilgewater_talk_maren',
      },
    ],
  },
  bilgewater_sidequest_mutiny: {
    id: 'bilgewater_sidequest_mutiny',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'Loyalty Side Quest · The Ghost-Hulk Mutiny',
    locationLabel: 'Bilgewater · Lantern Pier 7',
    npcId: 'captain_maren',
    mood: 'danger',
    text:
      'First Mate Briggs "Iron-Hook" stands atop a powder barrel waving a glowing teal ledger in front of twenty uneasy sailors. "Why bleed for free captains when the Iron Lord makes you immortal?!" Maren’s knuckles whiten on her pistol. "Give the word, partner—do we duel the rat or turn his own crew against him?"',
    choices: [
      {
        id: 'sq_bilge_duel',
        label: 'Challenge Briggs to a deckside duel in front of the crew!',
        sublabel: 'Battle Arena Fight · Recruits Bilgewater Free Fleet',
        tone: 'crimson',
        triggerBattleId: 'sq_bilgewater_mutineer',
      },
      {
        id: 'sq_bilge_truth',
        label: 'Expose the cursed soul-binding clause in Briggs’s ledger',
        sublabel: 'Deduction check (DC 13) · Turn the Crew',
        tone: 'teal',
        skillCheck: { skillKey: 'deduction', skillLabel: 'Deduction', ability: 'int', dc: 13 },
        completeSideQuestId: 'sq_bilgewater_mutiny',
        recruitAllyId: 'captain_maren',
        setFlags: { sq_bilgewater_mutiny_done: true, ally_bilgewater_recruited: true },
        trustDelta: { captain_maren: 2 },
        warReadinessDelta: 8,
        reward: { xp: 165, bpXp: 125, goldGears: 85, itemName: 'Blacktide Fleet Signal Horn' },
        nextSceneId: 'bilgewater_sidequest_resolved',
      },
      {
        id: 'sq_bilge_back',
        label: 'Slip away and come back ready for a fight',
        tone: 'emerald',
        nextSceneId: 'bilgewater_talk_maren',
      },
    ],
  },
  bilgewater_sidequest_resolved: {
    id: 'bilgewater_sidequest_resolved',
    regionId: 'bilgewater',
    chapter: 3,
    title: 'The Free Fleet Swears In!',
    locationLabel: 'Bilgewater · Brigantine Iron Wake',
    npcId: 'captain_maren',
    mood: 'triumph',
    text:
      'The sailors toss Briggs’s cursed coins into the black surf and hoist Captain Maren’s crimson pennant high. Maren claps a heavy hand onto your shoulder. "You saved my ship and my crew’s souls. Take this brass Signal Horn—blow it at the Immortal Bastion and our broadsides will tear Mordekaiser’s ramparts to splinters!"',
    choices: [
      {
        id: 'bilge_sq_claim',
        label: 'Accept the Bilgewater Fleet Pact (+15 War Readiness · Ally Recruited)',
        sublabel: 'Unlocks Iron Wake Broadside Assist in Chapter 10!',
        tone: 'gold',
        completeSideQuestId: 'sq_bilgewater_mutiny',
        recruitAllyId: 'captain_maren',
        setFlags: { sq_bilgewater_mutiny_done: true, ally_bilgewater_recruited: true },
        trustDelta: { captain_maren: 2 },
        nextSceneId: 'bilgewater_aftermath',
      },
    ],
  },

  // ---------------- DEMACIA: MULTI-TURN ALDRIC, EXPLORATION & CURSED SHRINE ----------------
  demacia_talk_aldric: {
    id: 'demacia_talk_aldric',
    regionId: 'demacia',
    chapter: 4,
    title: 'Vanguard Council · Commander Aldric Crownguard',
    locationLabel: 'Demacia · Silvermere Courtyard',
    npcId: 'commander_aldric',
    mood: 'alliance',
    text:
      'Commander Aldric lowers his sun-gleaming visor as golden light washes across the white petricite towers. "Our borders are strained, traveler, and the High Council doubts a foreign myth of an Iron Revenant. Yet my own sentries heard metal whispering beneath our southern shrine last night. Speak plainly—why should Demacia commit its Vanguard to Noxus?"',
    choices: [
      {
        id: 'aldric_honor',
        label: '“If the Bastion falls to Mordekaiser, no border wall in Demacia will hold back Mitna Rachnun.”',
        sublabel: 'Diplomacy check · +2 Aldric Trust',
        tone: 'gold',
        skillCheck: { skillKey: 'diplomacy', skillLabel: 'Diplomacy', ability: 'cha', dc: 12 },
        trustDelta: { commander_aldric: 2 },
        nextSceneId: 'demacia_talk_aldric_deep',
      },
      {
        id: 'aldric_empathy',
        label: '“I know you’re trying to keep your soldiers alive. Fight beside us so we end this before it reaches your homes.”',
        sublabel: 'Empathy · +1 Aldric Trust',
        tone: 'emerald',
        trustDelta: { commander_aldric: 1 },
        nextSceneId: 'demacia_talk_aldric_deep',
      },
      {
        id: 'aldric_tactics',
        label: 'Lay out the tactical vulnerability of Mordekaiser’s five-anchor network',
        sublabel: 'Tactics check (DC 12) · +5 War Readiness',
        tone: 'teal',
        skillCheck: { skillKey: 'tactics', skillLabel: 'Tactics', ability: 'int', dc: 12 },
        warReadinessDelta: 5,
        trustDelta: { commander_aldric: 1 },
        nextSceneId: 'demacia_talk_aldric_deep',
      },
      {
        id: 'aldric_shrine_sq',
        label: 'Investigate the Whispering Petricite Shrine right away',
        sublabel: 'Start Demacia Side Quest',
        tone: 'violet',
        nextSceneId: 'demacia_sidequest_shrine',
      },
      {
        id: 'aldric_explore',
        label: 'Patrol the Petricite Woods outside Silvermere',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'demacia_explore_forest',
      },
      {
        id: 'aldric_main',
        label: 'Visit the Petricite Relic Vault (Main Story)',
        tone: 'gold',
        nextSceneId: 'demacia_arrival',
      },
    ],
  },
  demacia_talk_aldric_deep: {
    id: 'demacia_talk_aldric_deep',
    regionId: 'demacia',
    chapter: 4,
    title: 'Aldric’s Vow · The Vanguard Banner',
    locationLabel: 'Demacia · Silvermere Keep',
    npcId: 'commander_aldric',
    mood: 'triumph',
    text:
      'Aldric removes his gauntlet and grips your forearm in a soldier’s clasp. "My sister always warned me that pride would blind Demacia when the true dark returned. Cleanse our Whispering Shrine—or stand with me here—and I will personally lead the Petricite Vanguard through the gates of Noxus beside you."',
    choices: [
      {
        id: 'aldric_recruit_now',
        label: 'Accept the Demacian Vanguard Oath (+15 War Readiness · Ally Recruited)',
        sublabel: 'Unlocks Petricite Shield-Wall Assist in Chapter 10!',
        tone: 'gold',
        recruitAllyId: 'commander_aldric',
        setFlags: { ally_demacia_recruited: true, petricite_blessing: true },
        trustDelta: { commander_aldric: 1 },
        reward: { xp: 95, bpXp: 70, healHp: 20 },
        nextSceneId: 'demacia_aftermath',
      },
      {
        id: 'aldric_go_shrine',
        label: 'Cleanse the Whispering Petricite Shrine first',
        sublabel: 'Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'demacia_sidequest_shrine',
      },
    ],
  },
  demacia_explore_forest: {
    id: 'demacia_explore_forest',
    regionId: 'demacia',
    chapter: 4,
    title: 'Explore District · The White-Bark Petricite Grove',
    locationLabel: 'Demacia · Ancient Petricite Forest',
    npcId: 'commander_aldric',
    mood: 'mystery',
    text:
      'Sunbeams pierce towering pale petricite trees. Embedded in an ancient trunk, you discover a silver-winged Demacian breastplate left by a legendary sentinel—and tracks of an Iron Cult scout circling the glade.',
    choices: [
      {
        id: 'dem_exp_track',
        label: 'Track the cult scout and recover their cipher scroll',
        sublabel: 'Wayfinding check (DC 12) · +5 War Readiness',
        tone: 'teal',
        skillCheck: { skillKey: 'wayfinding', skillLabel: 'Wayfinding', ability: 'wis', dc: 12 },
        warReadinessDelta: 5,
        reward: { xp: 70, bpXp: 45, goldGears: 40 },
        nextSceneId: 'demacia_talk_aldric',
      },
      {
        id: 'dem_exp_petricite',
        label: 'Harvest a fallen Petricite Bark Shard (Anti-Magic Ward)',
        sublabel: 'Wildlore check · Permanent Item',
        tone: 'gold',
        skillCheck: { skillKey: 'wildlore', skillLabel: 'Wildlore', ability: 'int', dc: 11 },
        reward: { itemName: 'Silvermere Petricite Talisman', xp: 60, bpXp: 40 },
        nextSceneId: 'demacia_talk_aldric',
      },
      {
        id: 'dem_exp_back',
        label: 'Return to Silvermere Courtyard',
        tone: 'emerald',
        nextSceneId: 'demacia_talk_aldric',
      },
    ],
  },
  demacia_sidequest_shrine: {
    id: 'demacia_sidequest_shrine',
    regionId: 'demacia',
    chapter: 4,
    title: 'Loyalty Side Quest · The Whispering Petricite Shrine',
    locationLabel: 'Demacia · Sunken Cloister',
    npcId: 'commander_aldric',
    mood: 'danger',
    text:
      'Green Ochnun chains have been driven around a white-stone shrine, choking its natural anti-magic aura and causing Demacian recruits nearby to hear Mordekaiser’s whispers in their dreams. Aldric raises his broadsword: "Break the iron sigil and the shrine’s light will wash over our whole Vanguard!"',
    choices: [
      {
        id: 'sq_dem_shatter',
        label: 'Shatter the iron chains with raw strength',
        sublabel: 'Siege-Break check (DC 13)',
        tone: 'crimson',
        skillCheck: { skillKey: 'siegeBreak', skillLabel: 'Siege-Break', ability: 'str', dc: 13 },
        completeSideQuestId: 'sq_demacia_shrine',
        recruitAllyId: 'commander_aldric',
        setFlags: { sq_demacia_shrine_done: true, ally_demacia_recruited: true, petricite_blessing: true },
        trustDelta: { commander_aldric: 2 },
        warReadinessDelta: 8,
        reward: { xp: 160, bpXp: 120, goldGears: 65, healHp: 25 },
        nextSceneId: 'demacia_aftermath',
      },
      {
        id: 'sq_dem_godlore',
        label: 'Invert the Ochnun ward so the petricite absorbs the curse',
        sublabel: 'Godlore check (DC 12)',
        tone: 'gold',
        skillCheck: { skillKey: 'godlore', skillLabel: 'Godlore', ability: 'int', dc: 12 },
        completeSideQuestId: 'sq_demacia_shrine',
        recruitAllyId: 'commander_aldric',
        setFlags: { sq_demacia_shrine_done: true, ally_demacia_recruited: true, petricite_blessing: true },
        trustDelta: { commander_aldric: 2 },
        warReadinessDelta: 8,
        reward: { xp: 165, bpXp: 125, goldGears: 65, restoreMana: 20 },
        nextSceneId: 'demacia_aftermath',
      },
      {
        id: 'sq_dem_back',
        label: 'Return to Silvermere Courtyard',
        tone: 'teal',
        nextSceneId: 'demacia_talk_aldric',
      },
    ],
  },

  // ---------------- FRELJORD: MULTI-TURN TORVALD, EXPLORATION & FROST-WOLF CAIRN ----------------
  freljord_talk_torvald: {
    id: 'freljord_talk_torvald',
    regionId: 'freljord',
    chapter: 5,
    title: 'Fireside Omens · Hearth-Seer Torvald',
    locationLabel: 'Freljord · Avarosan Longhouse',
    npcId: 'shaman_torvald',
    mood: 'alliance',
    text:
      'Hearth-Seer Torvald stirs a bubbling cauldron of elk broth, peering at you over frost-white brows. "Southern champions always rush into the snow wearing thin boots and big speeches. Sit. Warm your knuckles. The ice itself is groaning under Mordekaiser’s third Anchor—tell me, wolf, do you fight for glory, or so the hearth-fires stay lit?"',
    choices: [
      {
        id: 'torv_hearth',
        label: '“Glory doesn’t feed a village in winter. I fight so the hearths stay warm.”',
        sublabel: 'Wisdom & Bond · +2 Torvald Trust',
        tone: 'gold',
        trustDelta: { shaman_torvald: 2 },
        nextSceneId: 'freljord_talk_torvald_deep',
      },
      {
        id: 'torv_humor',
        label: '“Mostly I came for a bowl of that elk broth—and maybe to punch an iron warlord.”',
        sublabel: 'Humor · +1 Torvald Trust',
        tone: 'emerald',
        trustDelta: { shaman_torvald: 1 },
        reward: { healHp: 12 },
        nextSceneId: 'freljord_talk_torvald_deep',
      },
      {
        id: 'torv_hardiness',
        label: 'Drink his blistering Freljordian frost-brew without flinching',
        sublabel: 'Hardiness check (DC 12)',
        tone: 'teal',
        skillCheck: { skillKey: 'hardiness', skillLabel: 'Hardiness', ability: 'con', dc: 12 },
        trustDelta: { shaman_torvald: 2 },
        reward: { xp: 60, bpXp: 40, healHp: 15 },
        nextSceneId: 'freljord_talk_torvald_deep',
      },
      {
        id: 'torv_sq',
        label: 'Ask about the defiled Frost-Wolf Ancestor Cairn',
        sublabel: 'Start Freljord Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'freljord_sidequest_cairn',
      },
      {
        id: 'torv_explore',
        label: 'Scout the frozen glacier ridge for ancient relics',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'freljord_explore_glacier',
      },
      {
        id: 'torv_main',
        label: 'March to the Frost-Forged Anchor (Runestone III)',
        sublabel: 'Main Story Lead',
        tone: 'crimson',
        nextSceneId: 'freljord_arrival',
      },
    ],
  },
  freljord_talk_torvald_deep: {
    id: 'freljord_talk_torvald_deep',
    regionId: 'freljord',
    chapter: 5,
    title: 'Torvald’s Blessing · The Avarosan Hearth-Guard',
    locationLabel: 'Freljord · Avarosan Longhouse',
    npcId: 'shaman_torvald',
    mood: 'triumph',
    text:
      'Torvald chuckles deeply, painting a warm ember rune of Ornn across your palm. "Good answer, little wolf. You remind me of the old Iceborn before pride broke the tribes. Restore our Ancestor Cairn—or call upon us when the dark gates open—and my Avarosan Hearth-Guard will bring mountain fire to Noxus!"',
    choices: [
      {
        id: 'torv_recruit',
        label: 'Swear the Hearth Pact (+14 War Readiness · Ally Recruited)',
        sublabel: 'Unlocks Hearth-Ram’s Living Flame Heal Assist in Chapter 10!',
        tone: 'gold',
        recruitAllyId: 'shaman_torvald',
        setFlags: { ally_freljord_recruited: true, ornn_hearth_blessing: true },
        trustDelta: { shaman_torvald: 1 },
        reward: { xp: 90, bpXp: 65, healHp: 20 },
        nextSceneId: 'freljord_aftermath',
      },
      {
        id: 'torv_go_cairn',
        label: 'Restore the Frost-Wolf Ancestor Cairn',
        sublabel: 'Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'freljord_sidequest_cairn',
      },
    ],
  },
  freljord_explore_glacier: {
    id: 'freljord_explore_glacier',
    regionId: 'freljord',
    chapter: 5,
    title: 'Explore District · The Howling Mammoth Gorge',
    locationLabel: 'Freljord · True-Ice Chasm',
    npcId: 'shaman_torvald',
    mood: 'mystery',
    text:
      'Inside a wind-carved cave of glowing blue True Ice, you find an ancient hearth-brazier frozen shut beside a bundle of Frost-Guard war-horns.',
    choices: [
      {
        id: 'frel_exp_scout',
        label: 'Rekindle the forgotten brazier and claim the war-horn cache',
        sublabel: 'Scouting check (DC 12)',
        tone: 'gold',
        skillCheck: { skillKey: 'scouting', skillLabel: 'Scouting', ability: 'wis', dc: 12 },
        warReadinessDelta: 5,
        reward: { goldGears: 50, xp: 70, bpXp: 45 },
        nextSceneId: 'freljord_talk_torvald',
      },
      {
        id: 'frel_exp_back',
        label: 'Return to the warm Longhouse',
        tone: 'teal',
        nextSceneId: 'freljord_talk_torvald',
      },
    ],
  },
  freljord_sidequest_cairn: {
    id: 'freljord_sidequest_cairn',
    regionId: 'freljord',
    chapter: 5,
    title: 'Loyalty Side Quest · The Frost-Wolf Ancestor Cairn',
    locationLabel: 'Freljord · Summit of the Three Winds',
    npcId: 'shaman_torvald',
    mood: 'triumph',
    text:
      'High above the blizzard, iron cultists toppled the Avarosan ancestor stones to sever the tribes’ winter beacons. "Lift the keystone with me, champion," Torvald calls over the gale. "Let the mountain hear the hearth-hammer sing again!"',
    choices: [
      {
        id: 'sq_frel_lift',
        label: 'Raise the massive True-Ice keystone back into place',
        sublabel: 'Grit check (DC 13) · Complete Side Quest',
        tone: 'gold',
        skillCheck: { skillKey: 'grit', skillLabel: 'Grit', ability: 'str', dc: 13 },
        completeSideQuestId: 'sq_freljord_cairn',
        recruitAllyId: 'shaman_torvald',
        setFlags: { sq_freljord_cairn_done: true, ally_freljord_recruited: true, ornn_hearth_blessing: true },
        trustDelta: { shaman_torvald: 2 },
        warReadinessDelta: 8,
        reward: { xp: 170, bpXp: 130, goldGears: 75, itemName: 'Ember of the Hearth-Ram' },
        nextSceneId: 'freljord_aftermath',
      },
      {
        id: 'sq_frel_lore',
        label: 'Chant the ancient Hearth-Ram forging verse to mend the stones',
        sublabel: 'Godlore check (DC 12)',
        tone: 'teal',
        skillCheck: { skillKey: 'godlore', skillLabel: 'Godlore', ability: 'int', dc: 12 },
        completeSideQuestId: 'sq_freljord_cairn',
        recruitAllyId: 'shaman_torvald',
        setFlags: { sq_freljord_cairn_done: true, ally_freljord_recruited: true, ornn_hearth_blessing: true },
        trustDelta: { shaman_torvald: 2 },
        warReadinessDelta: 8,
        reward: { xp: 170, bpXp: 130, goldGears: 75, itemName: 'Ember of the Hearth-Ram' },
        nextSceneId: 'freljord_aftermath',
      },
      {
        id: 'sq_frel_back',
        label: 'Descend back to camp',
        tone: 'emerald',
        nextSceneId: 'freljord_talk_torvald',
      },
    ],
  },

  // ---------------- IONIA: MULTI-TURN SHIORI, EXPLORATION & SPIRIT LANTERNS ----------------
  ionia_talk_shiori: {
    id: 'ionia_talk_shiori',
    regionId: 'ionia',
    chapter: 6,
    title: 'Blossom Tea · Spirit-Weaver Shiori',
    locationLabel: 'Ionia · Navori Spirit Pavilion',
    npcId: 'elder_shiori',
    mood: 'alliance',
    text:
      'Spirit-Weaver Shiori pours pale green tea without spilling a drop as pink petals spiral across the wooden deck. "Noxian steel once scarred these hills, yet iron magic that devours souls is far crueler. Tell me, traveler—when you finally stand before the Iron Revenant’s throne, will you strike in rage, or in balance?"',
    choices: [
      {
        id: 'shiori_balance',
        label: '“Rage fades—balance endures. I’m here to free every soul he chained.”',
        sublabel: 'Harmony & Bond · +2 Shiori Trust',
        tone: 'emerald',
        trustDelta: { elder_shiori: 2 },
        nextSceneId: 'ionia_talk_shiori_deep',
      },
      {
        id: 'shiori_honest',
        label: '“A little of both, Elder. Sometimes balance needs a heavy swing.”',
        sublabel: 'Honest Wit · +1 Shiori Trust',
        tone: 'gold',
        trustDelta: { elder_shiori: 1 },
        nextSceneId: 'ionia_talk_shiori_deep',
      },
      {
        id: 'shiori_truth',
        label: 'Sense the quiet grief behind her calm smile',
        sublabel: 'Truth-Sense check (DC 12)',
        tone: 'violet',
        skillCheck: { skillKey: 'truthSense', skillLabel: 'Truth-Sense', ability: 'wis', dc: 12 },
        trustDelta: { elder_shiori: 2 },
        reward: { xp: 65, bpXp: 45 },
        nextSceneId: 'ionia_talk_shiori_deep',
      },
      {
        id: 'shiori_sq',
        label: 'Help restore the Severed Spirit Lanterns',
        sublabel: 'Start Ionia Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'ionia_sidequest_lanterns',
      },
      {
        id: 'shiori_explore',
        label: 'Walk the Ancient Blossom Ruins',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'ionia_explore_ruins',
      },
      {
        id: 'shiori_main',
        label: 'Pursue the Spirit-Torn Anchor (Runestone IV)',
        sublabel: 'Main Story Lead',
        tone: 'crimson',
        nextSceneId: 'ionia_arrival',
      },
    ],
  },
  ionia_talk_shiori_deep: {
    id: 'ionia_talk_shiori_deep',
    regionId: 'ionia',
    chapter: 6,
    title: 'Shiori’s Promise · Kinkou Blades Awakened',
    locationLabel: 'Ionia · Navori Spirit Pavilion',
    npcId: 'elder_shiori',
    mood: 'triumph',
    text:
      'Shiori smiles softly and ties a woven silk blossom charm around your wrist. "You carry a rare clarity, friend. Relight our Severed Lanterns—or summon us when the final bell tolls—and the Kinkou and Spirit Keepers will walk the veil straight into Noxus at your side."',
    choices: [
      {
        id: 'shiori_recruit',
        label: 'Accept the Ionian Spirit Pact (+14 War Readiness · Ally Recruited)',
        sublabel: 'Unlocks Spirit-Blossom Severance Assist in Chapter 10!',
        tone: 'gold',
        recruitAllyId: 'elder_shiori',
        setFlags: { ally_ionia_recruited: true, kinkou_ward: true },
        trustDelta: { elder_shiori: 1 },
        reward: { xp: 95, bpXp: 70, restoreMana: 20 },
        nextSceneId: 'ionia_aftermath',
      },
      {
        id: 'shiori_go_sq',
        label: 'Relight the Severed Spirit Lanterns',
        sublabel: 'Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'ionia_sidequest_lanterns',
      },
    ],
  },
  ionia_explore_ruins: {
    id: 'ionia_explore_ruins',
    regionId: 'ionia',
    chapter: 6,
    title: 'Explore District · The Moon-Stone Bamboo Ruins',
    locationLabel: 'Ionia · Forgotten Garden',
    npcId: 'elder_shiori',
    mood: 'mystery',
    text:
      'A spectral fox beckons you toward a sunken stone pool where golden koi circle an ancient scroll-case.',
    choices: [
      {
        id: 'ion_exp_int',
        label: 'Bow respectfully and follow the spirit fox to the hidden offering',
        sublabel: 'Intuition check (DC 12)',
        tone: 'violet',
        skillCheck: { skillKey: 'intuition', skillLabel: 'Intuition', ability: 'wis', dc: 12 },
        warReadinessDelta: 5,
        reward: { xp: 75, bpXp: 50, hexCrystals: 1, restoreMana: 20 },
        nextSceneId: 'ionia_talk_shiori',
      },
      {
        id: 'ion_exp_back',
        label: 'Return to the Tea Pavilion',
        tone: 'teal',
        nextSceneId: 'ionia_talk_shiori',
      },
    ],
  },
  ionia_sidequest_lanterns: {
    id: 'ionia_sidequest_lanterns',
    regionId: 'ionia',
    chapter: 6,
    title: 'Loyalty Side Quest · The Severed Spirit Lanterns',
    locationLabel: 'Ionia · Shrouded River Crossing',
    npcId: 'elder_shiori',
    mood: 'mystery',
    text:
      'Three sacred river lanterns have turned sickly green, trapping lost local spirits in endless circles. Shiori holds up a pure white flame: "Guide the lantern-song back to harmony and Ionia’s veil will mend—and send its strength with you to Noxus."',
    choices: [
      {
        id: 'sq_ion_rune',
        label: 'Weave the spirit flame back through all three lanterns',
        sublabel: 'Rune-Lore check (DC 13) · Complete Side Quest',
        tone: 'violet',
        skillCheck: { skillKey: 'runeLore', skillLabel: 'Rune-Lore', ability: 'int', dc: 13 },
        completeSideQuestId: 'sq_ionia_lanterns',
        recruitAllyId: 'elder_shiori',
        setFlags: { sq_ionia_lanterns_done: true, ally_ionia_recruited: true, kinkou_ward: true },
        trustDelta: { elder_shiori: 2 },
        warReadinessDelta: 8,
        reward: { xp: 175, bpXp: 135, goldGears: 80, itemName: 'Blossom Veil Lantern' },
        nextSceneId: 'ionia_aftermath',
      },
      {
        id: 'sq_ion_fleet',
        label: 'Leap across the river stones to relight all three before the mist closes',
        sublabel: 'Fleetfoot check (DC 13)',
        tone: 'teal',
        skillCheck: { skillKey: 'fleetfoot', skillLabel: 'Fleetfoot', ability: 'dex', dc: 13 },
        completeSideQuestId: 'sq_ionia_lanterns',
        recruitAllyId: 'elder_shiori',
        setFlags: { sq_ionia_lanterns_done: true, ally_ionia_recruited: true, kinkou_ward: true },
        trustDelta: { elder_shiori: 2 },
        warReadinessDelta: 8,
        reward: { xp: 175, bpXp: 135, goldGears: 80, itemName: 'Blossom Veil Lantern' },
        nextSceneId: 'ionia_aftermath',
      },
      {
        id: 'sq_ion_back',
        label: 'Return to Shiori’s Pavilion',
        tone: 'emerald',
        nextSceneId: 'ionia_talk_shiori',
      },
    ],
  },

  // ---------------- SHADOW ISLES: MULTI-TURN KAELEN, EXPLORATION & SENTINEL PATROL ----------------
  shadow_talk_kaelen: {
    id: 'shadow_talk_kaelen',
    regionId: 'shadow_isles',
    chapter: 7,
    title: 'Lantern Watch · Sentinel Kaelen',
    locationLabel: 'Shadow Isles · Helia Relic Beacon',
    npcId: 'sentinel_kaelen',
    mood: 'danger',
    text:
      'Sentinel Kaelen checks the glowing relic-stone cylinder of his rifle as the Black Mist hisses against the lamp circle. "Most sensible folks sail *away* from the Shadow Isles, partner. You walked right into the fog looking for a fight with Mordekaiser’s toughest dread-knight. Tell me—either you’ve got nerves of petricite, or a death wish. Which is it?"',
    choices: [
      {
        id: 'kael_solidarity',
        label: '“Neither—I refuse to leave a Sentinel holding this line alone.”',
        sublabel: 'Bond & Loyalty · +2 Kaelen Trust',
        tone: 'emerald',
        trustDelta: { sentinel_kaelen: 2 },
        nextSceneId: 'shadow_talk_kaelen_deep',
      },
      {
        id: 'kael_joke',
        label: '“Look, the weather in Freljord wasn’t much friendlier anyway.”',
        sublabel: 'Dark Humor · +1 Kaelen Trust',
        tone: 'gold',
        trustDelta: { sentinel_kaelen: 1 },
        nextSceneId: 'shadow_talk_kaelen_deep',
      },
      {
        id: 'kael_scout',
        label: 'Point out the weak flicker in the Mist where the cult anchors converge',
        sublabel: 'Sharp Senses check (DC 13)',
        tone: 'teal',
        skillCheck: { skillKey: 'sharpSenses', skillLabel: 'Sharp Senses', ability: 'wis', dc: 13 },
        warReadinessDelta: 5,
        trustDelta: { sentinel_kaelen: 1 },
        nextSceneId: 'shadow_talk_kaelen_deep',
      },
      {
        id: 'kael_sq',
        label: 'Help Kaelen rescue the Lost Sentinel Watch',
        sublabel: 'Start Shadow Isles Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'shadow_sidequest_patrol',
      },
      {
        id: 'kael_explore',
        label: 'Search the sunken Helian Vaults for Relic-Stones',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'shadow_explore_vaults',
      },
      {
        id: 'kael_main',
        label: 'Storm the Black Mist Anchor (Runestone V)',
        sublabel: 'Main Story Lead',
        tone: 'crimson',
        nextSceneId: 'shadow_arrival',
      },
    ],
  },
  shadow_talk_kaelen_deep: {
    id: 'shadow_talk_kaelen_deep',
    regionId: 'shadow_isles',
    chapter: 7,
    title: 'Kaelen’s Oath · Sentinels of Light',
    locationLabel: 'Shadow Isles · Helia Relic Beacon',
    npcId: 'sentinel_kaelen',
    mood: 'triumph',
    text:
      'Kaelen gives a rare, fierce grin and slaps a spare relic-crystal into his rifle. "Alright, champion—you’ve earned my respect. Help me bring my missing patrol out of the catacombs—or sound the call when you hit Noxus—and the Sentinels of Light will carve a blinding corridor straight through Mordekaiser’s iron army!"',
    choices: [
      {
        id: 'kael_recruit',
        label: 'Accept the Sentinels of Light Pact (+14 War Readiness · Ally Recruited)',
        sublabel: 'Unlocks Relic-Light Piercing Shot Assist in Chapter 10!',
        tone: 'gold',
        recruitAllyId: 'sentinel_kaelen',
        setFlags: { ally_shadow_recruited: true },
        trustDelta: { sentinel_kaelen: 1 },
        reward: { xp: 105, bpXp: 80, hexCrystals: 1 },
        nextSceneId: 'shadow_aftermath',
      },
      {
        id: 'kael_go_sq',
        label: 'Rescue the Lost Sentinel Watch first',
        sublabel: 'Loyalty Side Quest',
        tone: 'violet',
        nextSceneId: 'shadow_sidequest_patrol',
      },
    ],
  },
  shadow_explore_vaults: {
    id: 'shadow_explore_vaults',
    regionId: 'shadow_isles',
    chapter: 7,
    title: 'Explore District · Shattered Library of Helia',
    locationLabel: 'Shadow Isles · Marble Catacombs',
    npcId: 'sentinel_kaelen',
    mood: 'mystery',
    text:
      'Beneath collapsed ivory arches, a faint white lantern still burns over a dead archivist’s reliquary.',
    choices: [
      {
        id: 'shad_exp_old',
        label: 'Recover the untouched Helian Relic Records & Coin',
        sublabel: 'Old Records check (DC 12)',
        tone: 'gold',
        skillCheck: { skillKey: 'oldRecords', skillLabel: 'Old Records', ability: 'int', dc: 12 },
        warReadinessDelta: 5,
        reward: { goldGears: 70, xp: 85, bpXp: 55, hexCrystals: 1 },
        nextSceneId: 'shadow_talk_kaelen',
      },
      {
        id: 'shad_exp_back',
        label: 'Retreat to the safe beacon',
        tone: 'teal',
        nextSceneId: 'shadow_talk_kaelen',
      },
    ],
  },
  shadow_sidequest_patrol: {
    id: 'shadow_sidequest_patrol',
    regionId: 'shadow_isles',
    chapter: 7,
    title: 'Loyalty Side Quest · The Lost Sentinel Watch',
    locationLabel: 'Shadow Isles · Sunken Causeway',
    npcId: 'sentinel_kaelen',
    mood: 'danger',
    text:
      'Two young Sentinel initiates are pinned atop a crumbling belltower as spectral chains coil up the stairs! Kaelen aims his rifle: "Cover the steps or throw a flare-line—if we pull them clear, our whole coastal garrison joins your crusade!"',
    choices: [
      {
        id: 'sq_shad_evasion',
        label: 'Sprint through the wraith-fire and pull both Sentinels to safety',
        sublabel: 'Evasion Reflex check (DC 13) · Complete Side Quest',
        tone: 'teal',
        skillCheck: { skillKey: 'evasion', skillLabel: 'Evasion Reflex', ability: 'dex', dc: 13 },
        completeSideQuestId: 'sq_shadow_patrol',
        recruitAllyId: 'sentinel_kaelen',
        setFlags: { sq_shadow_patrol_done: true, ally_shadow_recruited: true },
        trustDelta: { sentinel_kaelen: 2 },
        warReadinessDelta: 9,
        reward: { xp: 190, bpXp: 145, goldGears: 95, itemName: 'Helian Dawn Beacon' },
        nextSceneId: 'shadow_aftermath',
      },
      {
        id: 'sq_shad_heal',
        label: 'Channel radiant focus to mend their failing relic-wards',
        sublabel: "Healer's Hand check (DC 13)",
        tone: 'emerald',
        skillCheck: { skillKey: 'healersHand', skillLabel: "Healer's Hand", ability: 'wis', dc: 13 },
        completeSideQuestId: 'sq_shadow_patrol',
        recruitAllyId: 'sentinel_kaelen',
        setFlags: { sq_shadow_patrol_done: true, ally_shadow_recruited: true },
        trustDelta: { sentinel_kaelen: 2 },
        warReadinessDelta: 9,
        reward: { xp: 190, bpXp: 145, goldGears: 95, itemName: 'Helian Dawn Beacon' },
        nextSceneId: 'shadow_aftermath',
      },
      {
        id: 'sq_shad_back',
        label: 'Pull back to the Beacon first',
        tone: 'gold',
        nextSceneId: 'shadow_talk_kaelen',
      },
    ],
  },

  // ---------------- NOXUS: MULTI-TURN VELIA, CHAPTER 9 SIEGE ROAD & CHAPTER 10 ALLIANCE FINALE ----------------
  noxus_talk_velia: {
    id: 'noxus_talk_velia',
    regionId: 'noxus',
    chapter: 9,
    title: 'Velvet & Iron · Pale Envoy Velia',
    locationLabel: 'Noxus · Shadowed Colonnade',
    npcId: 'envoy_velia',
    mood: 'mystery',
    text:
      'Pale Envoy Velia steps effortlessly out of a flickering torch-shadow, crimson petals drifting from her collar. "Bravo, champion. You survived Zaun’s smog, Bilgewater’s sharks, and Demacia’s lectures—honestly, the lectures were the deadliest part. Now you stand before the Immortal Bastion. Shall we strike a civil bargain, or do you prefer charging straight into Dread-General Kaelor’s halberd?"',
    choices: [
      {
        id: 'velia_pact',
        label: '“Name your terms, Velia. If the Black Rose opens the back gate, we keep Mordekaiser buried.”',
        sublabel: 'Pragmatic Alliance · +1 Velia Trust',
        tone: 'violet',
        trustDelta: { envoy_velia: 1 },
        nextSceneId: 'noxus_ch9_siege_road',
      },
      {
        id: 'velia_wit',
        label: '“Careful—keep helping me like this and people will accuse the Black Rose of having a conscience.”',
        sublabel: 'Sharp Wit · +2 Velia Trust',
        tone: 'gold',
        trustDelta: { envoy_velia: 2 },
        nextSceneId: 'noxus_ch9_siege_road',
      },
      {
        id: 'velia_guile',
        label: 'Out-bluff her into handing over the Bastion’s secret tunnel keys',
        sublabel: 'Guile check (DC 14) · Recruit Black Rose Pact',
        tone: 'teal',
        skillCheck: { skillKey: 'guile', skillLabel: 'Guile', ability: 'cha', dc: 14 },
        recruitAllyId: 'envoy_velia',
        setFlags: { ally_noxus_recruited: true },
        trustDelta: { envoy_velia: 2 },
        warReadinessDelta: 8,
        reward: { xp: 130, bpXp: 95 },
        nextSceneId: 'noxus_ch9_siege_road',
      },
      {
        id: 'velia_explore',
        label: 'Scout the Noxian War-Road supply carts',
        sublabel: 'District Exploration',
        tone: 'teal',
        nextSceneId: 'noxus_explore_warroad',
      },
      {
        id: 'velia_ch9',
        label: 'Advance to Chapter 9: The Siege Road Vanguard',
        sublabel: 'Weaken Mordekaiser’s forces before the Finale',
        tone: 'crimson',
        nextSceneId: 'noxus_ch9_siege_road',
      },
      {
        id: 'velia_ch10',
        label: 'Enter Chapter 10: The Iron Citadel Finale!',
        sublabel: 'Rally Recruited Allies & Confront Vornak',
        tone: 'crimson',
        nextSceneId: 'noxus_ch10_alliance_rally',
      },
    ],
  },
  noxus_explore_warroad: {
    id: 'noxus_explore_warroad',
    regionId: 'noxus',
    chapter: 9,
    title: 'Explore District · The Torchlit Siege Road',
    locationLabel: 'Noxus · Black-Iron Supply Yard',
    npcId: 'envoy_velia',
    mood: 'danger',
    text:
      'Armored war-wagons stacked with soul-iron runes sit unguarded while cult engineers argue over a broken axle. Sabotaging this shipment will strip armor directly off Mordekaiser’s final garrison!',
    choices: [
      {
        id: 'nox_exp_sabotage',
        label: 'Plant a volatile hex-charge inside the soul-iron supply cart',
        sublabel: 'Shadowstep check (DC 13) · Weakens Chapter 10 Boss!',
        tone: 'crimson',
        skillCheck: { skillKey: 'shadowstep', skillLabel: 'Shadowstep', ability: 'dex', dc: 13 },
        setFlags: { sabotaged_iron_supply: true },
        warReadinessDelta: 8,
        reward: { xp: 110, bpXp: 85, goldGears: 60 },
        nextSceneId: 'noxus_ch9_siege_road',
      },
      {
        id: 'nox_exp_back',
        label: 'Slip back to Velia’s colonnade',
        tone: 'teal',
        nextSceneId: 'noxus_talk_velia',
      },
    ],
  },
  noxus_ch9_siege_road: {
    id: 'noxus_ch9_siege_road',
    regionId: 'noxus',
    chapter: 9,
    title: 'Chapter IX · The Siege Road to Noxus',
    locationLabel: 'Noxus · Outer Gate of the Immortal Bastion',
    npcId: 'envoy_velia',
    mood: 'danger',
    text:
      'Green lightning splits the clouds above the Immortal Bastion. Blocking the obsidian bridge stands Dread-General Kaelor, Mordekaiser’s towering Vanguard Lieutenant, rallying spectral siege-knights. Velia fans a deck of crimson sigil cards: "Break Kaelor here, champion, and the Bastion’s outer wards collapse—crippling Vornak before Chapter 10 even begins!"',
    choices: [
      {
        id: 'ch9_fight_kaelor',
        label: 'Charge the Obsidian Bridge — Duel Dread-General Kaelor!',
        sublabel: 'Chapter 9 Boss Fight · Drops Relic Halberd & Weakens Finale Boss',
        tone: 'crimson',
        advanceChapterTo: 9,
        triggerBattleId: 'boss_noxus_lieutenant',
      },
      {
        id: 'ch9_velia_ally',
        label: 'Seal the Black Rose Pact so Velia strikes beside you in Chapter 10',
        sublabel: 'Recruits Pale Envoy Velia (+12 War Readiness)',
        tone: 'violet',
        advanceChapterTo: 9,
        recruitAllyId: 'envoy_velia',
        setFlags: { ally_noxus_recruited: true },
        trustDelta: { envoy_velia: 2 },
        reward: { xp: 90, bpXp: 70 },
        nextSceneId: 'noxus_ch9_siege_road',
      },
      {
        id: 'ch9_skip_to_ch10',
        label: 'Bypass the bridge through Velia’s secret gate to Chapter 10!',
        sublabel: 'Proceed straight to the Iron Citadel Finale',
        tone: 'gold',
        advanceChapterTo: 10,
        nextSceneId: 'noxus_ch10_alliance_rally',
      },
      {
        id: 'ch9_roam_piltover',
        label: 'Return to Piltover War Council to recruit more allies first',
        sublabel: 'Overland travel to Piltover',
        tone: 'teal',
        travelToRegion: 'piltover',
      },
    ],
  },
  noxus_ch9_victory: {
    id: 'noxus_ch9_victory',
    regionId: 'noxus',
    chapter: 9,
    title: 'Chapter IX Cleared · The Siege Road Falls!',
    locationLabel: 'Noxus · Shattered Bridge of Iron',
    npcId: 'envoy_velia',
    mood: 'triumph',
    text:
      'Dread-General Kaelor’s spectral armor collapses into hollow clattering plate! Across the bridge, the obsidian doors of the Immortal Bastion groan open, revealing the emerald storm swirling around Vornak, Aspect of the Iron Revenant. Velia applauds slowly: "Magnificent. Kaelor’s fall just tore a massive gap in Vornak’s soul-shield. Your allies are at the gates—Chapter 10 awaits."',
    choices: [
      {
        id: 'ch9_to_ch10_rally',
        label: 'March into Chapter X · Rally Your Recruited Allies!',
        sublabel: 'Complete Side Quest & Enter the Grand Finale',
        tone: 'gold',
        advanceChapterTo: 10,
        completeSideQuestId: 'sq_noxus_sabotage',
        recruitAllyId: 'envoy_velia',
        setFlags: { defeated_noxus_lieutenant: true, sq_noxus_sabotage_done: true, ally_noxus_recruited: true },
        warReadinessDelta: 12,
        reward: { healHp: 30, restoreMana: 20 },
        nextSceneId: 'noxus_ch10_alliance_rally',
      },
    ],
  },
  noxus_ch10_alliance_rally: {
    id: 'noxus_ch10_alliance_rally',
    regionId: 'noxus',
    chapter: 10,
    title: 'Chapter X · The Iron Citadel Finale (Allies Assemble!)',
    locationLabel: 'Noxus · Heart of the Immortal Bastion',
    npcId: 'herald_mordekaiser',
    mood: 'iron',
    text:
      'The sky rips open in blinding emerald fire as Vornak, Aspect of the Iron Revenant, descends upon the shattered dais, raising the echoes of Nightfall! Yet you do not stand alone—horn blasts, Firelight flares, Demacian shield-walls, and Piltover Hextech beams erupt across the battlements as every companion and faction you recruited across Runeterra charges into the courtyard beside you! Every recruited ally unlocks a real tactical Combat Assist button in the final battle!',
    choices: [
      {
        id: 'ch10_speak_true_name',
        label: 'Roar Mordekaiser’s Mortal Name — “SAHN-UZAL!” — and Lead the Charge!',
        sublabel: 'Shakes the Bastion & launches the Chapter 10 Final Boss Fight!',
        tone: 'crimson',
        advanceChapterTo: 10,
        setFlags: { spoke_true_name_finale: true },
        triggerBattleId: 'boss_mordekaiser_herald',
      },
      {
        id: 'ch10_inspire_allies',
        label: 'Raise your weapon to rally your recruited allies (+20 HP & +15 Mana)',
        sublabel: 'Full battle preparation before engaging Vornak',
        tone: 'gold',
        advanceChapterTo: 10,
        reward: { healHp: 20, restoreMana: 15 },
        triggerBattleId: 'boss_mordekaiser_herald',
      },
      {
        id: 'ch10_return_siege',
        label: 'Step back to Noxus Siege Road (Prepare or Recruit More Allies)',
        tone: 'teal',
        nextSceneId: 'noxus_ch9_siege_road',
      },
    ],
  },

  // ===========================================================================
  // EXPANDED WORLD MAP REGIONS: SHURIMA, MOUNT TARGON, IXTAL, BANDLE CITY, ICATHIA, HOWLING ABYSS
  // ===========================================================================

  // ---------------- SHURIMA (SUN DISC RUINS) ----------------
  shurima_arrival: {
    id: 'shurima_arrival',
    regionId: 'shurima',
    chapter: 3,
    title: 'Shurima · Shadow of the Sun Disc',
    locationLabel: 'Shurima · Sun Disc Plaza',
    npcId: 'seeker_azira',
    mood: 'mystery',
    text:
      'Golden dust dances across the reborn plaza beneath the hovering Sun Disc. Sun-Seeker Azira shields her eyes against the noon glare as you approach, unrolling a solar-gold scroll etched with Ochnun wards. "Even here in the Great Sai, the earth trembles when Mordekaiser’s iron anchors pulse," she says. "Help us realign the buried Solar Prism and Shurima’s sun-steel will answer your call against the Bastion."',
    choices: [
      {
        id: 'shurima_talk_azira_btn',
        label: 'Speak with Sun-Seeker Azira about the ancient Ascended records',
        sublabel: 'Build Companion Bond & uncover Ochnun lore',
        tone: 'gold',
        nextSceneId: 'shurima_talk_azira',
      },
      {
        id: 'shurima_explore_btn',
        label: 'Explore the Shuriman Caravan Bazaar & Sunken Colonnade',
        sublabel: 'Scavenge relics, trade, or read sandstone carvings',
        tone: 'teal',
        nextSceneId: 'shurima_explore_dunes',
      },
      {
        id: 'shurima_sq_btn',
        label: 'Take Side Quest: Relight the Solar Prism (+War Readiness & Loot)',
        sublabel: 'Descend into the Sun-Vault beneath the plaza',
        tone: 'emerald',
        nextSceneId: 'shurima_sidequest_prism',
      },
      {
        id: 'shurima_travel_targon',
        label: 'Cross the western desert pass toward Mount Targon',
        sublabel: 'Overland travel to Mount Targon',
        tone: 'violet',
        travelToRegion: 'targon',
      },
      {
        id: 'shurima_travel_ixtal',
        label: 'Follow the oasis trails southeast into Ixtal',
        sublabel: 'Overland travel to Ixtal',
        tone: 'teal',
        travelToRegion: 'ixtal',
      },
    ],
  },
  shurima_talk_azira: {
    id: 'shurima_talk_azira',
    regionId: 'shurima',
    chapter: 3,
    title: 'Sun-Seeker Azira · Scrolls of the Sun-Kings',
    locationLabel: 'Shurima · Sunken Archive',
    npcId: 'seeker_azira',
    mood: 'alliance',
    text:
      'Azira pours cool mint tea inside a shaded sandstone alcove. "My grandfather swore the Iron Revenant once marched as far south as the desert borders before his first fall," she murmurs, tapping a cracked bronze astrolabe. "His death-iron hates pure sunlight and living gold. If you carry a Shuriman Sun-Charm into Noxus, his spectral armor will crack faster than dry clay."',
    choices: [
      {
        id: 'shurima_azira_decode',
        label: 'Help Azira cross-reference the Ochnun script with Shuriman glyphs',
        sublabel: 'Rune-Lore (INT) DC 12 · Grants Clue, +2 Trust & XP',
        tone: 'teal',
        skillCheck: { skillKey: 'runeLore', skillLabel: 'Rune-Lore', ability: 'int', dc: 12 },
        trustDelta: { seeker_azira: 2 },
        addClue: 'Shuriman Solar Law: Pure celestial or sun-forged light disrupts Mordekaiser’s spectral iron plating.',
        warReadinessDelta: 5,
        reward: { xp: 70, bpXp: 55, goldGears: 30 },
        nextSceneId: 'shurima_arrival',
        failSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_azira_promise',
        label: 'Pledge to protect Shurima’s archives from Iron Cult looters',
        sublabel: '+1 Trust & Restorative Oasis Tonic (+15 HP)',
        tone: 'emerald',
        trustDelta: { seeker_azira: 1 },
        reward: { xp: 40, healHp: 15, restoreMana: 10 },
        nextSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_azira_back',
        label: 'Return to Sun Disc Plaza',
        tone: 'gold',
        nextSceneId: 'shurima_arrival',
      },
    ],
  },
  shurima_explore_dunes: {
    id: 'shurima_explore_dunes',
    regionId: 'shurima',
    chapter: 3,
    title: 'Caravan Bazaar & Sunken Colonnade',
    locationLabel: 'Shurima · Golden Market',
    npcId: 'seeker_azira',
    mood: 'mystery',
    text:
      'Silk canopies snap above spice merchants, mirage-weavers, and relic brokers. At the edge of a half-buried temple column, a gleaming brass reliquary pokes out of wind-swept sand while a shrewd merchant offers a battered Sun-Forged Scimitar.',
    choices: [
      {
        id: 'shurima_excavate_reliquary',
        label: 'Excavate the half-buried Ascended reliquary carefully',
        sublabel: 'Sharp Senses (WIS) DC 12 · Find Gold Gears & Hex Crystal',
        tone: 'gold',
        forbidFlag: 'shurima_reliquary_looted',
        skillCheck: { skillKey: 'sharpSenses', skillLabel: 'Sharp Senses', ability: 'wis', dc: 12 },
        setFlags: { shurima_reliquary_looted: true },
        reward: { xp: 65, bpXp: 45, goldGears: 55, hexCrystals: 1 },
        nextSceneId: 'shurima_arrival',
        failSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_buy_scimitar',
        label: 'Purchase the Sun-Forged Scimitar from the desert smith (65 GG)',
        sublabel: '1d10+1 Radiant/Slashing Melee Weapon',
        tone: 'emerald',
        requireGold: 65,
        forbidFlag: 'shurima_scimitar_bought',
        setFlags: { shurima_scimitar_bought: true },
        reward: {
          xp: 45,
          weapon: {
            name: 'Shuriman Sun-Forged Scimitar',
            category: 'Melee',
            damageDice: '1d10+1',
            damageType: 'Radiant Slashing',
            keyAbility: 'dex',
            properties: 'Finesse, Sun-Tempered',
          },
        },
        nextSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_explore_back',
        label: 'Return to Sun Disc Plaza',
        tone: 'teal',
        nextSceneId: 'shurima_arrival',
      },
    ],
  },
  shurima_sidequest_prism: {
    id: 'shurima_sidequest_prism',
    regionId: 'shurima',
    chapter: 4,
    title: 'Side Quest · Relight the Solar Prism',
    locationLabel: 'Shurima · Vault of the Sun-Lens',
    npcId: 'seeker_azira',
    mood: 'triumph',
    text:
      'Deep beneath the plaza, three massive golden mirrors have fallen out of alignment, choking the Vault’s sunbeam. Turning the colossal sandstone gears takes either raw brawn or precise arcane geometry.',
    choices: [
      {
        id: 'shurima_prism_brawn',
        label: 'Heave the colossal sandstone mirror-wheel into alignment',
        sublabel: 'Brute Force (STR) DC 13 · +8 War Readiness & Sun-Charm',
        tone: 'gold',
        forbidFlag: 'sq_shurima_sundisc_done',
        skillCheck: { skillKey: 'bruteForce', skillLabel: 'Brute Force', ability: 'str', dc: 13 },
        completeSideQuestId: 'sq_shurima_sundisc',
        setFlags: { sq_shurima_sundisc_done: true },
        trustDelta: { seeker_azira: 2 },
        warReadinessDelta: 8,
        reward: { xp: 120, bpXp: 95, goldGears: 75, itemName: 'Shuriman Solar Prism Charm' },
        nextSceneId: 'shurima_arrival',
        failDamageHp: 6,
        failSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_prism_arcana',
        label: 'Calibrate the crystal mirror-angles using Hextech optics',
        sublabel: 'Deduction (INT) DC 12 · +8 War Readiness & Sun-Charm',
        tone: 'teal',
        forbidFlag: 'sq_shurima_sundisc_done',
        skillCheck: { skillKey: 'deduction', skillLabel: 'Deduction', ability: 'int', dc: 12 },
        completeSideQuestId: 'sq_shurima_sundisc',
        setFlags: { sq_shurima_sundisc_done: true },
        trustDelta: { seeker_azira: 2 },
        warReadinessDelta: 8,
        reward: { xp: 120, bpXp: 95, goldGears: 75, itemName: 'Shuriman Solar Prism Charm' },
        nextSceneId: 'shurima_arrival',
        failSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_prism_done',
        label: 'Bask in the restored Solar Prism’s golden beam (+20 HP & +15 Mana)',
        sublabel: 'Sanctuary rest unlocked',
        tone: 'emerald',
        requireFlag: 'sq_shurima_sundisc_done',
        reward: { healHp: 20, restoreMana: 15 },
        nextSceneId: 'shurima_arrival',
      },
      {
        id: 'shurima_prism_back',
        label: 'Ascend back to Sun Disc Plaza',
        tone: 'violet',
        nextSceneId: 'shurima_arrival',
      },
    ],
  },

  // ---------------- MOUNT TARGON (CELESTIAL PEAK) ----------------
  targon_arrival: {
    id: 'targon_arrival',
    regionId: 'targon',
    chapter: 4,
    title: 'Mount Targon · Above the Sea of Clouds',
    locationLabel: 'Mount Targon · Silver Spire Ridge',
    npcId: 'stargazer_lyra',
    mood: 'mystery',
    text:
      'Thin mountain air crackles with starlight as the colossal spire of Mount Targon pierces an ocean of silver clouds. Solari Stargazer Lyra lowers her brass telescope. "The constellations have begun to bleed green around the northern crown," she warns. "Mordekaiser’s anchors are dragging Runeterra’s ley-lines out of orbit. Climb with purpose, traveler—the Peak rewards those who endure."',
    choices: [
      {
        id: 'targon_talk_btn',
        label: 'Consult Solari Stargazer Lyra on the celestial omens',
        sublabel: 'Build Bond & gain celestial insight',
        tone: 'violet',
        nextSceneId: 'targon_talk_lyra',
      },
      {
        id: 'targon_explore_btn',
        label: 'Explore the Pilgrim Ridge & Moonlit Shrine',
        sublabel: 'Meditate beneath the stars or search pilgrim cairns',
        tone: 'teal',
        nextSceneId: 'targon_explore_ridge',
      },
      {
        id: 'targon_sq_btn',
        label: 'Take Side Quest: Recover the Fallen Star-Shard (+War Readiness)',
        sublabel: 'Scale the cliffside impact crater',
        tone: 'gold',
        nextSceneId: 'targon_sidequest_starfall',
      },
      {
        id: 'targon_travel_shurima',
        label: 'Descend the eastern cliffs toward Shurima',
        sublabel: 'Overland travel to Shurima',
        tone: 'gold',
        travelToRegion: 'shurima',
      },
      {
        id: 'targon_travel_demacia',
        label: 'Sail north along the western coast to Demacia',
        sublabel: 'Overland travel to Demacia',
        tone: 'emerald',
        travelToRegion: 'demacia',
      },
    ],
  },
  targon_talk_lyra: {
    id: 'targon_talk_lyra',
    regionId: 'targon',
    chapter: 4,
    title: 'Stargazer Lyra · The Shifting Constellations',
    locationLabel: 'Mount Targon · Observatory Ledge',
    npcId: 'stargazer_lyra',
    mood: 'alliance',
    text:
      'Lyra adjusts a shimmering silver astrolabe toward the horizon. "Both Solari and Lunari watch the same sky tonight," she says softly. "When mortal ambition tries to enslave death itself, even the Aspects take notice. Gaze through my lens—tell me what constellation answers your spirit."',
    choices: [
      {
        id: 'targon_lyra_godlore',
        label: 'Read the Aspect of War & Protector constellations alongside Lyra',
        sublabel: 'Godlore (INT) DC 12 · +2 Trust, Clue & +5 War Readiness',
        tone: 'violet',
        skillCheck: { skillKey: 'godlore', skillLabel: 'Godlore', ability: 'int', dc: 12 },
        trustDelta: { stargazer_lyra: 2 },
        warReadinessDelta: 5,
        addClue: 'Targonian Omen: When all five Soul Anchors break, celestial starlight weakens the Immortal Bastion’s dome.',
        reward: { xp: 75, bpXp: 60, hexCrystals: 1 },
        nextSceneId: 'targon_arrival',
        failSceneId: 'targon_arrival',
      },
      {
        id: 'targon_lyra_meditate',
        label: 'Share silent starlight vigil (+18 HP & +18 Mana)',
        sublabel: '+1 Trust & full celestial focus',
        tone: 'teal',
        trustDelta: { stargazer_lyra: 1 },
        reward: { xp: 35, healHp: 18, restoreMana: 18 },
        nextSceneId: 'targon_arrival',
      },
      {
        id: 'targon_lyra_back',
        label: 'Return to Silver Spire Ridge',
        tone: 'gold',
        nextSceneId: 'targon_arrival',
      },
    ],
  },
  targon_explore_ridge: {
    id: 'targon_explore_ridge',
    regionId: 'targon',
    chapter: 4,
    title: 'Pilgrim Ridge & Moonlit Shrine',
    locationLabel: 'Mount Targon · Twin Shrines',
    npcId: 'stargazer_lyra',
    mood: 'mystery',
    text:
      'Carved marble steps wind between a golden Solari brazier and a silver Lunari pool. Offerings left by climbers—star-forged rings, braided ropes, and glowing moon-vials—glint in the frost.',
    choices: [
      {
        id: 'targon_drink_moonpool',
        label: 'Drink from the tranquil Lunari reflection pool',
        sublabel: 'Intuition (WIS) DC 11 · Restore full spirit & gain XP',
        tone: 'violet',
        skillCheck: { skillKey: 'intuition', skillLabel: 'Intuition', ability: 'wis', dc: 11 },
        reward: { xp: 60, bpXp: 45, healHp: 25, restoreMana: 25 },
        nextSceneId: 'targon_arrival',
        failSceneId: 'targon_arrival',
      },
      {
        id: 'targon_explore_back',
        label: 'Step back to Silver Spire Ridge',
        tone: 'gold',
        nextSceneId: 'targon_arrival',
      },
    ],
  },
  targon_sidequest_starfall: {
    id: 'targon_sidequest_starfall',
    regionId: 'targon',
    chapter: 5,
    title: 'Side Quest · The Fallen Star-Shard',
    locationLabel: 'Mount Targon · Meteorite Ledge',
    npcId: 'stargazer_lyra',
    mood: 'triumph',
    text:
      'A blazing sapphire meteor struck the upper switchback at dawn, wedged between razor-slick ice ledges. Recovering its core before mountain storms bury it will infuse your arsenal with celestial steel!',
    choices: [
      {
        id: 'targon_climb_shard',
        label: 'Free-climb the icy switchback to claim the Star-Shard',
        sublabel: 'Fleetfoot (DEX) DC 13 · +9 War Readiness & Celestial Relic',
        tone: 'gold',
        forbidFlag: 'sq_targon_starfall_done',
        skillCheck: { skillKey: 'fleetfoot', skillLabel: 'Fleetfoot', ability: 'dex', dc: 13 },
        completeSideQuestId: 'sq_targon_starfall',
        setFlags: { sq_targon_starfall_done: true },
        trustDelta: { stargazer_lyra: 2 },
        warReadinessDelta: 9,
        reward: {
          xp: 135,
          bpXp: 105,
          goldGears: 85,
          hexCrystals: 2,
          itemName: 'Targonian Star-Shard Talisman',
        },
        nextSceneId: 'targon_arrival',
        failDamageHp: 7,
        failSceneId: 'targon_arrival',
      },
      {
        id: 'targon_endure_gale',
        label: 'Brace through the mountain gale and haul it up by iron pitons',
        sublabel: 'Hardiness (CON) DC 13 · +9 War Readiness & Celestial Relic',
        tone: 'teal',
        forbidFlag: 'sq_targon_starfall_done',
        skillCheck: { skillKey: 'hardiness', skillLabel: 'Hardiness', ability: 'con', dc: 13 },
        completeSideQuestId: 'sq_targon_starfall',
        setFlags: { sq_targon_starfall_done: true },
        trustDelta: { stargazer_lyra: 2 },
        warReadinessDelta: 9,
        reward: {
          xp: 135,
          bpXp: 105,
          goldGears: 85,
          hexCrystals: 2,
          itemName: 'Targonian Star-Shard Talisman',
        },
        nextSceneId: 'targon_arrival',
        failDamageHp: 7,
        failSceneId: 'targon_arrival',
      },
      {
        id: 'targon_shard_back',
        label: 'Return to Silver Spire Ridge',
        tone: 'violet',
        nextSceneId: 'targon_arrival',
      },
    ],
  },

  // ---------------- IXTAL (IXAOCAN VEIL) ----------------
  ixtal_arrival: {
    id: 'ixtal_arrival',
    regionId: 'ixtal',
    chapter: 4,
    title: 'Ixtal · Beyond the Emerald Wall',
    locationLabel: 'Ixtal · Ixaocan Jade Terrace',
    npcId: 'weaver_kael',
    mood: 'mystery',
    text:
      'Mist parts across towering jade pyramids entwined with cascading jungle waterfalls. Axiom-Weaver Kael hovers a ring of river-water and molten stone effortlessly between his palms. "Few outsiders reach Ixaocan uninvited," he remarks with cool curiosity. "Yet our earth-axioms shudder with an unnatural iron resonance from the north. Speak plainly, traveler."',
    choices: [
      {
        id: 'ixtal_talk_btn',
        label: 'Parley with Axiom-Weaver Kael about elemental defense',
        sublabel: 'Build Bond & learn Yun Tal axioms',
        tone: 'emerald',
        nextSceneId: 'ixtal_talk_kael',
      },
      {
        id: 'ixtal_explore_btn',
        label: 'Explore the Hanging Canopy Bridges & Jade Gardens',
        sublabel: 'Harvest rare botanicals or inspect elemental statues',
        tone: 'teal',
        nextSceneId: 'ixtal_explore_canopy',
      },
      {
        id: 'ixtal_sq_btn',
        label: 'Take Side Quest: Harmonize the Elemental Ley-Pillar',
        sublabel: 'Calm a corrupted jungle conduit (+War Readiness & Loot)',
        tone: 'gold',
        nextSceneId: 'ixtal_sidequest_axioms',
      },
      {
        id: 'ixtal_travel_shurima',
        label: 'Trek northwest back into Shurima',
        sublabel: 'Overland travel to Shurima',
        tone: 'gold',
        travelToRegion: 'shurima',
      },
      {
        id: 'ixtal_travel_icathia',
        label: 'Scout southwest toward the Void-scarred wastes of Icathia',
        sublabel: 'Overland travel to Icathia',
        tone: 'violet',
        travelToRegion: 'icathia',
      },
    ],
  },
  ixtal_talk_kael: {
    id: 'ixtal_talk_kael',
    regionId: 'ixtal',
    chapter: 4,
    title: 'Axiom-Weaver Kael · Secrets of the Yun Tal',
    locationLabel: 'Ixtal · Elemental Rotunda',
    npcId: 'weaver_kael',
    mood: 'alliance',
    text:
      'Kael traces a geometric circle in floating jade dust. "Ixtal survived the Rune Wars and the Void by mastering equilibrium," he explains. "Earth binds fire; river tempers stone. Show me you respect elemental discipline, and I will teach you a counter-axiom that shatters dark-iron wards."',
    choices: [
      {
        id: 'ixtal_kael_diplomacy',
        label: 'Convince Kael that Mordekaiser’s return threatens Ixaocan too',
        sublabel: 'Diplomacy (CHA) DC 12 · +2 Trust & +6 War Readiness',
        tone: 'emerald',
        skillCheck: { skillKey: 'diplomacy', skillLabel: 'Diplomacy', ability: 'cha', dc: 12 },
        trustDelta: { weaver_kael: 2 },
        warReadinessDelta: 6,
        addClue: 'Ixtali Axiom: Elemental stone and living canopy magic resist necrotic soul-drain.',
        reward: { xp: 75, bpXp: 55, goldGears: 40 },
        nextSceneId: 'ixtal_arrival',
        failSceneId: 'ixtal_arrival',
      },
      {
        id: 'ixtal_kael_rest',
        label: 'Rest beside the emerald hot-springs (+20 HP & +15 Mana)',
        tone: 'teal',
        trustDelta: { weaver_kael: 1 },
        reward: { healHp: 20, restoreMana: 15 },
        nextSceneId: 'ixtal_arrival',
      },
      {
        id: 'ixtal_kael_back',
        label: 'Return to Ixaocan Jade Terrace',
        tone: 'gold',
        nextSceneId: 'ixtal_arrival',
      },
    ],
  },
  ixtal_explore_canopy: {
    id: 'ixtal_explore_canopy',
    regionId: 'ixtal',
    chapter: 4,
    title: 'Hanging Canopy Bridges & Jade Gardens',
    locationLabel: 'Ixtal · Upper Rainforest',
    npcId: 'weaver_kael',
    mood: 'mystery',
    text:
      'Luminous orchids bloom across ancient stone aqueducts while crested drakes glide between canopy spires. A cluster of rare Sun-Jade herbs thrives right beside a roaring waterfall.',
    choices: [
      {
        id: 'ixtal_harvest_herbs',
        label: 'Harvest luminous Ixtali Sun-Jade herbs for potent alchemy',
        sublabel: 'Wildlore (INT) DC 11 · Brew Elixir & gain Gold/XP',
        tone: 'emerald',
        forbidFlag: 'ixtal_herbs_picked',
        skillCheck: { skillKey: 'wildlore', skillLabel: 'Wildlore', ability: 'int', dc: 11 },
        setFlags: { ixtal_herbs_picked: true },
        reward: { xp: 65, bpXp: 50, goldGears: 45, itemName: 'Ixtali Jade-Mist Elixir' },
        nextSceneId: 'ixtal_arrival',
        failSceneId: 'ixtal_arrival',
      },
      {
        id: 'ixtal_explore_back',
        label: 'Return to Jade Terrace',
        tone: 'teal',
        nextSceneId: 'ixtal_arrival',
      },
    ],
  },
  ixtal_sidequest_axioms: {
    id: 'ixtal_sidequest_axioms',
    regionId: 'ixtal',
    chapter: 5,
    title: 'Side Quest · Harmonize the Elemental Ley-Pillar',
    locationLabel: 'Ixtal · Deep Canopy Obelisk',
    npcId: 'weaver_kael',
    mood: 'triumph',
    text:
      'An emerald obelisk deep in the jungle hums violently—its water and earth axioms tangled by dark iron static pulsing from Noxus! Channeling the proper sequence will cleanse the ley-pillar and empower your weapon.',
    choices: [
      {
        id: 'ixtal_harmonize_runelore',
        label: 'Weave River, Earth, and Flame axioms into harmonic balance',
        sublabel: 'Rune-Lore (INT) DC 13 · +8 War Readiness & Jade Weapon',
        tone: 'emerald',
        forbidFlag: 'sq_ixtal_axioms_done',
        skillCheck: { skillKey: 'runeLore', skillLabel: 'Rune-Lore', ability: 'int', dc: 13 },
        completeSideQuestId: 'sq_ixtal_axioms',
        setFlags: { sq_ixtal_axioms_done: true },
        trustDelta: { weaver_kael: 2 },
        warReadinessDelta: 8,
        reward: {
          xp: 125,
          bpXp: 100,
          goldGears: 80,
          weapon: {
            name: 'Ixtali Axiom-Chakram',
            category: 'Ranged',
            damageDice: '1d10+2',
            damageType: 'Elemental Slashing',
            keyAbility: 'dex',
            properties: 'Returning, Elemental',
          },
        },
        nextSceneId: 'ixtal_arrival',
        failDamageHp: 6,
        failSceneId: 'ixtal_arrival',
      },
      {
        id: 'ixtal_harmonize_back',
        label: 'Return to Ixaocan Jade Terrace',
        tone: 'gold',
        nextSceneId: 'ixtal_arrival',
      },
    ],
  },

  // ---------------- BANDLE CITY (SPIRIT GLADE) ----------------
  bandle_arrival: {
    id: 'bandle_arrival',
    regionId: 'bandle_city',
    chapter: 2,
    title: 'Bandle City · Through the Shimmering Glade',
    locationLabel: 'Bandle City · Lantern Square',
    npcId: 'keeper_pip',
    mood: 'alliance',
    text:
      'With a pop of violet dandelion sparks, you step out of a hollow willow into Bandle City! Floating brass lanterns bob over cozy mushroom roofs while Portal-Keeper Pip salutes briskly with an oversized compass. "Welcome, tall-friend! Our Bandlewood portals have been hiccupping all week because of some grumpy iron-armor fellow in Noxus! Care for a berry tart and a shortcut?"',
    choices: [
      {
        id: 'bandle_talk_btn',
        label: 'Chat with Portal-Keeper Pip about Yordle shortcuts & rumors',
        sublabel: 'Build Bond & uncover Bandle Scout intel',
        tone: 'violet',
        nextSceneId: 'bandle_talk_pip',
      },
      {
        id: 'bandle_explore_btn',
        label: 'Browse the Whimsical Bandle Bazaar & Bakery',
        sublabel: 'Sample enchanted tarts or trade for curios',
        tone: 'gold',
        nextSceneId: 'bandle_explore_market',
      },
      {
        id: 'bandle_sq_btn',
        label: 'Take Side Quest: Mend the Mischievous Portal Compass',
        sublabel: 'Catch runaway spirit-sparks (+War Readiness & Loot)',
        tone: 'emerald',
        nextSceneId: 'bandle_sidequest_portals',
      },
      {
        id: 'bandle_travel_piltover',
        label: 'Hop a Bandlewood portal straight back to Piltover',
        sublabel: 'Overland portal travel to Piltover',
        tone: 'teal',
        travelToRegion: 'piltover',
      },
      {
        id: 'bandle_travel_abyss',
        label: 'Step through the northern frost-gate to the Howling Abyss',
        sublabel: 'Overland travel to Howling Abyss',
        tone: 'teal',
        travelToRegion: 'howling_abyss',
      },
    ],
  },
  bandle_talk_pip: {
    id: 'bandle_talk_pip',
    regionId: 'bandle_city',
    chapter: 2,
    title: 'Portal-Keeper Pip · Map of Hidden Doors',
    locationLabel: 'Bandle City · Scout Watchtower',
    npcId: 'keeper_pip',
    mood: 'alliance',
    text:
      'Pip spreads a glowing map that literally giggles when poked. "Bandle Scouts see EVERYTHING, tall-friend! Iron cultists hate Yordle magic because you can’t chain up a doorway that decides to walk away! Help me calibrate my compass needles and our scouts will slip healing supplies straight to your coalition!"',
    choices: [
      {
        id: 'bandle_pip_charm',
        label: 'Swap adventure tales and trade scout badges with Pip',
        sublabel: 'Charm (CHA) DC 10 · +2 Trust & +5 War Readiness',
        tone: 'violet',
        skillCheck: { skillKey: 'charm', skillLabel: 'Charm', ability: 'cha', dc: 10 },
        trustDelta: { keeper_pip: 2 },
        warReadinessDelta: 5,
        addClue: 'Bandle Scout Intel: Hidden Spirit-Glade doors bypass enemy roadblocks when supply lines grow tight.',
        reward: { xp: 60, bpXp: 50, goldGears: 35 },
        nextSceneId: 'bandle_arrival',
        failSceneId: 'bandle_arrival',
      },
      {
        id: 'bandle_pip_tart',
        label: 'Accept a warm Star-Berry Tart (+22 HP & +15 Mana)',
        tone: 'emerald',
        trustDelta: { keeper_pip: 1 },
        reward: { healHp: 22, restoreMana: 15 },
        nextSceneId: 'bandle_arrival',
      },
      {
        id: 'bandle_pip_back',
        label: 'Return to Lantern Square',
        tone: 'gold',
        nextSceneId: 'bandle_arrival',
      },
    ],
  },
  bandle_explore_market: {
    id: 'bandle_explore_market',
    regionId: 'bandle_city',
    chapter: 2,
    title: 'Bandlewood Curio Market',
    locationLabel: 'Bandle City · Toadstool Arcade',
    npcId: 'keeper_pip',
    mood: 'mystery',
    text:
      'Clockwork butterflies flutter around shelves of bottled giggles, singing teapots, and genuine hex-glade trinkets. A bespectacled Yordle tinker waves a sparkling charm at you.',
    choices: [
      {
        id: 'bandle_buy_charm',
        label: 'Buy a Pocket Bandle-Bell Charm (40 GG)',
        sublabel: 'Lucky Spirit-Realm Curio + XP',
        tone: 'gold',
        requireGold: 40,
        forbidFlag: 'bandle_bell_bought',
        setFlags: { bandle_bell_bought: true },
        reward: { xp: 55, bpXp: 45, itemName: 'Pocket Bandle-Bell Charm' },
        nextSceneId: 'bandle_arrival',
      },
      {
        id: 'bandle_explore_back',
        label: 'Return to Lantern Square',
        tone: 'teal',
        nextSceneId: 'bandle_arrival',
      },
    ],
  },
  bandle_sidequest_portals: {
    id: 'bandle_sidequest_portals',
    regionId: 'bandle_city',
    chapter: 3,
    title: 'Side Quest · Catch the Runaway Portal Sparks',
    locationLabel: 'Bandle City · Whispering Meadow',
    npcId: 'keeper_pip',
    mood: 'triumph',
    text:
      'Three mischievous violet portal-sparks have escaped Pip’s brass compass and are turning meadow toadstools into tiny floating teacups! Snag them cleanly before they open a doorway into a Noxian barracks!',
    choices: [
      {
        id: 'bandle_catch_quickhand',
        label: 'Snatch all three dancing sparks mid-air with lightning reflexes',
        sublabel: 'Quickhand (DEX) DC 11 · +7 War Readiness & Yordle Reward',
        tone: 'violet',
        forbidFlag: 'sq_bandle_portals_done',
        skillCheck: { skillKey: 'quickhand', skillLabel: 'Quickhand', ability: 'dex', dc: 11 },
        completeSideQuestId: 'sq_bandle_portals',
        setFlags: { sq_bandle_portals_done: true },
        trustDelta: { keeper_pip: 2 },
        warReadinessDelta: 7,
        reward: { xp: 105, bpXp: 85, goldGears: 65, itemName: 'Bandle Scout Wayfarer Cloak' },
        nextSceneId: 'bandle_arrival',
        failSceneId: 'bandle_arrival',
      },
      {
        id: 'bandle_catch_back',
        label: 'Return to Lantern Square',
        tone: 'gold',
        nextSceneId: 'bandle_arrival',
      },
    ],
  },

  // ---------------- ICATHIA (THE VOID RIFT) ----------------
  icathia_arrival: {
    id: 'icathia_arrival',
    regionId: 'icathia',
    chapter: 6,
    title: 'Icathia · Edge of the Violet Abyss',
    locationLabel: 'Icathia · Horizon Watch Outpost',
    npcId: 'watcher_zarek',
    mood: 'danger',
    text:
      'The sky turns bruised amethyst over sunken sandstone arches and pulsing violet fissures. Rift-Watcher Zarek racks a glowing Nether-blade beside a warded campfire. "Keep your boots off the purple salt," he mutters. "Iron Cult scouts crept down here last moon trying to splice Void-matter into their Runestones. If those two nightmares ever shake hands, Runeterra is finished."',
    choices: [
      {
        id: 'icathia_talk_btn',
        label: 'Debrief with Rift-Watcher Zarek on Iron Cult sightings',
        sublabel: 'Build Bond & gain high-tier tactical intel',
        tone: 'violet',
        nextSceneId: 'icathia_talk_zarek',
      },
      {
        id: 'icathia_explore_btn',
        label: 'Scout the Sunken Amphitheater & Salt Fissures',
        sublabel: 'Track cultist footprints or salvage Void-glass',
        tone: 'crimson',
        nextSceneId: 'icathia_explore_wastes',
      },
      {
        id: 'icathia_sq_btn',
        label: 'Take Side Quest: Seal the Ochnun-Void Fracture (+10 War Readiness)',
        sublabel: 'High-stakes arcane containment mission',
        tone: 'gold',
        nextSceneId: 'icathia_sidequest_rift',
      },
      {
        id: 'icathia_travel_shurima',
        label: 'Retreat north across the dunes to Shurima',
        sublabel: 'Overland travel to Shurima',
        tone: 'gold',
        travelToRegion: 'shurima',
      },
      {
        id: 'icathia_travel_shadow',
        label: 'Charter a dark-water skiff east toward the Shadow Isles',
        sublabel: 'Overland travel to Shadow Isles',
        tone: 'teal',
        travelToRegion: 'shadow_isles',
      },
    ],
  },
  icathia_talk_zarek: {
    id: 'icathia_talk_zarek',
    regionId: 'icathia',
    chapter: 6,
    title: 'Rift-Watcher Zarek · Two Hells Colliding',
    locationLabel: 'Icathia · Horizon Watch Camp',
    npcId: 'watcher_zarek',
    mood: 'danger',
    text:
      'Zarek tosses a blackened Ochnun medallion onto the camp crate. "Took that off a dead cultist before a Xer’Sai dragged him under," he says grimly. "Good news? Even the Void hates Mordekaiser’s orderly iron chains. Bad news? Their ritual cracked a minor fissure half a mile south."',
    choices: [
      {
        id: 'icathia_zarek_tactics',
        label: 'Review Horizon Watch containment maps with Zarek',
        sublabel: 'Tactics (INT) DC 13 · +2 Trust, Clue & +6 War Readiness',
        tone: 'violet',
        skillCheck: { skillKey: 'tactics', skillLabel: 'Tactics', ability: 'int', dc: 13 },
        trustDelta: { watcher_zarek: 2 },
        warReadinessDelta: 6,
        addClue: 'Icathian Discovery: Iron Cult attempts to harness Void-energy backfired, leaving their southern relays exposed.',
        reward: { xp: 90, bpXp: 70, goldGears: 55 },
        nextSceneId: 'icathia_arrival',
        failSceneId: 'icathia_arrival',
      },
      {
        id: 'icathia_zarek_back',
        label: 'Return to Horizon Watch Outpost',
        tone: 'gold',
        nextSceneId: 'icathia_arrival',
      },
    ],
  },
  icathia_explore_wastes: {
    id: 'icathia_explore_wastes',
    regionId: 'icathia',
    chapter: 6,
    title: 'Sunken Amphitheater of Icathia',
    locationLabel: 'Icathia · Shattered Colonnade',
    npcId: 'watcher_zarek',
    mood: 'danger',
    text:
      'Purple crystal tendrils hum over broken marble seating where Icathian mages once debated eternity. Amid the rubble rests an abandoned Iron Cult field-satchel pulsing with stabilized Hex Crystals.',
    choices: [
      {
        id: 'icathia_salvage_satchel',
        label: 'Slip past the humming Rift-Crystals to claim the cult satchel',
        sublabel: 'Shadowstep (DEX) DC 13 · High Gold & 2 Hex Crystals',
        tone: 'violet',
        forbidFlag: 'icathia_satchel_looted',
        skillCheck: { skillKey: 'shadowstep', skillLabel: 'Shadowstep', ability: 'dex', dc: 13 },
        setFlags: { icathia_satchel_looted: true },
        reward: { xp: 85, bpXp: 65, goldGears: 75, hexCrystals: 2 },
        nextSceneId: 'icathia_arrival',
        failDamageHp: 8,
        failSceneId: 'icathia_arrival',
      },
      {
        id: 'icathia_explore_back',
        label: 'Return to Horizon Watch Outpost',
        tone: 'teal',
        nextSceneId: 'icathia_arrival',
      },
    ],
  },
  icathia_sidequest_rift: {
    id: 'icathia_sidequest_rift',
    regionId: 'icathia',
    chapter: 7,
    title: 'Side Quest · Seal the Ochnun-Void Fracture',
    locationLabel: 'Icathia · The Violet Seam',
    npcId: 'watcher_zarek',
    mood: 'iron',
    text:
      'A jagged six-foot tear hovers above an iron cult stake, leaking emerald death-smoke and violet Void-static in equal measure! Ripping out the corrupted stake and collapsing the seam will protect the entire southern continent.',
    choices: [
      {
        id: 'icathia_seal_force',
        label: 'Shatter the Ochnun stake and slam the ward-stone shut',
        sublabel: 'Siege-Break (STR) DC 14 · +10 War Readiness & Void-Tempered Gear',
        tone: 'crimson',
        forbidFlag: 'sq_icathia_rift_done',
        skillCheck: { skillKey: 'siegeBreak', skillLabel: 'Siege-Break', ability: 'str', dc: 14 },
        completeSideQuestId: 'sq_icathia_rift',
        setFlags: { sq_icathia_rift_done: true },
        trustDelta: { watcher_zarek: 2 },
        warReadinessDelta: 10,
        reward: { xp: 160, bpXp: 125, goldGears: 105, hexCrystals: 2, itemName: 'Void-Ward Nullstone' },
        nextSceneId: 'icathia_arrival',
        failDamageHp: 9,
        failSceneId: 'icathia_arrival',
      },
      {
        id: 'icathia_seal_arcana',
        label: 'Invert the Ochnun sigil so the fracture collapses inward',
        sublabel: 'Cryptography (INT) DC 14 · +10 War Readiness & Void-Ward Nullstone',
        tone: 'violet',
        forbidFlag: 'sq_icathia_rift_done',
        skillCheck: { skillKey: 'cryptography', skillLabel: 'Cryptography', ability: 'int', dc: 14 },
        completeSideQuestId: 'sq_icathia_rift',
        setFlags: { sq_icathia_rift_done: true },
        trustDelta: { watcher_zarek: 2 },
        warReadinessDelta: 10,
        reward: { xp: 160, bpXp: 125, goldGears: 105, hexCrystals: 2, itemName: 'Void-Ward Nullstone' },
        nextSceneId: 'icathia_arrival',
        failDamageHp: 9,
        failSceneId: 'icathia_arrival',
      },
      {
        id: 'icathia_seal_back',
        label: 'Withdraw to Horizon Watch Outpost',
        tone: 'teal',
        nextSceneId: 'icathia_arrival',
      },
    ],
  },

  // ---------------- HOWLING ABYSS (WATCHERS' BRIDGE) ----------------
  abyss_arrival: {
    id: 'abyss_arrival',
    regionId: 'howling_abyss',
    chapter: 5,
    title: 'Howling Abyss · Bridge of the Ancient Watchers',
    locationLabel: 'Howling Abyss · Avarosan Gatehouse',
    npcId: 'warden_gretta',
    mood: 'mystery',
    text:
      'Arctic wind shrieks across a monumental frost-carved bridge suspended above an endless blue chasm. Bridge-Warden Gretta plants her True-Ice halberd into the snow beside a crackling horn-brazier. "Few southern folk walk this span voluntarily," she bellows over the gale. "Lissandra’s Frostguard have gone eerily quiet since those green iron beacons lit up—and something far older is stirring below."',
    choices: [
      {
        id: 'abyss_talk_btn',
        label: 'Speak with Bridge-Warden Gretta at the Watchers’ Gatehouse',
        sublabel: 'Build Bond & hear ancient abyss legends',
        tone: 'teal',
        nextSceneId: 'abyss_talk_gretta',
      },
      {
        id: 'abyss_explore_btn',
        label: 'Walk the Shattered Bridge Statues & Ice Parapets',
        sublabel: 'Inspect ancient Three Sisters carvings or salvage relics',
        tone: 'gold',
        nextSceneId: 'abyss_explore_bridge',
      },
      {
        id: 'abyss_sq_btn',
        label: 'Take Side Quest: Kindle the True-Ice Signal Braziers',
        sublabel: 'Rally northern watchers (+War Readiness & Frost Weapon)',
        tone: 'emerald',
        nextSceneId: 'abyss_sidequest_braziers',
      },
      {
        id: 'abyss_travel_freljord',
        label: 'March south along the glacier ridge to the Freljord Camp',
        sublabel: 'Overland travel to Freljord',
        tone: 'teal',
        travelToRegion: 'freljord',
      },
      {
        id: 'abyss_travel_bandle',
        label: 'Duck into the shimmering frost-willow portal to Bandle City',
        sublabel: 'Overland travel to Bandle City',
        tone: 'violet',
        travelToRegion: 'bandle_city',
      },
    ],
  },
  abyss_talk_gretta: {
    id: 'abyss_talk_gretta',
    regionId: 'howling_abyss',
    chapter: 5,
    title: 'Bridge-Warden Gretta · Oath of the Chasm',
    locationLabel: 'Howling Abyss · Warmed Watchtower',
    npcId: 'warden_gretta',
    mood: 'alliance',
    text:
      'Gretta slides a steaming mug of spiced hearth-broth across the oak bench. "Here on the bridge we measure people by whether they flinch when the abyss howls back," she grins. "Stand the frost with me, tell me what you’ve seen in the south, and the Abyss-Guard will forge you a blade that bites straight through spectral steel."',
    choices: [
      {
        id: 'abyss_gretta_grit',
        label: 'Trade battle stories and test your grip against Gretta’s halberd',
        sublabel: 'Grit (STR) DC 12 · +2 Trust & +6 War Readiness',
        tone: 'teal',
        skillCheck: { skillKey: 'grit', skillLabel: 'Grit', ability: 'str', dc: 12 },
        trustDelta: { warden_gretta: 2 },
        warReadinessDelta: 6,
        addClue: 'Abyss Lore: True-Ice weapons slow spectral constructs and disrupt Ochnun soul-tethers.',
        reward: { xp: 80, bpXp: 65, goldGears: 45 },
        nextSceneId: 'abyss_arrival',
        failSceneId: 'abyss_arrival',
      },
      {
        id: 'abyss_gretta_warmth',
        label: 'Share hearth-broth by the brazier (+22 HP & +12 Mana)',
        tone: 'emerald',
        trustDelta: { warden_gretta: 1 },
        reward: { healHp: 22, restoreMana: 12 },
        nextSceneId: 'abyss_arrival',
      },
      {
        id: 'abyss_gretta_back',
        label: 'Step back onto the Watchers’ Bridge',
        tone: 'gold',
        nextSceneId: 'abyss_arrival',
      },
    ],
  },
  abyss_explore_bridge: {
    id: 'abyss_explore_bridge',
    regionId: 'howling_abyss',
    chapter: 5,
    title: 'Carvings of the Three Sisters',
    locationLabel: 'Howling Abyss · Mid-Span Parapet',
    npcId: 'warden_gretta',
    mood: 'mystery',
    text:
      'Colossal icebound statues loom over the narrow bridge while tiny furry Poros scamper excitedly around your boots, nudging a half-frozen chest wedged behind a fallen Iceborn shield.',
    choices: [
      {
        id: 'abyss_open_chest',
        label: 'Pry open the Iceborn Supply Chest & share a snack with the Poros',
        sublabel: 'Locksmithing (DEX) DC 12 · Claim Gold & Poro-Snax Charm',
        tone: 'gold',
        forbidFlag: 'abyss_chest_opened',
        skillCheck: { skillKey: 'locksmith', skillLabel: 'Locksmithing', ability: 'dex', dc: 12 },
        setFlags: { abyss_chest_opened: true },
        reward: { xp: 70, bpXp: 55, goldGears: 60, itemName: 'Lucky Poro-Snax Tin' },
        nextSceneId: 'abyss_arrival',
        failSceneId: 'abyss_arrival',
      },
      {
        id: 'abyss_explore_back',
        label: 'Return to the Avarosan Gatehouse',
        tone: 'teal',
        nextSceneId: 'abyss_arrival',
      },
    ],
  },
  abyss_sidequest_braziers: {
    id: 'abyss_sidequest_braziers',
    regionId: 'howling_abyss',
    chapter: 6,
    title: 'Side Quest · Kindle the True-Ice Signal Braziers',
    locationLabel: 'Howling Abyss · North Tower Parapet',
    npcId: 'warden_gretta',
    mood: 'triumph',
    text:
      'A howling blizzard snuffed out the three Hearth-Fire signal braziers spanning the northern span. Relighting them across the icy wind-gusts will summon Avarosan outriders from across the glacial border!',
    choices: [
      {
        id: 'abyss_light_braziers',
        label: 'Brave the gale-force bridge to spark all three Hearth-Fire braziers',
        sublabel: 'Wayfinding (WIS) DC 13 · +9 War Readiness & True-Ice Weapon',
        tone: 'teal',
        forbidFlag: 'sq_abyss_braziers_done',
        skillCheck: { skillKey: 'wayfinding', skillLabel: 'Wayfinding', ability: 'wis', dc: 13 },
        completeSideQuestId: 'sq_abyss_braziers',
        setFlags: { sq_abyss_braziers_done: true },
        trustDelta: { warden_gretta: 2 },
        warReadinessDelta: 9,
        reward: {
          xp: 140,
          bpXp: 110,
          goldGears: 90,
          weapon: {
            name: 'Abyss-Forged Frost Halberd',
            category: 'Melee',
            damageDice: '1d12+1',
            damageType: 'True-Ice Cold',
            keyAbility: 'str',
            properties: 'Reach, Chill-Strike',
          },
        },
        nextSceneId: 'abyss_arrival',
        failDamageHp: 7,
        failSceneId: 'abyss_arrival',
      },
      {
        id: 'abyss_braziers_back',
        label: 'Return to the Avarosan Gatehouse',
        tone: 'gold',
        nextSceneId: 'abyss_arrival',
      },
    ],
  },
};
