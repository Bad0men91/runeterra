import { SoloRegionId, StatScores } from '../types';
import { SoloEnemyTemplate, SOLO_ENEMIES } from './soloStoryData';

export const ADMIN_EMAIL = 'pleasefreepikachu@gmail.com';

export interface CoopSideQuestStage {
  stageIndex: number;
  title: string;
  narrative: string;
  skillLabel: string;
  ability: keyof StatScores;
  dc: number;
  successText: string;
  failText: string;
  failDamage: number;
  triggerEnemyId?: string;
}

export interface CoopNpcSideQuest {
  id: string;
  title: string;
  regionId: SoloRegionId;
  npcId: string; // Uses existing mergedNpcs ID so all uploaded NPC artwork stays 100% consistent
  recommendedLevel: number;
  difficulty: 'Standard' | 'Hard' | 'Heroic' | 'Mythic';
  summary: string;
  rewardXp: number;
  rewardBpXp: number;
  rewardGold: number;
  rewardItem: string;
  stages: CoopSideQuestStage[];
}

/**
 * Expanded Regional NPC-Given Co-op Side Quests.
 * Every quest giver references an existing Runeterra NPC ID from `mergedNpcs`
 * so custom uploaded NPC portraits are preserved seamlessly across the whole platform.
 */
export const COOP_NPC_SIDE_QUESTS: CoopNpcSideQuest[] = [
  {
    id: 'coop_sq_piltover_clockwork',
    title: 'The Rogue Hex-Vault Automaton',
    regionId: 'piltover',
    npcId: 'seren_valen',
    recommendedLevel: 2,
    difficulty: 'Standard',
    summary:
      'High Archivist Seren Valen needs a coordinated squad to intercept a corrupted Hex-Vault sentinel siphoning crystal ley-lines beneath the Piltover Vaults.',
    rewardXp: 240,
    rewardBpXp: 110,
    rewardGold: 220,
    rewardItem: 'Stabilized Hex-Capacitor Band',
    stages: [
      {
        stageIndex: 0,
        title: 'Triangulate the Arcane Leak',
        narrative:
          'Vault conduits spark wildly as the rogue construct drains Piltover’s eastern clocktower. Coordinate to trace its power signature before the blast doors seal.',
        skillLabel: 'Arcana & Hextech Trace',
        ability: 'int',
        dc: 14,
        successText: 'Your squad overrides the security relays cleanly, trapping the construct in the lower turbine bay!',
        failText: 'An arc discharge blasts through the corridor as the construct breaks into the main hall!',
        failDamage: 9,
      },
      {
        stageIndex: 1,
        title: 'Disable the Siphon Sentinel',
        narrative:
          'A chem-augmented Inquisitor drone drops from the rafters to guard the stolen Hex-Core. Defeat it together!',
        skillLabel: 'Tactical Flanking',
        ability: 'dex',
        dc: 15,
        successText: 'You seize the high walkway before combat erupts!',
        failText: 'The guardian locks onto your formation first!',
        failDamage: 8,
        triggerEnemyId: 'boss_zaun_inquisitor',
      },
    ],
  },
  {
    id: 'coop_sq_zaun_shimmer_convoy',
    title: 'Ambush on the Sump Shimmer-Lift',
    regionId: 'zaun',
    npcId: 'nyx_sparks',
    recommendedLevel: 3,
    difficulty: 'Hard',
    summary:
      'Nyx "Sparks" Krell spotted Iron Cult smugglers hauling weaponized Shimmer barrels down the Promenade Lift. Cut the cables and confiscate their cargo.',
    rewardXp: 280,
    rewardBpXp: 130,
    rewardGold: 275,
    rewardItem: 'Chem-Guard Respirator Cloak',
    stages: [
      {
        stageIndex: 0,
        title: 'Sabotage the Lift Brakes',
        narrative:
          'Green sump-fog hides the elevator winch room. Slip past the chem-lamps and jam the iron gears together.',
        skillLabel: 'Stealth & Sabotage',
        ability: 'dex',
        dc: 15,
        successText: 'The lift grinds to a halt right inside your crossfire zone!',
        failText: 'Alarm klaxons blare across the Zaun fissure and caustic steam vents over the party!',
        failDamage: 12,
      },
      {
        stageIndex: 1,
        title: 'Break the Chem-Baron Escort',
        narrative:
          'The Shimmer Convoy Boss steps out of the armored crate with twin toxic injectors. Stand together!',
        skillLabel: 'Endurance Against Fumes',
        ability: 'con',
        dc: 15,
        successText: 'Your squad shrugs off the sump fumes and charges straight in!',
        failText: 'Toxic haze burns your lungs as the convoy leader attacks!',
        failDamage: 10,
        triggerEnemyId: 'sq_zaun_smuggler_boss',
      },
    ],
  },
  {
    id: 'coop_sq_bilgewater_leviathan',
    title: 'Mutiny at Slaughter Docks',
    regionId: 'bilgewater',
    npcId: 'maren_blacktide',
    recommendedLevel: 4,
    difficulty: 'Hard',
    summary:
      'Captain Maren Blacktide’s rival corsairs struck a blood pact with Black Mist raiders. Board their black-sailed galleon before it leaves the harbor.',
    rewardXp: 310,
    rewardBpXp: 145,
    rewardGold: 340,
    rewardItem: 'Kraken-Bone Powder Horn',
    stages: [
      {
        stageIndex: 0,
        title: 'Board the Black-Sailed Cutter',
        narrative:
          'Storm-tide waves slam the rotting pilings. Swing across the rigging while dodging deck-swivel cannon fire.',
        skillLabel: 'Athletics & Boarding',
        ability: 'str',
        dc: 16,
        successText: 'Every party member lands cleanly on the quarterdeck, catching the crew off guard!',
        failText: 'Splintered timber rips across the deck as the corsairs fire a warning volley!',
        failDamage: 14,
      },
      {
        stageIndex: 1,
        title: 'Slay the Reaver Quartermaster',
        narrative:
          'Barnacle-armored mutineers rally around their cursed captain on the blood-slick planks!',
        skillLabel: 'Intimidation & Command',
        ability: 'cha',
        dc: 16,
        successText: 'Half the mutineers lose their nerve and abandon the deck!',
        failText: 'The corsair captain laughs and signals an all-out boarding clash!',
        failDamage: 12,
        triggerEnemyId: 'sq_bilgewater_mutineer',
      },
    ],
  },
  {
    id: 'coop_sq_demacia_petricite',
    title: 'Shadow Over the Petricite Reliquary',
    regionId: 'demacia',
    npcId: 'aldric_crownguard',
    recommendedLevel: 5,
    difficulty: 'Hard',
    summary:
      'Commander Aldric Crownguard discovered Noxian infiltrators tunneling beneath the Silverwing Reliquary to shatter Demacia’s ancient rune seals.',
    rewardXp: 330,
    rewardBpXp: 160,
    rewardGold: 380,
    rewardItem: 'Vanguard Petricite Aegis Shard',
    stages: [
      {
        stageIndex: 0,
        title: 'Uncover the Sapper Tunnel',
        narrative:
          'White stone vaults echo with muffled hammer blows. Read the masonry stress lines to find the hidden breach.',
        skillLabel: 'Investigation & Perception',
        ability: 'wis',
        dc: 16,
        successText: 'You collapse the infiltrators’ escape shaft and surround their vanguard!',
        failText: 'A runic blast-charge detonates beneath the marble tiles!',
        failDamage: 15,
      },
      {
        stageIndex: 1,
        title: 'Duel the Noxian Siege Captain',
        narrative:
          'A crimson-armored Trifarian lieutenant steps through the breached vault carrying a rune-breaker halberd!',
        skillLabel: 'Shield Wall Formation',
        ability: 'str',
        dc: 16,
        successText: 'Your party locks shields and absorbs the opening charge!',
        failText: 'The Trifarian charge scatters your line before battle begins!',
        failDamage: 14,
        triggerEnemyId: 'boss_noxus_lieutenant',
      },
    ],
  },
  {
    id: 'coop_sq_freljord_frostgate',
    title: 'Trial of the True-Ice Howl',
    regionId: 'freljord',
    npcId: 'torvald_hearthseer',
    recommendedLevel: 6,
    difficulty: 'Heroic',
    summary:
      'Hearth-Seer Torvald begs your party to relight three frozen watch-beacons before a Frostguard ritual awakens an ancient blizzard shaman.',
    rewardXp: 350,
    rewardBpXp: 180,
    rewardGold: 420,
    rewardItem: 'Ember-Heart Frost Mantle',
    stages: [
      {
        stageIndex: 0,
        title: 'Endure the Whiteout Ridge',
        narrative:
          'Howling sleet strips warmth from bone as your squad ascends the glacier ridge toward the Frostguard altar.',
        skillLabel: 'Arctic Fortitude',
        ability: 'con',
        dc: 17,
        successText: 'Sharing hearth-sparks, your squad reaches the summit with full strength!',
        failText: 'Biting True-Ice gusts sap your stamina before the altar appears!',
        failDamage: 18,
      },
      {
        stageIndex: 1,
        title: 'Shatter the Frostguard Ritual',
        narrative:
          'The Frostguard Shaman raises a pillar of screaming ice against your party!',
        skillLabel: 'Arcane Counter-Weave',
        ability: 'wis',
        dc: 17,
        successText: 'You crack the shaman’s outer frost ward before the first blow falls!',
        failText: 'Jagged ice lances rain down as the ritual surges!',
        failDamage: 16,
        triggerEnemyId: 'boss_freljord_shaman',
      },
    ],
  },
  {
    id: 'coop_sq_ionia_spirit_grove',
    title: 'Cleansing the Weeping Blossom Shrine',
    regionId: 'ionia',
    npcId: 'shiori_spiritweaver',
    recommendedLevel: 7,
    difficulty: 'Heroic',
    summary:
      'Spirit-Weaver Shiori senses a tormented azakana wraith twisting the sacred willow glades of Navori. Harmonize the shrine bells and banish it.',
    rewardXp: 350,
    rewardBpXp: 195,
    rewardGold: 460,
    rewardItem: 'Spirit-Blossom Resonance Charm',
    stages: [
      {
        stageIndex: 0,
        title: 'Ring the Three Spirit Chimes',
        narrative:
          'Phantom petals drift upward in reverse gravity. Strike the three bronze bells in perfect unison to anchor the wraith in the mortal realm.',
        skillLabel: 'Spirit Harmony',
        ability: 'wis',
        dc: 18,
        successText: 'A resonant chord tears away the wraith’s veil of shadows!',
        failText: 'Discordant whispers lash the minds of every adventurer in the glade!',
        failDamage: 18,
      },
      {
        stageIndex: 1,
        title: 'Banish the Azakana Wraith',
        narrative:
          'The corrupted spirit manifests in swirling violet mist—ready to drain every hero who stands alone!',
        skillLabel: 'Willpower & Focus',
        ability: 'cha',
        dc: 17,
        successText: 'Your party’s unified resolve weakens the wraith’s dread aura!',
        failText: 'Spectral chains chill your party’s blood as the battle erupts!',
        failDamage: 16,
        triggerEnemyId: 'boss_ionia_wraith',
      },
    ],
  },
  {
    id: 'coop_sq_shadow_isles_vault',
    title: 'Lanterns of the Sunken Cloister',
    regionId: 'shadow_isles',
    npcId: 'sentinel_kaelen',
    recommendedLevel: 8,
    difficulty: 'Mythic',
    summary:
      'Sentinel Kaelen needs a fearless multiplayer party to recover a Relic-Stone beacon locked inside Helia’s haunted cloister.',
    rewardXp: 350,
    rewardBpXp: 220,
    rewardGold: 550,
    rewardItem: 'Relic-Stone Dawn Lantern',
    stages: [
      {
        stageIndex: 0,
        title: 'Cross the Black Mist Causeway',
        narrative:
          'Wailing specters rise from the sunken bridge. Keep the Relic-Stone beams overlapping so the Mist cannot swallow a single ally.',
        skillLabel: 'Tactical Vigilance',
        ability: 'int',
        dc: 18,
        successText: 'Intersecting beams carve a blazing corridor straight to the cloister vault!',
        failText: 'Tendrils of Black Mist claw through the gap between lanterns!',
        failDamage: 20,
      },
      {
        stageIndex: 1,
        title: 'Defeat the Mist-Sworn Dread Knight',
        narrative:
          'An ancient iron-clad revenant rises from the cloister tomb with a spectral greatsword!',
        skillLabel: 'Iron Courage',
        ability: 'con',
        dc: 18,
        successText: 'Your squad holds firm against the dread shockwave!',
        failText: 'Necrotic mist chills your armor as the Dread Knight swings!',
        failDamage: 18,
        triggerEnemyId: 'boss_shadow_knight',
      },
    ],
  },
  {
    id: 'coop_sq_noxus_citadel_vanguard',
    title: 'Breaching the Iron Bastion Supply Line',
    regionId: 'noxus',
    npcId: 'velia_pale_envoy',
    recommendedLevel: 9,
    difficulty: 'Mythic',
    summary:
      'Pale Envoy Velia reveals a secret Iron Revenant armory beneath the Immortal Bastion. Destroy the soul-forged war engines before the Finale.',
    rewardXp: 350,
    rewardBpXp: 240,
    rewardGold: 650,
    rewardItem: 'Black Rose Sovereign Signet',
    stages: [
      {
        stageIndex: 0,
        title: 'Infiltrate the Soul-Forge Catacombs',
        narrative:
          'Black iron chains hang above molten green fire. Outwit the cult wardens to rig the furnace vents.',
        skillLabel: 'Deception & Intrigue',
        ability: 'cha',
        dc: 19,
        successText: 'The wardens lower the drawbridge right into your squad’s trap!',
        failText: 'Runic wards flare crimson and seal the iron gate behind you!',
        failDamage: 22,
      },
      {
        stageIndex: 1,
        title: 'Topple the Mist Warden Sentinel',
        narrative:
          'An unstoppable soul-forged sentinel marches from the furnace core to crush all intruders!',
        skillLabel: 'Combined Assault',
        ability: 'str',
        dc: 18,
        successText: 'Your coordinated opening strike cracks the sentinel’s chestplate!',
        failText: 'The sentinel’s mace slams the stone floor, shaking the entire catacomb!',
        failDamage: 20,
        triggerEnemyId: 'arena_mist_warden',
      },
    ],
  },
];

/**
 * Scales an enemy template cleanly for Co-op party size (1–4 real players)
 * so multiplayer encounters feel tense and tactical without becoming trivial.
 */
export function scaleEnemyForCoopParty(enemy: SoloEnemyTemplate, playerCount: number): SoloEnemyTemplate {
  const safeCount = Math.max(1, Math.min(4, playerCount));
  const hpMult = safeCount === 1 ? 0.9 : 1 + (safeCount - 1) * 0.42;
  const atkBonusAdd = safeCount >= 3 ? 1 : 0;
  return {
    ...enemy,
    hp: Math.max(24, Math.round(enemy.hp * hpMult)),
    attackBonus: enemy.attackBonus + atkBonusAdd,
  };
}

export function getCoopEnemyById(enemyId: string): SoloEnemyTemplate {
  return SOLO_ENEMIES[enemyId] || Object.values(SOLO_ENEMIES)[0];
}

/**
 * Compresses an uploaded profile image into a clean square JPEG data URL (< ~85KB)
 * so it persists permanently inside Firestore player profile documents.
 */
export function compressAvatarImageFile(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = Math.min(maxSize, Math.max(img.width, img.height));
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        // Center-crop to square
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function rollDiceNotation(notation: string): { total: number; detail: string } {
  const match = String(notation || '1d8+2')
    .trim()
    .toLowerCase()
    .match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!match) {
    const fallback = 4 + Math.floor(Math.random() * 8);
    return { total: fallback, detail: `${fallback}` };
  }
  const count = Math.max(1, Math.min(12, parseInt(match[1], 10)));
  const sides = Math.max(2, Math.min(100, parseInt(match[2], 10)));
  const bonus = match[3] ? parseInt(match[3], 10) : 0;
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(1 + Math.floor(Math.random() * sides));
  }
  const sum = rolls.reduce((a, b) => a + b, 0) + bonus;
  const detail = `${rolls.join('+')}${bonus !== 0 ? (bonus > 0 ? `+${bonus}` : `${bonus}`) : ''}`;
  return { total: Math.max(1, sum), detail };
}
