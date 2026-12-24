import { SoloNpcDocument, SoloRegionId, SoloStoryProgress } from '../types';
import { SOLO_ALLY_ROSTER, SoloAllyDef } from './soloOpenWorldData';
import { rollDiceExpression } from '../utils/combatKits';

export type SoloBattleAllyRole =
  | 'Vanguard Tank'
  | 'Skirmisher DPS'
  | 'Arcane Tactician'
  | 'Spirit Healer'
  | 'Sharpshooter'
  | 'Shadow Control'
  | 'Bruiser';

export type SoloAllyAbilityKind = 'damage' | 'magic' | 'true' | 'stun' | 'heal' | 'shield' | 'taunt_shield';

export interface SoloAllyAbility {
  id: string;
  name: string;
  manaCost: number;
  cooldownMax: number;
  cooldownRemaining: number;
  diceExpr: string;
  kind: SoloAllyAbilityKind;
  vfxStyle: 'slash' | 'hextech' | 'chem' | 'lightning' | 'spectral' | 'heal';
  description: string;
  quote: string;
}

export type SoloAllyVitalStatus = 'alive' | 'downed' | 'killed';

export interface SoloDiceRollTelemetry {
  id: string;
  actorSide: 'player' | 'ally' | 'enemy';
  actorName: string;
  actorRole?: string;
  actionName: string;
  targetName?: string;
  rollKind: 'initiative' | 'attack' | 'spell' | 'save' | 'heal' | 'shield' | 'death_save' | 'defend';
  d20?: number;
  modifier?: number;
  total?: number;
  targetThreshold?: number;
  thresholdLabel?: 'AC' | 'MR' | 'DC';
  outcome:
    | 'INIT'
    | 'HIT'
    | 'CRIT'
    | 'MISS'
    | 'GRAZE'
    | 'SAVED'
    | 'STUNNED'
    | 'HEAL'
    | 'SHIELD'
    | 'DEFEND'
    | 'DEATH_PASS'
    | 'DEATH_FAIL'
    | 'REVIVED'
    | 'KILLED';
  effectDiceExpr?: string;
  effectTotal?: number;
  effectLabel?: string;
  summary: string;
  timestamp: number;
}

export interface SoloBattleAllyState {
  npcId: string;
  name: string;
  title: string;
  factionName: string;
  regionId: SoloRegionId;
  portraitUrl?: string;
  role: SoloBattleAllyRole;
  accentColor: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  ac: number;
  attackBonus: number;
  initMod: number;
  shield: number;
  tauntRounds: number;
  defending: boolean;
  status: SoloAllyVitalStatus;
  deathSavesSuccess: number;
  deathSavesFail: number;
  weaponName: string;
  weaponDice: string;
  weaponDamageType: string;
  abilities: SoloAllyAbility[];
}

export interface SoloEligibleAlly {
  npcId: string;
  name: string;
  title: string;
  factionName: string;
  regionId: SoloRegionId;
  portraitUrl?: string;
  role: SoloBattleAllyRole;
  accentColor: string;
  sourceLabel: string;
}

interface AllyKitBlueprint {
  role: SoloBattleAllyRole;
  accentColor: string;
  baseHp: number;
  hpPerLevel: number;
  baseMana: number;
  baseAc: number;
  baseAtk: number;
  weaponName: string;
  weaponDice: string;
  weaponDamageType: string;
  abilities: Omit<SoloAllyAbility, 'cooldownRemaining'>[];
}

const ALLY_KIT_BLUEPRINTS: Record<string, AllyKitBlueprint> = {
  archivist_seren: {
    role: 'Arcane Tactician',
    accentColor: '#38bdf8',
    baseHp: 30,
    hpPerLevel: 5,
    baseMana: 26,
    baseAc: 13,
    baseAtk: 5,
    weaponName: 'Hextech Calibration Rod',
    weaponDice: '1d6+2',
    weaponDamageType: 'Hextech',
    abilities: [
      {
        id: 'seren_aegis',
        name: 'Resonance Aegis',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+5',
        kind: 'shield',
        vfxStyle: 'hextech',
        description: 'Projects a calibrated hex-barrier onto the most threatened party member.',
        quote: '“Harmonics stabilized—diverting relay power to your ward!”',
      },
      {
        id: 'seren_lance',
        name: 'Hex-Crystal Lance',
        manaCost: 6,
        cooldownMax: 2,
        diceExpr: '2d8+4',
        kind: 'true',
        vfxStyle: 'hextech',
        description: 'Fires a focused beam of pure Hextech energy that ignores armor.',
        quote: '“Vector locked. Let’s see your armor hold against refined Piltover crystal!”',
      },
      {
        id: 'seren_overcharge',
        name: 'Astrolabe Arc-Surge',
        manaCost: 8,
        cooldownMax: 4,
        diceExpr: '2d6+4',
        kind: 'stun',
        vfxStyle: 'lightning',
        description: 'Discharges a blinding arcane capacitor that jolts and stuns the foe.',
        quote: '“Overloading the astrolabe capacitor—cover your eyes!”',
      },
    ],
  },
  courier_nyx: {
    role: 'Skirmisher DPS',
    accentColor: '#4ade80',
    baseHp: 32,
    hpPerLevel: 5,
    baseMana: 22,
    baseAc: 14,
    baseAtk: 6,
    weaponName: 'Chem-Spark Twin Blades',
    weaponDice: '1d8+2',
    weaponDamageType: 'Slashing',
    abilities: [
      {
        id: 'nyx_flashchem',
        name: 'Firelight Flash-Chem',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+3',
        kind: 'stun',
        vfxStyle: 'chem',
        description: 'Hurls a rattling Firelight canister that blasts and stuns the target.',
        quote: '“Catch, ugly! Fresh out of Sump 9!”',
      },
      {
        id: 'nyx_hover_flank',
        name: 'Hoverboard Flank-Slash',
        manaCost: 4,
        cooldownMax: 2,
        diceExpr: '2d8+3',
        kind: 'damage',
        vfxStyle: 'slash',
        description: 'Zips behind the target on a hover-rig for a vicious flanking cut.',
        quote: '“Too slow, topsider! Watch the blindside!”',
      },
      {
        id: 'nyx_smokescreen',
        name: 'Sump Smoke-Veil',
        manaCost: 4,
        cooldownMax: 3,
        diceExpr: '2d6+3',
        kind: 'shield',
        vfxStyle: 'chem',
        description: 'Blankets an ally in shimmering green smoke to deflect incoming blows.',
        quote: '“Breathe shallow—this mist keeps blades off your ribs!”',
      },
    ],
  },
  captain_maren: {
    role: 'Bruiser',
    accentColor: '#f59e0b',
    baseHp: 38,
    hpPerLevel: 6,
    baseMana: 18,
    baseAc: 14,
    baseAtk: 6,
    weaponName: 'Serpent-Tooth Cutlass',
    weaponDice: '1d8+3',
    weaponDamageType: 'Slashing',
    abilities: [
      {
        id: 'maren_broadside',
        name: 'Powder-Keg Blast',
        manaCost: 6,
        cooldownMax: 3,
        diceExpr: '2d10+4',
        kind: 'damage',
        vfxStyle: 'slash',
        description: 'Kicks a lit Bilgewater powder keg straight into the enemy.',
        quote: '“Fire in the bilge! Dance around THAT, barnacle-brain!”',
      },
      {
        id: 'maren_harpoon',
        name: 'Chain-Harpoon Hook',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+4',
        kind: 'stun',
        vfxStyle: 'slash',
        description: 'Yanks the foe off balance with an iron deck-harpoon, stunning them.',
        quote: '“Reel ’em in! Nobody runs from the Iron Wake!”',
      },
      {
        id: 'maren_grog',
        name: 'Sea-Salt Grit',
        manaCost: 4,
        cooldownMax: 3,
        diceExpr: '2d6+4',
        kind: 'heal',
        vfxStyle: 'heal',
        description: 'Tosses a bracing tonic to patch up wounded crewmates.',
        quote: '“Drink up, mate—ain’t time to feed the jaull-fish yet!”',
      },
    ],
  },
  commander_aldric: {
    role: 'Vanguard Tank',
    accentColor: '#facc15',
    baseHp: 46,
    hpPerLevel: 7,
    baseMana: 20,
    baseAc: 16,
    baseAtk: 5,
    weaponName: 'Petricite Broadsword',
    weaponDice: '1d8+3',
    weaponDamageType: 'Slashing',
    abilities: [
      {
        id: 'aldric_bulwark',
        name: 'Petricite Shield-Wall',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+7',
        kind: 'taunt_shield',
        vfxStyle: 'hextech',
        description: 'Locks shield forward, taunting the enemy for 2 rounds and warding the party.',
        quote: '“Behind my shield! Face Demacia’s Vanguard, coward!”',
      },
      {
        id: 'aldric_smite',
        name: 'Justice Cleave',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+3',
        kind: 'true',
        vfxStyle: 'lightning',
        description: 'Brings down a sun-forged blade that shatters dark wards.',
        quote: '“By the Crownguard oath—strike true!”',
      },
      {
        id: 'aldric_rally',
        name: 'Vanguard Stand',
        manaCost: 4,
        cooldownMax: 3,
        diceExpr: '2d6+5',
        kind: 'shield',
        vfxStyle: 'hextech',
        description: 'Extends petricite protection around the player.',
        quote: '“Hold the line—we do not yield an inch!”',
      },
    ],
  },
  shaman_torvald: {
    role: 'Spirit Healer',
    accentColor: '#34d399',
    baseHp: 34,
    hpPerLevel: 5,
    baseMana: 28,
    baseAc: 13,
    baseAtk: 4,
    weaponName: 'Hearth-Ember Staff',
    weaponDice: '1d6+2',
    weaponDamageType: 'Bludgeoning',
    abilities: [
      {
        id: 'torvald_ember',
        name: 'Hearth-Ram’s Flame',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+6',
        kind: 'heal',
        vfxStyle: 'heal',
        description: 'Channels Ornn’s living warmth to heal or revive a wounded companion.',
        quote: '“Breathe deep of the mountain hearth—rise again, friend!”',
      },
      {
        id: 'torvald_frostwolf',
        name: 'Frost-Wolf Fang',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d6+4',
        kind: 'magic',
        vfxStyle: 'hextech',
        description: 'Summons a howling spirit-wolf of True Ice to maul the enemy.',
        quote: '“The ancestors bite hard tonight!”',
      },
      {
        id: 'torvald_ward',
        name: 'True-Ice Mantle',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+5',
        kind: 'shield',
        vfxStyle: 'hextech',
        description: 'Wraps an ally in forged frost-iron armor.',
        quote: '“Let winter turn their edge aside.”',
      },
    ],
  },
  elder_shiori: {
    role: 'Spirit Healer',
    accentColor: '#e879f9',
    baseHp: 32,
    hpPerLevel: 5,
    baseMana: 28,
    baseAc: 14,
    baseAtk: 5,
    weaponName: 'Spirit-Blossom Fan',
    weaponDice: '1d6+2',
    weaponDamageType: 'Spirit',
    abilities: [
      {
        id: 'shiori_blossom',
        name: 'Blossom Mending',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+5',
        kind: 'heal',
        vfxStyle: 'heal',
        description: 'Weaves drifting spirit petals to restore vitality or revive a fallen ally.',
        quote: '“The First Lands are not done with your breath. Be whole.”',
      },
      {
        id: 'shiori_sever',
        name: 'Spirit Severance',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+3',
        kind: 'true',
        vfxStyle: 'spectral',
        description: 'Cuts directly through physical defenses to strike the foe’s spirit.',
        quote: '“Balance demands your malice end here.”',
      },
      {
        id: 'shiori_veil',
        name: 'Kinkou Petal-Ward',
        manaCost: 4,
        cooldownMax: 3,
        diceExpr: '2d6+4',
        kind: 'shield',
        vfxStyle: 'spectral',
        description: 'Surrounds the hero in a calm barrier of spirit light.',
        quote: '“Step like wind; let their fury pass through empty air.”',
      },
    ],
  },
  sentinel_kaelen: {
    role: 'Sharpshooter',
    accentColor: '#fde047',
    baseHp: 33,
    hpPerLevel: 5,
    baseMana: 22,
    baseAc: 14,
    baseAtk: 7,
    weaponName: 'Helian Relic Pistol',
    weaponDice: '1d8+3',
    weaponDamageType: 'Radiant',
    abilities: [
      {
        id: 'kaelen_piercer',
        name: 'Relic-Light Piercer',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+5',
        kind: 'true',
        vfxStyle: 'lightning',
        description: 'Fires an unerring beam of purified Helian light for True Damage.',
        quote: '“Got a clean sightline—putting a sun-bolt right between their ribs!”',
      },
      {
        id: 'kaelen_volley',
        name: 'Sentinel Twin-Shot',
        manaCost: 4,
        cooldownMax: 2,
        diceExpr: '2d6+4',
        kind: 'damage',
        vfxStyle: 'slash',
        description: 'Squeezes off two crisp relic shots in rapid succession.',
        quote: '“One for the Mist, one for you!”',
      },
      {
        id: 'kaelen_lantern',
        name: 'Purifying Lantern',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+4',
        kind: 'shield',
        vfxStyle: 'hextech',
        description: 'Casts a bright Sentinel barrier around the player.',
        quote: '“Stay in the lantern’s glow—don’t let the shadow touch you!”',
      },
    ],
  },
  envoy_velia: {
    role: 'Shadow Control',
    accentColor: '#c084fc',
    baseHp: 31,
    hpPerLevel: 5,
    baseMana: 26,
    baseAc: 14,
    baseAtk: 6,
    weaponName: 'Black Rose Stiletto',
    weaponDice: '1d6+3',
    weaponDamageType: 'Piercing',
    abilities: [
      {
        id: 'velia_chains',
        name: 'Mirage Chains of the Rose',
        manaCost: 6,
        cooldownMax: 3,
        diceExpr: '2d6+4',
        kind: 'stun',
        vfxStyle: 'spectral',
        description: 'Binds the enemy in ethereal crimson sigils, dealing arcane damage and stunning them.',
        quote: '“Hold still, darling—the Black Rose insists on proper posture.”',
      },
      {
        id: 'velia_sigil',
        name: 'Sigil of Malice',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+4',
        kind: 'magic',
        vfxStyle: 'hextech',
        description: 'Detonates a thorny arcane mark directly on the target.',
        quote: '“A little illusion, a lot of sting.”',
      },
      {
        id: 'velia_decoy',
        name: 'Mirror-Image Ward',
        manaCost: 4,
        cooldownMax: 3,
        diceExpr: '2d6+4',
        kind: 'shield',
        vfxStyle: 'spectral',
        description: 'Weaves an illusory double to absorb the next heavy strike.',
        quote: '“Let them swing at smoke while we finish this.”',
      },
    ],
  },
};

function getRegionalFallbackBlueprint(regionId: SoloRegionId): AllyKitBlueprint {
  if (regionId === 'targon' || regionId === 'ionia' || regionId === 'freljord') {
    return {
      role: 'Spirit Healer',
      accentColor: '#38bdf8',
      baseHp: 34,
      hpPerLevel: 5,
      baseMana: 24,
      baseAc: 14,
      baseAtk: 5,
      weaponName: 'Runic Spear',
      weaponDice: '1d8+2',
      weaponDamageType: 'Radiant',
      abilities: [
        {
          id: 'reg_heal',
          name: 'Astral Restoration',
          manaCost: 5,
          cooldownMax: 2,
          diceExpr: '2d8+4',
          kind: 'heal',
          vfxStyle: 'heal',
          description: 'Restores health or revives a fallen party member.',
          quote: '“Stand tall—starlight mends what iron breaks!”',
        },
        {
          id: 'reg_burst',
          name: 'Celestial Lance',
          manaCost: 5,
          cooldownMax: 2,
          diceExpr: '2d6+4',
          kind: 'magic',
          vfxStyle: 'lightning',
          description: 'Calls down a focused bolt of elemental light.',
          quote: '“Feel the weight of the peak!”',
        },
        {
          id: 'reg_ward',
          name: 'Sanctuary Aegis',
          manaCost: 4,
          cooldownMax: 3,
          diceExpr: '2d6+4',
          kind: 'shield',
          vfxStyle: 'hextech',
          description: 'Shields the player against incoming blows.',
          quote: '“My ward stands with you.”',
        },
      ],
    };
  }
  if (regionId === 'shurima' || regionId === 'howling_abyss' || regionId === 'demacia') {
    return {
      role: 'Vanguard Tank',
      accentColor: '#facc15',
      baseHp: 42,
      hpPerLevel: 6,
      baseMana: 20,
      baseAc: 15,
      baseAtk: 5,
      weaponName: 'Sun-Forged Halberd',
      weaponDice: '1d8+3',
      weaponDamageType: 'Slashing',
      abilities: [
        {
          id: 'reg_taunt',
          name: 'Vanguard Challenge',
          manaCost: 5,
          cooldownMax: 3,
          diceExpr: '2d6+6',
          kind: 'taunt_shield',
          vfxStyle: 'hextech',
          description: 'Draws enemy aggro for 2 rounds and reinforces shields.',
          quote: '“Eyes on me! You won’t touch my companion!”',
        },
        {
          id: 'reg_cleave',
          name: 'Rending Strike',
          manaCost: 5,
          cooldownMax: 2,
          diceExpr: '2d8+3',
          kind: 'damage',
          vfxStyle: 'slash',
          description: 'A heavy frontline cleave.',
          quote: '“Break their guard!”',
        },
        {
          id: 'reg_guard',
          name: 'Iron Bastion',
          manaCost: 4,
          cooldownMax: 3,
          diceExpr: '2d6+4',
          kind: 'shield',
          vfxStyle: 'hextech',
          description: 'Grants protective armor to an ally.',
          quote: '“Hold steady—I’ve got your flank.”',
        },
      ],
    };
  }
  return {
    role: 'Skirmisher DPS',
    accentColor: '#0ac8b9',
    baseHp: 34,
    hpPerLevel: 5,
    baseMana: 22,
    baseAc: 14,
    baseAtk: 6,
    weaponName: 'Runeterran Saber',
    weaponDice: '1d8+2',
    weaponDamageType: 'Slashing',
    abilities: [
      {
        id: 'reg_stun',
        name: 'Arcane Disruption',
        manaCost: 5,
        cooldownMax: 3,
        diceExpr: '2d6+3',
        kind: 'stun',
        vfxStyle: 'lightning',
        description: 'Disrupts and stuns the opponent.',
        quote: '“Opening created—press the attack!”',
      },
      {
        id: 'reg_strike',
        name: 'Elemental Surge',
        manaCost: 5,
        cooldownMax: 2,
        diceExpr: '2d8+3',
        kind: 'magic',
        vfxStyle: 'hextech',
        description: 'Unleashes raw Runeterran magic.',
        quote: '“Take everything I’ve got!”',
      },
      {
        id: 'reg_shield',
        name: 'Field Ward',
        manaCost: 4,
        cooldownMax: 3,
        diceExpr: '2d6+3',
        kind: 'shield',
        vfxStyle: 'hextech',
        description: 'Raises a quick protective ward.',
        quote: '“Covering your guard!”',
      },
    ],
  };
}

/**
 * Returns every recruited War Coalition ally PLUS any NPC bonded to Trusted+ (trust >= 3)
 * or explicitly listed in `progress.recruitedAllies`, enriched with Admin-uploaded portraits/names.
 */
export function getBattleEligibleAllies(
  progress: SoloStoryProgress,
  mergedNpcs: Record<string, SoloNpcDocument>
): SoloEligibleAlly[] {
  const rosterById = new Map<string, SoloAllyDef>(SOLO_ALLY_ROSTER.map((a) => [a.npcId, a]));
  const result: SoloEligibleAlly[] = [];
  const seen = new Set<string>();

  // 1. Coalition roster allies who have genuinely earned Bond Trust >= 5 (cannot be recruited with 1 click!)
  for (const allyDef of SOLO_ALLY_ROSTER) {
    const trust = progress.npcTrust?.[allyDef.npcId] ?? 0;
    if (trust < 5) continue;
    const npcDoc = mergedNpcs[allyDef.npcId];
    const kit = ALLY_KIT_BLUEPRINTS[allyDef.npcId] || getRegionalFallbackBlueprint(allyDef.regionId);
    seen.add(allyDef.npcId);
    result.push({
      npcId: allyDef.npcId,
      name: npcDoc?.name || allyDef.name,
      title: npcDoc?.title || allyDef.factionName,
      factionName: npcDoc?.faction || allyDef.factionName,
      regionId: allyDef.regionId,
      portraitUrl: npcDoc?.portraitUrl,
      role: kit.role,
      accentColor: kit.accentColor,
      sourceLabel: trust >= 8 ? `Sworn Companion (Bond ${trust})` : `Bonded Ally (Bond ${trust})`,
    });
  }

  // 2. Any other NPC (including bonus regional NPCs or Admin-authored custom NPCs) with earned Bond Trust >= 5
  const extraIds = Object.entries(progress.npcTrust || {})
    .filter(([, score]) => Number(score) >= 5)
    .map(([id]) => id);

  extraIds.forEach((npcId) => {
    if (seen.has(npcId) || rosterById.has(npcId)) return;
    const npcDoc = mergedNpcs[npcId];
    if (!npcDoc || npcDoc.role === 'villain') return;
    const kit = ALLY_KIT_BLUEPRINTS[npcId] || getRegionalFallbackBlueprint(npcDoc.regionId || 'piltover');
    const trust = progress.npcTrust?.[npcId] ?? 5;
    seen.add(npcId);
    result.push({
      npcId,
      name: npcDoc.name,
      title: npcDoc.title || 'Bonded Companion',
      factionName: npcDoc.faction || 'Runeterra',
      regionId: npcDoc.regionId || 'piltover',
      portraitUrl: npcDoc.portraitUrl,
      role: kit.role,
      accentColor: kit.accentColor,
      sourceLabel: trust >= 8 ? `Sworn Companion (Bond ${trust})` : `Bonded Ally (Bond ${trust})`,
    });
  });

  return result;
}

function getRoleInitMod(role: SoloBattleAllyRole): number {
  if (role === 'Skirmisher DPS' || role === 'Sharpshooter' || role === 'Shadow Control') return 3;
  if (role === 'Arcane Tactician' || role === 'Spirit Healer') return 2;
  return 1;
}

/**
 * Rebalances raw blueprint dice expressions into fair, player-equivalent tabletop dice
 * so recruited AI companions play like real party teammates rather than steamrolling bosses.
 */
function balanceAllyAbilityDice(expr: string, kind: SoloAllyAbilityKind): string {
  const clean = expr.replace(/\s+/g, '').toLowerCase();
  if (kind === 'heal') {
    if (clean.startsWith('2d8')) return '1d8+3';
    if (clean.startsWith('2d6')) return '1d8+2';
    return '1d6+3';
  }
  if (kind === 'shield' || kind === 'taunt_shield') {
    if (clean.startsWith('2d8')) return '1d8+4';
    if (clean.startsWith('2d6')) return '1d8+3';
    return '1d6+3';
  }
  if (kind === 'true') {
    return '1d8+2';
  }
  if (kind === 'stun') {
    return '1d6+2';
  }
  if (clean.startsWith('2d10') || clean.startsWith('2d8')) return '1d10+2';
  if (clean.startsWith('2d6')) return '1d8+2';
  return expr;
}

export function buildBattleAllyState(
  eligible: SoloEligibleAlly,
  playerLevel: number
): SoloBattleAllyState {
  const safeLevel = Math.max(1, Math.min(20, Number(playerLevel) || 1));
  const kit = ALLY_KIT_BLUEPRINTS[eligible.npcId] || getRegionalFallbackBlueprint(eligible.regionId);
  // Fair player-equivalent vitals so allies can genuinely be threatened, downed, or killed if unprotected
  const maxHp = Math.round(kit.baseHp * 0.72) + (safeLevel - 1) * Math.max(3, kit.hpPerLevel - 2);
  const maxMana = Math.max(14, Math.round(kit.baseMana * 0.85) + (safeLevel - 1));
  const attackBonus = Math.max(2, kit.baseAtk - 2) + Math.floor((safeLevel - 1) / 3);
  const ac = Math.min(16, Math.max(12, kit.baseAc - 1) + Math.floor((safeLevel - 1) / 4));
  const initMod = getRoleInitMod(kit.role);

  return {
    npcId: eligible.npcId,
    name: eligible.name,
    title: eligible.title,
    factionName: eligible.factionName,
    regionId: eligible.regionId,
    portraitUrl: eligible.portraitUrl,
    role: kit.role,
    accentColor: kit.accentColor,
    hp: maxHp,
    maxHp,
    mana: maxMana,
    maxMana,
    ac,
    attackBonus,
    initMod,
    shield: 0,
    tauntRounds: 0,
    defending: false,
    status: 'alive',
    deathSavesSuccess: 0,
    deathSavesFail: 0,
    weaponName: kit.weaponName,
    weaponDice: kit.weaponDice.replace(/\+3$/, '+2').replace(/\+4$/, '+2'),
    weaponDamageType: kit.weaponDamageType,
    abilities: kit.abilities.map((ab) => ({
      ...ab,
      diceExpr: balanceAllyAbilityDice(ab.diceExpr, ab.kind),
      manaCost: Math.max(4, ab.manaCost),
      cooldownMax: Math.max(2, ab.cooldownMax),
      cooldownRemaining: 0,
    })),
  };
}

export interface AllyAiTurnContext {
  ally: SoloBattleAllyState;
  allAllies: SoloBattleAllyState[];
  playerName: string;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  enemyName: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyAc: number;
  enemyMagicResist: number;
  enemyStunned: boolean;
  enemyChargingSpecial?: boolean;
}

export interface SoloAllyTurnResult {
  actionType: 'weapon' | 'ability' | 'defend';
  actionName: string;
  abilityId?: string;
  manaSpent: number;
  manaRestored?: number;
  cooldownApplied: number;
  damageToEnemy: number;
  isCrit: boolean;
  isMiss: boolean;
  appliedStun: boolean;
  appliedTaunt: boolean;
  appliedDefend?: boolean;
  healTarget: 'none' | 'player' | string; // 'player' or ally npcId
  healAmount: number;
  revivedAllyId?: string;
  shieldTarget: 'none' | 'player' | string;
  shieldAmount: number;
  vfxTarget: 'player' | 'enemy' | string;
  vfxStyle: 'slash' | 'hextech' | 'chem' | 'lightning' | 'spectral' | 'heal';
  floatText: string;
  floatKind: 'physical' | 'magic' | 'hextech' | 'crit' | 'heal' | 'shield' | 'miss';
  logLine: string;
  quote?: string;
  diceRoll: SoloDiceRollTelemetry;
}

export interface SoloAllyDeathSaveResult {
  d20: number;
  nextStatus: SoloAllyVitalStatus;
  nextSuccess: number;
  nextFail: number;
  recoveredHp: number;
  floatText: string;
  floatKind: 'heal' | 'miss' | 'crit' | 'physical';
  logLine: string;
  diceRoll: SoloDiceRollTelemetry;
}

/**
 * Rolls a genuine tabletop d20 Death Saving Throw for a Downed AI Ally on their initiative turn.
 */
export function executeAllyDeathSaveTurn(ally: SoloBattleAllyState): SoloAllyDeathSaveResult {
  const d20 = 1 + Math.floor(Math.random() * 20);
  const now = Date.now();

  if (d20 === 20) {
    return {
      d20,
      nextStatus: 'alive',
      nextSuccess: 0,
      nextFail: 0,
      recoveredHp: Math.max(3, Math.ceil(ally.maxHp * 0.15)),
      floatText: 'NAT 20 REVIVE!',
      floatKind: 'crit',
      logLine: `[DEATH SAVE] ${ally.name} rolls a NATURAL 20! They gasp back to consciousness with renewed fight!`,
      diceRoll: {
        id: `dr-ds-${now}-${Math.random().toString(36).slice(2, 6)}`,
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        actionName: 'Death Saving Throw',
        rollKind: 'death_save',
        d20,
        modifier: 0,
        total: d20,
        targetThreshold: 10,
        thresholdLabel: 'DC',
        outcome: 'REVIVED',
        effectTotal: Math.max(3, Math.ceil(ally.maxHp * 0.15)),
        effectLabel: 'HP Restored',
        summary: `NAT 20! ${ally.name} springs back up!`,
        timestamp: now,
      },
    };
  }

  if (d20 >= 10) {
    const nextSuccess = ally.deathSavesSuccess + 1;
    if (nextSuccess >= 3) {
      return {
        d20,
        nextStatus: 'alive',
        nextSuccess: 0,
        nextFail: 0,
        recoveredHp: Math.max(2, Math.ceil(ally.maxHp * 0.1)),
        floatText: 'STABILIZED!',
        floatKind: 'heal',
        logLine: `[DEATH SAVE] ${ally.name} rolls d20 [${d20}] (3/3 Passes) — STABILIZED and climbs back into battle!`,
        diceRoll: {
          id: `dr-ds-${now}-${Math.random().toString(36).slice(2, 6)}`,
          actorSide: 'ally',
          actorName: ally.name,
          actorRole: ally.role,
          actionName: 'Death Saving Throw',
          rollKind: 'death_save',
          d20,
          modifier: 0,
          total: d20,
          targetThreshold: 10,
          thresholdLabel: 'DC',
          outcome: 'REVIVED',
          summary: `d20 [${d20}] vs DC 10 · 3/3 Passes — Stabilized!`,
          timestamp: now,
        },
      };
    }
    return {
      d20,
      nextStatus: 'downed',
      nextSuccess,
      nextFail: ally.deathSavesFail,
      recoveredHp: 0,
      floatText: `SAVE ${nextSuccess}/3`,
      floatKind: 'heal',
      logLine: `[DEATH SAVE] ${ally.name} rolls d20 [${d20}] vs DC 10 — PASS (${nextSuccess}/3 passes, ${ally.deathSavesFail}/3 fails).`,
      diceRoll: {
        id: `dr-ds-${now}-${Math.random().toString(36).slice(2, 6)}`,
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        actionName: 'Death Saving Throw',
        rollKind: 'death_save',
        d20,
        modifier: 0,
        total: d20,
        targetThreshold: 10,
        thresholdLabel: 'DC',
        outcome: 'DEATH_PASS',
        summary: `d20 [${d20}] vs DC 10 · Pass (${nextSuccess}/3)`,
        timestamp: now,
      },
    };
  }

  const failsAdded = d20 === 1 ? 2 : 1;
  const nextFail = Math.min(3, ally.deathSavesFail + failsAdded);
  if (nextFail >= 3) {
    return {
      d20,
      nextStatus: 'killed',
      nextSuccess: ally.deathSavesSuccess,
      nextFail: 3,
      recoveredHp: 0,
      floatText: 'KILLED!',
      floatKind: 'physical',
      logLine: `[DEATH SAVE] ${ally.name} rolls d20 [${d20}] (${d20 === 1 ? 'NAT 1 · +2 Fails' : 'FAIL'}) — 3/3 Failures! ${ally.name} HAS FALLEN IN BATTLE!`,
      diceRoll: {
        id: `dr-ds-${now}-${Math.random().toString(36).slice(2, 6)}`,
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        actionName: 'Death Saving Throw',
        rollKind: 'death_save',
        d20,
        modifier: 0,
        total: d20,
        targetThreshold: 10,
        thresholdLabel: 'DC',
        outcome: 'KILLED',
        summary: `d20 [${d20}] vs DC 10 · 3/3 Fails — FALLEN IN BATTLE!`,
        timestamp: now,
      },
    };
  }

  return {
    d20,
    nextStatus: 'downed',
    nextSuccess: ally.deathSavesSuccess,
    nextFail,
    recoveredHp: 0,
    floatText: `FAIL ${nextFail}/3`,
    floatKind: 'physical',
    logLine: `[DEATH SAVE] ${ally.name} rolls d20 [${d20}] vs DC 10 — ${d20 === 1 ? 'NAT 1 (+2 FAILS)' : 'FAIL'} (${nextFail}/3 fails)! Revive them quickly!`,
    diceRoll: {
      id: `dr-ds-${now}-${Math.random().toString(36).slice(2, 6)}`,
      actorSide: 'ally',
      actorName: ally.name,
      actorRole: ally.role,
      actionName: 'Death Saving Throw',
      rollKind: 'death_save',
      d20,
      modifier: 0,
      total: d20,
      targetThreshold: 10,
      thresholdLabel: 'DC',
      outcome: 'DEATH_FAIL',
      summary: `d20 [${d20}] vs DC 10 · Fail (${nextFail}/3)`,
      timestamp: now,
    },
  };
}

/**
 * Autonomous human-like tabletop RPG AI turn engine.
 * Evaluates party HP, fallen allies, enemy AC/stun state, mana, and cooldowns,
 * then executes genuine d20 attack rolls & dice expressions.
 */
export function executeAllyAiTurn(ctx: AllyAiTurnContext): SoloAllyTurnResult {
  const {
    ally,
    allAllies,
    playerName,
    playerHp,
    playerMaxHp,
    playerShield,
    enemyName,
    enemyHp,
    enemyAc,
    enemyMagicResist,
    enemyStunned,
    enemyChargingSpecial,
  } = ctx;
  const now = Date.now();
  const rollId = () => `dr-ally-${now}-${Math.random().toString(36).slice(2, 6)}`;

  const readyAbilities = ally.abilities.filter(
    (ab) => ab.cooldownRemaining <= 0 && ally.mana >= ab.manaCost
  );

  const playerHpPct = playerHp / Math.max(1, playerMaxHp);
  const selfHpPct = ally.hp / Math.max(1, ally.maxHp);
  // Only DOWNED allies can be revived (KILLED allies are permanently out for the battle!)
  const downedAlly = allAllies.find((a) => a.npcId !== ally.npcId && a.status === 'downed');
  const injuredAlly = allAllies
    .filter((a) => a.status === 'alive' && a.hp > 0 && a.hp / Math.max(1, a.maxHp) < 0.55)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];

  // Priority 1: Revive a DOWNED teammate OR heal critically wounded player / ally
  const healAbility = readyAbilities.find((ab) => ab.kind === 'heal');
  if (healAbility) {
    if (downedAlly) {
      const healRoll = rollDiceExpression(healAbility.diceExpr, 1);
      return {
        actionType: 'ability',
        actionName: healAbility.name,
        abilityId: healAbility.id,
        manaSpent: healAbility.manaCost,
        cooldownApplied: healAbility.cooldownMax,
        damageToEnemy: 0,
        isCrit: false,
        isMiss: false,
        appliedStun: false,
        appliedTaunt: false,
        healTarget: downedAlly.npcId,
        healAmount: healRoll.total,
        revivedAllyId: downedAlly.npcId,
        shieldTarget: 'none',
        shieldAmount: 0,
        vfxTarget: downedAlly.npcId,
        vfxStyle: 'heal',
        floatText: `REVIVED +${healRoll.total}`,
        floatKind: 'heal',
        logLine: `[ALLY] ${ally.name} casts ${healAbility.name} (${healAbility.diceExpr} = ${healRoll.total}) — REVIVES downed ${downedAlly.name}!`,
        quote: healAbility.quote,
        diceRoll: {
          id: rollId(),
          actorSide: 'ally',
          actorName: ally.name,
          actorRole: ally.role,
          targetName: downedAlly.name,
          actionName: healAbility.name,
          rollKind: 'heal',
          outcome: 'REVIVED',
          effectDiceExpr: healAbility.diceExpr,
          effectTotal: healRoll.total,
          effectLabel: 'HP Revive',
          summary: `Revived ${downedAlly.name} (+${healRoll.total} HP)`,
          timestamp: now,
        },
      };
    }
    if (playerHpPct < 0.55) {
      const healRoll = rollDiceExpression(healAbility.diceExpr, 0);
      return {
        actionType: 'ability',
        actionName: healAbility.name,
        abilityId: healAbility.id,
        manaSpent: healAbility.manaCost,
        cooldownApplied: healAbility.cooldownMax,
        damageToEnemy: 0,
        isCrit: false,
        isMiss: false,
        appliedStun: false,
        appliedTaunt: false,
        healTarget: 'player',
        healAmount: healRoll.total,
        shieldTarget: 'none',
        shieldAmount: 0,
        vfxTarget: 'player',
        vfxStyle: 'heal',
        floatText: `+${healRoll.total} HP`,
        floatKind: 'heal',
        logLine: `[ALLY] ${ally.name} casts ${healAbility.name} (${healAbility.diceExpr} = ${healRoll.total}) — heals ${playerName} for +${healRoll.total} HP!`,
        quote: healAbility.quote,
        diceRoll: {
          id: rollId(),
          actorSide: 'ally',
          actorName: ally.name,
          actorRole: ally.role,
          targetName: playerName,
          actionName: healAbility.name,
          rollKind: 'heal',
          outcome: 'HEAL',
          effectDiceExpr: healAbility.diceExpr,
          effectTotal: healRoll.total,
          effectLabel: 'HP Healed',
          summary: `Healed ${playerName} (+${healRoll.total} HP)`,
          timestamp: now,
        },
      };
    }
    if (injuredAlly) {
      const healRoll = rollDiceExpression(healAbility.diceExpr, 0);
      return {
        actionType: 'ability',
        actionName: healAbility.name,
        abilityId: healAbility.id,
        manaSpent: healAbility.manaCost,
        cooldownApplied: healAbility.cooldownMax,
        damageToEnemy: 0,
        isCrit: false,
        isMiss: false,
        appliedStun: false,
        appliedTaunt: false,
        healTarget: injuredAlly.npcId,
        healAmount: healRoll.total,
        shieldTarget: 'none',
        shieldAmount: 0,
        vfxTarget: injuredAlly.npcId,
        vfxStyle: 'heal',
        floatText: `+${healRoll.total} HP`,
        floatKind: 'heal',
        logLine: `[ALLY] ${ally.name} casts ${healAbility.name} (${healAbility.diceExpr} = ${healRoll.total}) — restores +${healRoll.total} HP to ${injuredAlly.name}!`,
        quote: healAbility.quote,
        diceRoll: {
          id: rollId(),
          actorSide: 'ally',
          actorName: ally.name,
          actorRole: ally.role,
          targetName: injuredAlly.name,
          actionName: healAbility.name,
          rollKind: 'heal',
          outcome: 'HEAL',
          effectDiceExpr: healAbility.diceExpr,
          effectTotal: healRoll.total,
          effectLabel: 'HP Healed',
          summary: `Healed ${injuredAlly.name} (+${healRoll.total} HP)`,
          timestamp: now,
        },
      };
    }
  }

  // Priority 2: Smart Self-Preservation — Guard / Brace if low HP & enemy is about to unleash a Special!
  if ((selfHpPct < 0.32 || (selfHpPct < 0.48 && enemyChargingSpecial)) && ally.shield < 4 && Math.random() < 0.65) {
    const braceRoll = rollDiceExpression('1d6+3', 0);
    return {
      actionType: 'defend',
      actionName: 'Defensive Guard Stance',
      manaSpent: 0,
      manaRestored: 4,
      cooldownApplied: 0,
      damageToEnemy: 0,
      isCrit: false,
      isMiss: false,
      appliedStun: false,
      appliedTaunt: false,
      appliedDefend: true,
      healTarget: 'none',
      healAmount: 0,
      shieldTarget: ally.npcId,
      shieldAmount: braceRoll.total,
      vfxTarget: ally.npcId,
      vfxStyle: 'hextech',
      floatText: `GUARD +${braceRoll.total}`,
      floatKind: 'shield',
      logLine: `[ALLY] ${ally.name} raises a Defensive Guard (+3 AC, +${braceRoll.total} Shield, +4 Mana) to survive the oncoming blow!`,
      diceRoll: {
        id: rollId(),
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        actionName: 'Defensive Guard',
        rollKind: 'defend',
        outcome: 'DEFEND',
        effectDiceExpr: '1d6+3',
        effectTotal: braceRoll.total,
        effectLabel: 'Shield +3 AC',
        summary: `Braced (+3 AC, +${braceRoll.total} Shield, +4 MP)`,
        timestamp: now,
      },
    };
  }

  // Priority 3: Vanguard Taunt + Shield-Wall when not actively taunting
  const tauntAbility = readyAbilities.find((ab) => ab.kind === 'taunt_shield');
  if (tauntAbility && ally.tauntRounds <= 0 && !enemyStunned) {
    const shieldRoll = rollDiceExpression(tauntAbility.diceExpr, 0);
    return {
      actionType: 'ability',
      actionName: tauntAbility.name,
      abilityId: tauntAbility.id,
      manaSpent: tauntAbility.manaCost,
      cooldownApplied: tauntAbility.cooldownMax,
      damageToEnemy: 0,
      isCrit: false,
      isMiss: false,
      appliedStun: false,
      appliedTaunt: true,
      healTarget: 'none',
      healAmount: 0,
      shieldTarget: 'player',
      shieldAmount: shieldRoll.total,
      vfxTarget: 'player',
      vfxStyle: 'hextech',
      floatText: `+${shieldRoll.total} WARD`,
      floatKind: 'shield',
      logLine: `[ALLY] ${ally.name} activates ${tauntAbility.name} (${tauntAbility.diceExpr} = ${shieldRoll.total}) — TAUNTS ${enemyName} for 2 rounds & shields ${playerName} (+${shieldRoll.total})!`,
      quote: tauntAbility.quote,
      diceRoll: {
        id: rollId(),
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        targetName: playerName,
        actionName: tauntAbility.name,
        rollKind: 'shield',
        outcome: 'SHIELD',
        effectDiceExpr: tauntAbility.diceExpr,
        effectTotal: shieldRoll.total,
        effectLabel: 'Shield & Taunt',
        summary: `Taunts ${enemyName} · +${shieldRoll.total} Shield`,
        timestamp: now,
      },
    };
  }

  // Priority 4: Shield an endangered player or self when enemy is charging
  const shieldAbility = readyAbilities.find((ab) => ab.kind === 'shield');
  if (shieldAbility && (playerHpPct < 0.65 || enemyChargingSpecial) && playerShield < 6) {
    const shieldRoll = rollDiceExpression(shieldAbility.diceExpr, 0);
    return {
      actionType: 'ability',
      actionName: shieldAbility.name,
      abilityId: shieldAbility.id,
      manaSpent: shieldAbility.manaCost,
      cooldownApplied: shieldAbility.cooldownMax,
      damageToEnemy: 0,
      isCrit: false,
      isMiss: false,
      appliedStun: false,
      appliedTaunt: false,
      healTarget: 'none',
      healAmount: 0,
      shieldTarget: 'player',
      shieldAmount: shieldRoll.total,
      vfxTarget: 'player',
      vfxStyle: shieldAbility.vfxStyle,
      floatText: `+${shieldRoll.total} SHIELD`,
      floatKind: 'shield',
      logLine: `[ALLY] ${ally.name} casts ${shieldAbility.name} (${shieldAbility.diceExpr} = ${shieldRoll.total}) — grants ${playerName} +${shieldRoll.total} Shield!`,
      quote: shieldAbility.quote,
      diceRoll: {
        id: rollId(),
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        targetName: playerName,
        actionName: shieldAbility.name,
        rollKind: 'shield',
        outcome: 'SHIELD',
        effectDiceExpr: shieldAbility.diceExpr,
        effectTotal: shieldRoll.total,
        effectLabel: 'Shield',
        summary: `+${shieldRoll.total} Shield on ${playerName}`,
        timestamp: now,
      },
    };
  }

  // Priority 5: Crowd Control (Stun) — genuine d20 Attack Roll vs AC AND Enemy Saving Throw!
  const stunAbility = readyAbilities.find((ab) => ab.kind === 'stun');
  if (stunAbility && !enemyStunned && enemyHp > 16 && (enemyChargingSpecial || Math.random() < 0.55)) {
    const d20 = 1 + Math.floor(Math.random() * 20);
    const totalToHit = d20 + ally.attackBonus;
    const isCrit = d20 === 20;
    const hits = d20 > 1 && (isCrit || totalToHit >= enemyAc);

    if (!hits) {
      return {
        actionType: 'ability',
        actionName: stunAbility.name,
        abilityId: stunAbility.id,
        manaSpent: stunAbility.manaCost,
        cooldownApplied: stunAbility.cooldownMax,
        damageToEnemy: 0,
        isCrit: false,
        isMiss: true,
        appliedStun: false,
        appliedTaunt: false,
        healTarget: 'none',
        healAmount: 0,
        shieldTarget: 'none',
        shieldAmount: 0,
        vfxTarget: 'enemy',
        vfxStyle: stunAbility.vfxStyle,
        floatText: 'MISS!',
        floatKind: 'miss',
        logLine: `[ALLY] ${ally.name} casts ${stunAbility.name} — rolls d20 [${d20}] + ${ally.attackBonus} = ${totalToHit} vs AC ${enemyAc} — MISSED!`,
        diceRoll: {
          id: rollId(),
          actorSide: 'ally',
          actorName: ally.name,
          actorRole: ally.role,
          targetName: enemyName,
          actionName: stunAbility.name,
          rollKind: 'spell',
          d20,
          modifier: ally.attackBonus,
          total: totalToHit,
          targetThreshold: enemyAc,
          thresholdLabel: 'AC',
          outcome: 'MISS',
          summary: `d20 [${d20}] + ${ally.attackBonus} = ${totalToHit} vs AC ${enemyAc} — Miss`,
          timestamp: now,
        },
      };
    }

    const dmgRoll = rollDiceExpression(stunAbility.diceExpr, 0, isCrit);
    // Enemy rolls a Constitution/Will Save vs Ally DC (11 + attackBonus) to resist stun
    const saveDc = 11 + Math.min(5, ally.attackBonus);
    const enemySaveD20 = 1 + Math.floor(Math.random() * 20);
    const enemySaveMod = Math.max(1, Math.floor((enemyMagicResist - 10) / 2) + 2);
    const enemySaved = !isCrit && enemySaveD20 + enemySaveMod >= saveDc;

    return {
      actionType: 'ability',
      actionName: stunAbility.name,
      abilityId: stunAbility.id,
      manaSpent: stunAbility.manaCost,
      cooldownApplied: stunAbility.cooldownMax,
      damageToEnemy: dmgRoll.total,
      isCrit,
      isMiss: false,
      appliedStun: !enemySaved,
      appliedTaunt: false,
      healTarget: 'none',
      healAmount: 0,
      shieldTarget: 'none',
      shieldAmount: 0,
      vfxTarget: 'enemy',
      vfxStyle: stunAbility.vfxStyle,
      floatText: isCrit ? `CRIT -${dmgRoll.total}!` : enemySaved ? `-${dmgRoll.total}` : `-${dmgRoll.total} STUN`,
      floatKind: isCrit ? 'crit' : 'hextech',
      logLine: `[ALLY] ${ally.name} lands ${stunAbility.name} (d20 [${d20}] + ${ally.attackBonus} = ${totalToHit} vs AC ${enemyAc}) for ${dmgRoll.total} dmg — ${
        enemySaved
          ? `${enemyName} passes Save (${enemySaveD20}+${enemySaveMod} vs DC ${saveDc}) & resists Stun!`
          : `${enemyName} fails Save (${enemySaveD20}+${enemySaveMod} vs DC ${saveDc}) & is STUNNED!`
      }`,
      quote: stunAbility.quote,
      diceRoll: {
        id: rollId(),
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        targetName: enemyName,
        actionName: stunAbility.name,
        rollKind: 'spell',
        d20,
        modifier: ally.attackBonus,
        total: totalToHit,
        targetThreshold: enemyAc,
        thresholdLabel: 'AC',
        outcome: isCrit ? 'CRIT' : enemySaved ? 'HIT' : 'STUNNED',
        effectDiceExpr: stunAbility.diceExpr,
        effectTotal: dmgRoll.total,
        effectLabel: enemySaved ? 'Dmg (Stun Resisted)' : 'Dmg + STUN!',
        summary: `d20 [${d20}]+${ally.attackBonus}=${totalToHit} vs AC ${enemyAc} · -${dmgRoll.total}${enemySaved ? ' (Resisted Stun)' : ' + STUN'}`,
        timestamp: now,
      },
    };
  }

  // Priority 6: Offensive Ability (ALWAYS rolls d20 + Atk vs Enemy AC/MR — can miss or crit!)
  const offensiveAbility = readyAbilities.find(
    (ab) => ab.kind === 'true' || ab.kind === 'magic' || ab.kind === 'damage'
  );
  if (offensiveAbility && (enemyHp <= 25 || Math.random() < 0.58)) {
    const d20 = 1 + Math.floor(Math.random() * 20);
    const atkBonus = ally.attackBonus;
    const totalToHit = d20 + atkBonus;
    const isCrit = d20 === 20;
    const targetDef = offensiveAbility.kind === 'magic' ? enemyMagicResist : enemyAc;
    const thresholdLabel: 'AC' | 'MR' = offensiveAbility.kind === 'magic' ? 'MR' : 'AC';
    const hits = d20 > 1 && (isCrit || totalToHit >= targetDef);

    if (!hits) {
      return {
        actionType: 'ability',
        actionName: offensiveAbility.name,
        abilityId: offensiveAbility.id,
        manaSpent: offensiveAbility.manaCost,
        cooldownApplied: offensiveAbility.cooldownMax,
        damageToEnemy: 0,
        isCrit: false,
        isMiss: true,
        appliedStun: false,
        appliedTaunt: false,
        healTarget: 'none',
        healAmount: 0,
        shieldTarget: 'none',
        shieldAmount: 0,
        vfxTarget: 'enemy',
        vfxStyle: offensiveAbility.vfxStyle,
        floatText: 'MISS!',
        floatKind: 'miss',
        logLine: `[ALLY] ${ally.name} casts ${offensiveAbility.name} (d20 [${d20}] + ${atkBonus} = ${totalToHit} vs ${thresholdLabel} ${targetDef}) — ${d20 === 1 ? 'NAT 1 FUMBLE!' : 'deflected!'}`,
        diceRoll: {
          id: rollId(),
          actorSide: 'ally',
          actorName: ally.name,
          actorRole: ally.role,
          targetName: enemyName,
          actionName: offensiveAbility.name,
          rollKind: 'spell',
          d20,
          modifier: atkBonus,
          total: totalToHit,
          targetThreshold: targetDef,
          thresholdLabel,
          outcome: 'MISS',
          summary: `d20 [${d20}] + ${atkBonus} = ${totalToHit} vs ${thresholdLabel} ${targetDef} — Miss`,
          timestamp: now,
        },
      };
    }

    const dmgRoll = rollDiceExpression(offensiveAbility.diceExpr, 0, isCrit);
    const floatKind: SoloAllyTurnResult['floatKind'] = isCrit
      ? 'crit'
      : offensiveAbility.kind === 'true'
        ? 'hextech'
        : offensiveAbility.kind === 'magic'
          ? 'magic'
          : 'physical';

    return {
      actionType: 'ability',
      actionName: offensiveAbility.name,
      abilityId: offensiveAbility.id,
      manaSpent: offensiveAbility.manaCost,
      cooldownApplied: offensiveAbility.cooldownMax,
      damageToEnemy: dmgRoll.total,
      isCrit,
      isMiss: false,
      appliedStun: false,
      appliedTaunt: false,
      healTarget: 'none',
      healAmount: 0,
      shieldTarget: 'none',
      shieldAmount: 0,
      vfxTarget: 'enemy',
      vfxStyle: offensiveAbility.vfxStyle,
      floatText: isCrit ? `CRIT -${dmgRoll.total}!` : `-${dmgRoll.total}`,
      floatKind,
      logLine: `[ALLY] ${ally.name} casts ${offensiveAbility.name} (d20 [${d20}] + ${atkBonus} = ${totalToHit} vs ${thresholdLabel} ${targetDef}) — deals ${dmgRoll.total} ${offensiveAbility.kind.toUpperCase()} dmg${isCrit ? ' — NAT 20 CRIT!' : '!'}`,
      quote: offensiveAbility.quote,
      diceRoll: {
        id: rollId(),
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        targetName: enemyName,
        actionName: offensiveAbility.name,
        rollKind: 'spell',
        d20,
        modifier: atkBonus,
        total: totalToHit,
        targetThreshold: targetDef,
        thresholdLabel,
        outcome: isCrit ? 'CRIT' : 'HIT',
        effectDiceExpr: offensiveAbility.diceExpr,
        effectTotal: dmgRoll.total,
        effectLabel: `${offensiveAbility.kind.toUpperCase()} Dmg`,
        summary: `d20 [${d20}]+${atkBonus}=${totalToHit} vs ${thresholdLabel} ${targetDef} · -${dmgRoll.total}`,
        timestamp: now,
      },
    };
  }

  // Fallback / Standard Turn: Primary Weapon Attack with full d20 roll vs Enemy AC!
  const d20 = 1 + Math.floor(Math.random() * 20);
  const totalToHit = d20 + ally.attackBonus;
  const isCrit = d20 === 20;
  const hits = d20 > 1 && (isCrit || totalToHit >= enemyAc);

  if (!hits) {
    return {
      actionType: 'weapon',
      actionName: ally.weaponName,
      manaSpent: 0,
      cooldownApplied: 0,
      damageToEnemy: 0,
      isCrit: false,
      isMiss: true,
      appliedStun: false,
      appliedTaunt: false,
      healTarget: 'none',
      healAmount: 0,
      shieldTarget: 'none',
      shieldAmount: 0,
      vfxTarget: 'enemy',
      vfxStyle: 'slash',
      floatText: 'MISS',
      floatKind: 'miss',
      logLine: `[ALLY] ${ally.name} attacks with ${ally.weaponName} (d20 [${d20}] + ${ally.attackBonus} = ${totalToHit} vs AC ${enemyAc}) — ${
        d20 === 1 ? 'NAT 1 fumble!' : 'blocked!'
      }`,
      diceRoll: {
        id: rollId(),
        actorSide: 'ally',
        actorName: ally.name,
        actorRole: ally.role,
        targetName: enemyName,
        actionName: ally.weaponName,
        rollKind: 'attack',
        d20,
        modifier: ally.attackBonus,
        total: totalToHit,
        targetThreshold: enemyAc,
        thresholdLabel: 'AC',
        outcome: 'MISS',
        summary: `d20 [${d20}]+${ally.attackBonus}=${totalToHit} vs AC ${enemyAc} — Miss`,
        timestamp: now,
      },
    };
  }

  const dmgRoll = rollDiceExpression(ally.weaponDice, 0, isCrit);
  return {
    actionType: 'weapon',
    actionName: ally.weaponName,
    manaSpent: 0,
    cooldownApplied: 0,
    damageToEnemy: dmgRoll.total,
    isCrit,
    isMiss: false,
    appliedStun: false,
    appliedTaunt: false,
    healTarget: 'none',
    healAmount: 0,
    shieldTarget: 'none',
    shieldAmount: 0,
    vfxTarget: 'enemy',
    vfxStyle: 'slash',
    floatText: isCrit ? `CRIT -${dmgRoll.total}!` : `-${dmgRoll.total}`,
    floatKind: isCrit ? 'crit' : 'physical',
    logLine: `[ALLY] ${ally.name} strikes with ${ally.weaponName} (d20 [${d20}] + ${ally.attackBonus} = ${totalToHit} vs AC ${enemyAc}) for ${dmgRoll.total} ${ally.weaponDamageType} dmg${
      isCrit ? ' — NAT 20 CRIT!' : '!'
    }`,
    diceRoll: {
      id: rollId(),
      actorSide: 'ally',
      actorName: ally.name,
      actorRole: ally.role,
      targetName: enemyName,
      actionName: ally.weaponName,
      rollKind: 'attack',
      d20,
      modifier: ally.attackBonus,
      total: totalToHit,
      targetThreshold: enemyAc,
      thresholdLabel: 'AC',
      outcome: isCrit ? 'CRIT' : 'HIT',
      effectDiceExpr: ally.weaponDice,
      effectTotal: dmgRoll.total,
      effectLabel: `${ally.weaponDamageType} Dmg`,
      summary: `d20 [${d20}]+${ally.attackBonus}=${totalToHit} vs AC ${enemyAc} · -${dmgRoll.total}`,
      timestamp: now,
    },
  };
}
