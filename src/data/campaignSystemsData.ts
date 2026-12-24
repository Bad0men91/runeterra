import {
  ActiveRunePuzzle,
  Character,
  CharacterEternals,
  CorruptionState,
  EternalMilestoneCallout,
  PartyTrophy,
  PendingAmbushEncounter,
  RegionalHeatState,
  SentientWeaponWhisper,
  WantedPoster,
} from '../types';

// ============================================================================
// 1. INTERACTIVE HEXTECH VAULTS & RUNE PUZZLES
// ============================================================================

export interface CipherPreset {
  id: string;
  title: string;
  plaintext: string;
  clue: string;
  flavor: string;
  difficulty: 'Apprentice' | 'Artisan' | 'Master';
}

export const NOXIAN_CIPHER_PRESETS: CipherPreset[] = [
  {
    id: 'cipher-trifarix',
    title: 'Immortal Bastion Iron Gate',
    plaintext: 'VISION MIGHT GUILE',
    clue: 'The three pillars of the Noxian Trifarix council.',
    flavor: 'A crimson iron seal bars the vault door. Rotating brass glyphs hum with Black Rose ward-magic.',
    difficulty: 'Apprentice',
  },
  {
    id: 'cipher-black-rose',
    title: 'Pale Lady Reliquary Lock',
    plaintext: 'THE BLACK ROSE BLOOMS',
    clue: 'Whispered password of LeBlanc’s secret cabal beneath Noxus Prime.',
    flavor: 'Thorns of shadow coil around a mirror-faced coffer. Speak the true phrase to break the ward.',
    difficulty: 'Artisan',
  },
  {
    id: 'cipher-hexcore',
    title: 'Piltover Academy Sealed Archive',
    plaintext: 'PROGRESS BY HEXCORE',
    clue: 'Motto etched inside Jayce & Viktor’s restricted laboratory.',
    flavor: 'Blue crystal conduits lock the steel blast shutters. Decode the frequency cipher to disengage.',
    difficulty: 'Apprentice',
  },
  {
    id: 'cipher-mordekaiser',
    title: 'Mitna Rachnun Iron Seal',
    plaintext: 'DESTINY DOMINATION DECEIT',
    clue: 'The three words spoken by the Iron Revenant across the Death Realm.',
    flavor: 'Ancient Ochnun runes burn sickly teal across an obsidian monolith.',
    difficulty: 'Master',
  },
  {
    id: 'cipher-bilgewater',
    title: 'Slaughter Docks Contraband Vault',
    plaintext: 'PAY THE TITHE',
    clue: 'Every Bilgewater captain knows the price owed to the Bearded Lady.',
    flavor: 'Barnacle-crusted brass tumblers guard a smuggler’s sunken chest.',
    difficulty: 'Apprentice',
  },
];

export const HEXTECH_VAULT_PRESETS = [
  {
    id: 'vault-piltover-chest',
    title: 'Piltover Hextech Lockbox',
    flavor: 'Align the 3 concentric brass-and-crystal conduit rings to complete the arcane circuit at 12 o’clock.',
    difficulty: 'Apprentice' as const,
    rings: 3,
    coupled: false,
  },
  {
    id: 'vault-zaun-sump-door',
    title: 'Zaun Chem-Baron Bulkhead',
    flavor: 'The outer and inner pressurized relays are linked. Rotate carefully to align all 3 nodes without tripping the alarm.',
    difficulty: 'Artisan' as const,
    rings: 3,
    coupled: true,
  },
  {
    id: 'vault-shurima-sun-disc',
    title: 'Ancient Shuriman Relic Vault',
    flavor: 'Four interlocking solar-gold astrolabe rings guard a sealed Ascended chamber. Synchronize every conduit to open the door.',
    difficulty: 'Master' as const,
    rings: 4,
    coupled: true,
  },
];

export function caesarEncode(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  return text
    .toUpperCase()
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + s) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

export function createRunePuzzle(params: {
  type: 'hextech_rings' | 'noxian_cipher';
  title: string;
  flavor: string;
  difficulty: 'Apprentice' | 'Artisan' | 'Master';
  rewardGold?: number;
  rewardNote?: string;
  cipherPlaintext?: string;
  cipherClue?: string;
}): ActiveRunePuzzle {
  const id = `puzzle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (params.type === 'hextech_rings') {
    const ringCount = params.difficulty === 'Master' ? 4 : 3;
    const targets = Array.from({ length: ringCount }, () => 0); // 12 o'clock alignment (sector 0)
    const starts = Array.from({ length: ringCount }, (_, i) => ((i * 2 + Math.floor(Math.random() * 5) + 2) % 8));
    // Ensure not already solved
    if (starts.every((s, i) => s === targets[i])) {
      starts[0] = (starts[0] + 3) % 8;
    }
    return {
      id,
      type: 'hextech_rings',
      title: params.title,
      flavor: params.flavor,
      difficulty: params.difficulty,
      ringTargets: targets,
      ringStarts: starts,
      ringCoupled: params.difficulty !== 'Apprentice',
      rewardGold: params.rewardGold || 0,
      rewardNote: params.rewardNote || 'Unlocks the sealed chest or passage',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
  }

  const preset = NOXIAN_CIPHER_PRESETS[Math.floor(Math.random() * NOXIAN_CIPHER_PRESETS.length)];
  const shift =
    params.difficulty === 'Apprentice'
      ? 3
      : params.difficulty === 'Artisan'
        ? 7
        : 11 + Math.floor(Math.random() * 7);

  return {
    id,
    type: 'noxian_cipher',
    title: params.title || preset.title,
    flavor: params.flavor || preset.flavor,
    difficulty: params.difficulty,
    cipherPlaintext: (params.cipherPlaintext || preset.plaintext).toUpperCase().trim(),
    cipherShift: shift,
    cipherClue: params.cipherClue || preset.clue,
    rewardGold: params.rewardGold || 0,
    rewardNote: params.rewardNote || 'Disarms the ward and reveals hidden vault contents',
    status: 'active',
    createdAt: new Date().toISOString(),
  };
}

/**
 * High Intelligence or Arcana proficiency unlocks extra tactical hint charges during puzzles.
 */
export function getPuzzleHintCharges(char?: Character | null): {
  charges: number;
  intScore: number;
  intMod: number;
  hasArcana: boolean;
  reason: string;
} {
  if (!char) {
    return { charges: 1, intScore: 10, intMod: 0, hasArcana: false, reason: 'Base Adventurer Instinct (1 Hint)' };
  }
  const intScore = Number(char.stats?.int ?? 10);
  const intMod = Math.floor((intScore - 10) / 2);
  const hasArcana = Boolean(char.skills?.arcana);
  let charges = 1;
  const reasons: string[] = [];
  if (intScore >= 14) {
    charges += 1;
    reasons.push(`High INT (${intScore})`);
  }
  if (intScore >= 18) {
    charges += 1;
    reasons.push('Genius Intellect');
  }
  if (hasArcana) {
    charges += 1;
    reasons.push('Arcana Trained');
  }
  return {
    charges: Math.min(4, charges),
    intScore,
    intMod,
    hasArcana,
    reason: reasons.length > 0 ? reasons.join(' + ') : `Standard INT (${intScore})`,
  };
}

// ============================================================================
// 2. SHIMMER & VOID CORRUPTION METER + BACKLASH TABLE
// ============================================================================

export interface CorruptionTierInfo {
  tierName: 'Dormant' | 'Tempted' | 'Volatile' | 'Fracturing' | 'Consumed';
  min: number;
  max: number;
  bonusDamageDice: string;
  bonusDamageAvg: number;
  grantsFreeCast: boolean;
  critThreshold: number;
  screenStaticIntensity: 'none' | 'low' | 'high' | 'extreme';
  textColor: string;
  barGradient: string;
  summary: string;
}

export function getCorruptionTier(levelRaw: number): CorruptionTierInfo {
  const level = Math.max(0, Math.min(100, Math.round(levelRaw || 0)));
  if (level >= 95) {
    return {
      tierName: 'Consumed',
      min: 95,
      max: 100,
      bonusDamageDice: '4d10',
      bonusDamageAvg: 22,
      grantsFreeCast: true,
      critThreshold: 18,
      screenStaticIntensity: 'extreme',
      textColor: 'text-fuchsia-300',
      barGradient: 'from-fuchsia-600 via-rose-500 to-amber-400',
      summary: '+4d10 explosive damage, Free Cast, Crit 18–20 · Severe Backlash every surge!',
    };
  }
  if (level >= 75) {
    return {
      tierName: 'Fracturing',
      min: 75,
      max: 94,
      bonusDamageDice: '3d8',
      bonusDamageAvg: 13,
      grantsFreeCast: true,
      critThreshold: 19,
      screenStaticIntensity: 'high',
      textColor: 'text-rose-300',
      barGradient: 'from-purple-600 via-fuchsia-500 to-rose-500',
      summary: '+3d8 bonus damage, Free Cast, Crit 19–20 · Heavy static & Backlash table roll',
    };
  }
  if (level >= 50) {
    return {
      tierName: 'Volatile',
      min: 50,
      max: 74,
      bonusDamageDice: '2d6',
      bonusDamageAvg: 7,
      grantsFreeCast: true,
      critThreshold: 20,
      screenStaticIntensity: 'low',
      textColor: 'text-purple-300',
      barGradient: 'from-violet-600 to-fuchsia-500',
      summary: '+2d6 bonus damage & 1 Free Spell Cast (0 MP) · Edge static active',
    };
  }
  if (level >= 25) {
    return {
      tierName: 'Tempted',
      min: 25,
      max: 49,
      bonusDamageDice: '1d6',
      bonusDamageAvg: 3,
      grantsFreeCast: false,
      critThreshold: 20,
      screenStaticIntensity: 'none',
      textColor: 'text-violet-300',
      barGradient: 'from-indigo-500 to-purple-500',
      summary: '+1d6 bonus Shimmer/Void/Darkin damage on hits',
    };
  }
  return {
    tierName: 'Dormant',
    min: 0,
    max: 24,
    bonusDamageDice: '',
    bonusDamageAvg: 0,
    grantsFreeCast: false,
    critThreshold: 20,
    screenStaticIntensity: 'none',
    textColor: 'text-[#a0b0c8]',
    barGradient: 'from-slate-600 to-slate-500',
    summary: 'Clean blood & mind — no corruption bonuses or backlash risk.',
  };
}

export interface CorruptionBacklashEntry {
  roll: number;
  title: string;
  effect: string;
  selfDamage?: number;
  statusApplied?: 'Stunned' | 'Ignited' | 'Slowed';
  manaDrain?: number;
}

export const CORRUPTION_BACKLASH_TABLE: CorruptionBacklashEntry[] = [
  {
    roll: 1,
    title: 'Shimmer Vascular Burn',
    effect: 'Magenta veins flare beneath your skin. Take 8 necrotic recoil damage immediately.',
    selfDamage: 8,
  },
  {
    roll: 2,
    title: 'Void Static Blackout',
    effect: 'Reality fractures across your vision. Suffer 5 psychic damage and Slowed for 1 turn.',
    selfDamage: 5,
    statusApplied: 'Slowed',
  },
  {
    roll: 3,
    title: 'Darkin Blood-Price',
    effect: 'Your weapon drinks directly from your vitality. Lose 10 HP, but your next strike gains +4 to hit.',
    selfDamage: 10,
  },
  {
    roll: 4,
    title: 'Arcane Feedback Arc',
    effect: 'Volatile energy leaks from your core. Lose 3 Mana and take 4 force damage.',
    selfDamage: 4,
    manaDrain: 3,
  },
  {
    roll: 5,
    title: 'Chem-Overdrive Tremor',
    effect: 'Adrenaline spikes uncontrollably. Ignited with chem-fire for 2 turns (take 4 burn per turn).',
    statusApplied: 'Ignited',
  },
  {
    roll: 6,
    title: 'Icathian Rift Tear',
    effect: 'A miniature Void fissure cracks at your feet! Take 6 Void damage; nearby shadows whisper your name.',
    selfDamage: 6,
  },
  {
    roll: 7,
    title: 'Nerve-Lock Seizure',
    effect: 'Forbidden power overwhelms your nervous system. Stunned until the end of your next reaction window.',
    selfDamage: 5,
    statusApplied: 'Stunned',
  },
  {
    roll: 8,
    title: 'Hollowed Aura',
    effect: 'Heals and shields feel numb until you rest; lose 2 Mana to stabilize your spirit.',
    manaDrain: 2,
  },
  {
    roll: 9,
    title: 'Crimson Echo',
    effect: 'An unnatural laugh echoes from your gear. Take 7 psychic damage as the relic demands blood.',
    selfDamage: 7,
  },
  {
    roll: 10,
    title: 'Volatile Surge (Lucky Conduit)',
    effect: 'You barely channel the backlash outward! Take only 2 recoil damage and keep your Free Cast charged.',
    selfDamage: 2,
  },
];

export function rollCorruptionBacklash(source: CorruptionState['source'] = 'shimmer'): CorruptionBacklashEntry {
  const idx = Math.floor(Math.random() * CORRUPTION_BACKLASH_TABLE.length);
  const entry = CORRUPTION_BACKLASH_TABLE[idx];
  const prefix = source === 'darkin' ? 'Darkin' : source === 'void' ? 'Void' : 'Shimmer';
  return {
    ...entry,
    title: `${entry.title} (${prefix})`,
  };
}

export function getDefaultCorruption(): CorruptionState {
  return {
    level: 0,
    source: 'shimmer',
    freeCastAvailable: false,
    backlashCount: 0,
  };
}

// ============================================================================
// 3. RUNETERRA WANTED POSTERS & REGIONAL HEAT METER
// ============================================================================

export const INITIAL_REGIONAL_HEAT: Record<string, RegionalHeatState> = {
  piltover: {
    regionId: 'piltover',
    regionName: 'Piltover',
    heat: 15,
    authority: 'Piltover Enforcers & Sheriff Caitlyn’s Wardens',
    incidents: ['Unregistered arcane discharge logged near the Hexgates'],
  },
  demacia: {
    regionId: 'demacia',
    regionName: 'Demacia',
    heat: 10,
    authority: 'Demacian Mageseekers & Dauntless Vanguard',
    incidents: [],
  },
  bilgewater: {
    regionId: 'bilgewater',
    regionName: 'Bilgewater',
    heat: 25,
    authority: 'Slaughter Docks Reavers & Bounty Guild',
    incidents: ['Unpaid tavern tab & dice dispute at the Slaughter Docks'],
  },
  zaun: {
    regionId: 'zaun',
    regionName: 'Zaun',
    heat: 20,
    authority: 'Chem-Baron Enforcers & Sump Syndicates',
    incidents: [],
  },
  noxus: {
    regionId: 'noxus',
    regionName: 'Noxus',
    heat: 10,
    authority: 'Trifarian Legion & Black Rose Inquisitors',
    incidents: [],
  },
  ionia: {
    regionId: 'ionia',
    regionName: 'Ionia',
    heat: 5,
    authority: 'Order of Shadow & Kinkou Watchers',
    incidents: [],
  },
};

export const INITIAL_NPC_WANTED_POSTERS: WantedPoster[] = [
  {
    id: 'wanted-npc-jinx',
    targetType: 'npc',
    name: 'Jinx',
    alias: 'The Loose Cannon',
    region: 'Piltover',
    issuingAuthority: 'Piltover Enforcers',
    bountyGold: 12500,
    wantedStars: 5,
    crimes: [
      'Destruction of the Progress Day Treasury',
      'Hijacking of Hextech Sky-Barge #4',
      '14 Counts of Unlicensed Explosive Artistry',
    ],
    status: 'active',
    notes: 'Approach with extreme caution. Known to carry modified Shimmer-fed minigun and chomper traps.',
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'wanted-npc-tf',
    targetType: 'npc',
    name: 'Twisted Fate & Graves',
    alias: 'The Card Master & The Outlaw',
    region: 'Bilgewater',
    issuingAuthority: 'Bilgewater Bounty Syndicate',
    bountyGold: 6400,
    wantedStars: 4,
    crimes: [
      'Grand Larceny at the Dead Pool Vault',
      'Rigging High-Stakes Riverboat Games',
      'Destruction of Pier 9 Warehouse',
    ],
    status: 'active',
    notes: 'Alive preferred for interrogation; Destiny teleportation makes perimeter wards mandatory.',
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'wanted-npc-sylas',
    targetType: 'npc',
    name: 'Sylas of Dregbourne',
    alias: 'The Unshackled',
    region: 'Demacia',
    issuingAuthority: 'Order of Mageseekers',
    bountyGold: 15000,
    wantedStars: 5,
    crimes: [
      'High Treason Against the Crown of Demacia',
      'Shattering of Petricite Containment Vaults',
      'Inciting Armed Mage Rebellion',
    ],
    status: 'active',
    notes: 'Wields stolen Petricite chains capable of siphoning caster spells.',
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
];

export function getHeatTier(heat: number): {
  label: string;
  color: string;
  barClass: string;
  ambushChance: number;
} {
  if (heat >= 90) {
    return { label: 'KILL ON SIGHT · AMBUSH IMMINENT', color: 'text-red-400', barClass: 'bg-red-500', ambushChance: 85 };
  }
  if (heat >= 75) {
    return { label: 'ACTIVE MANHUNT', color: 'text-orange-400', barClass: 'bg-orange-500', ambushChance: 60 };
  }
  if (heat >= 50) {
    return { label: 'HIGH ALERT', color: 'text-amber-300', barClass: 'bg-amber-400', ambushChance: 30 };
  }
  if (heat >= 25) {
    return { label: 'SUSPICIOUS', color: 'text-yellow-200', barClass: 'bg-yellow-400', ambushChance: 10 };
  }
  return { label: 'CALM', color: 'text-emerald-300', barClass: 'bg-emerald-500', ambushChance: 0 };
}

export function getWantedTierLabel(bountyGold: number, stars: number): string {
  if (stars >= 5 || bountyGold >= 10000) return 'Enemy of the Realm';
  if (stars >= 4 || bountyGold >= 3000) return 'Most Wanted';
  if (stars >= 3 || bountyGold >= 1000) return 'Notorious Outlaw';
  if (stars >= 2 || bountyGold >= 300) return 'Regional Fugitive';
  if (stars >= 1 || bountyGold > 0) return 'Person of Interest';
  return 'Clean Record';
}

export function rollBountyHunterAmbush(regionId: string): PendingAmbushEncounter {
  const r = (regionId || 'bilgewater').toLowerCase();
  const id = `ambush-${Date.now()}`;
  const triggeredAt = new Date().toISOString();

  if (r === 'piltover') {
    return {
      id,
      regionId: 'piltover',
      regionName: 'Piltover',
      title: 'Piltover Hextech Enforcer Raid',
      authority: 'Sheriff’s Special Response Squad',
      flavor: 'Blue hex-sirens pierce the fog! Armored Wardens seal both ends of the Promenade with sniper lasers locked on the party.',
      triggeredAt,
      enemies: [
        { name: 'Piltover Hextech Warden Captain', hp: 105, ac: 16, attackStr: '+7 (2d8+4 piercing)', category: 'Humanoid', isBoss: true },
        { name: 'Enforcer Hex-Rifle Sniper', hp: 58, ac: 14, attackStr: '+7 (2d6+4 piercing)', category: 'Humanoid' },
        { name: 'Clockwork Enforcer Automaton', hp: 72, ac: 16, attackStr: '+6 (2d6+3 bludgeoning)', category: 'Construct' },
      ],
    };
  }
  if (r === 'demacia') {
    return {
      id,
      regionId: 'demacia',
      regionName: 'Demacia',
      title: 'Mageseeker Inquisitor Ambush',
      authority: 'Demacian Mageseeker Order',
      flavor: 'Petricite shackles clang through the marble colonnade as hooded Mageseekers drop anti-magic wards around you!',
      triggeredAt,
      enemies: [
        { name: 'High Mageseeker Inquisitor', hp: 112, ac: 17, attackStr: '+7 (2d8+4 radiant)', category: 'Humanoid', isBoss: true },
        { name: 'Petricite Chain-Warden', hp: 64, ac: 15, attackStr: '+6 (1d10+4 bludgeoning)', category: 'Humanoid' },
        { name: 'Petricite Hound Construct', hp: 54, ac: 15, attackStr: '+5 (2d6+3 piercing)', category: 'Construct' },
      ],
    };
  }
  if (r === 'zaun') {
    return {
      id,
      regionId: 'zaun',
      regionName: 'Zaun',
      title: 'Chem-Baron Shimmer Hit Squad',
      authority: 'Sump Syndicate Contract Killers',
      flavor: 'Emerald gas canisters hiss from the catwalks above as Shimmer-jacked thugs drop in to collect the bounty!',
      triggeredAt,
      enemies: [
        { name: 'Chem-Baron’s Shimmer Enforcer', hp: 118, ac: 15, attackStr: '+8 (2d10+4 slashing)', category: 'Humanoid', isBoss: true },
        { name: 'Zaun Chem-Gunner', hp: 56, ac: 13, attackStr: '+6 (2d6+3 acid)', category: 'Humanoid' },
        { name: 'Sump-Blade Cutthroat', hp: 48, ac: 14, attackStr: '+6 (2d6+4 piercing)', category: 'Humanoid' },
      ],
    };
  }
  if (r === 'noxus') {
    return {
      id,
      regionId: 'noxus',
      regionName: 'Noxus',
      title: 'Trifarian Bounty Executioners',
      authority: 'Noxian High Command',
      flavor: 'Heavy crimson cloaks part in the alley. A Trifarian Reckoner raises a serrated axe to claim your heads for the Empire.',
      triggeredAt,
      enemies: [
        { name: 'Trifarian Bounty Reckoner', hp: 125, ac: 17, attackStr: '+8 (2d10+5 slashing)', category: 'Humanoid', isBoss: true },
        { name: 'Black Rose Shadow Blade', hp: 62, ac: 15, attackStr: '+7 (2d6+4 necrotic)', category: 'Humanoid' },
      ],
    };
  }
  return {
    id,
    regionId: 'bilgewater',
    regionName: 'Bilgewater',
    title: 'Slaughter Docks Bounty Hunters',
    authority: 'Bilgewater Headhunter Guild',
    flavor: 'Harpoon lines slam into the planks around your boots! Grizzled Bilgewater bounty hunters grin from the rigging with primed flintlocks.',
    triggeredAt,
    enemies: [
      { name: 'Dread-Captain Bounty Hunter', hp: 110, ac: 15, attackStr: '+7 (2d8+4 piercing)', category: 'Humanoid', isBoss: true },
      { name: 'Slaughter-Dock Harpooner', hp: 62, ac: 14, attackStr: '+6 (2d6+4 piercing)', category: 'Humanoid' },
      { name: 'Powder-Keg Deckhand', hp: 46, ac: 13, attackStr: '+5 (2d6+2 fire)', category: 'Humanoid' },
    ],
  };
}

// ============================================================================
// 4. PARTY TROPHY ROOM & FALLEN HERO SHOP TRANSFER
// ============================================================================

const BOSS_TROPHY_CATALOG: Array<{
  match: RegExp;
  trophyName: string;
  icon: string;
  rarity: PartyTrophy['rarity'];
  buffName: string;
  buffDescription: string;
  buffStatSummary: string;
  shopPriceGold: number;
}> = [
  {
    match: /baron|nashor/i,
    trophyName: 'Baron Nashor’s Acidic Fang',
    icon: '🟣',
    rarity: 'Mythic',
    buffName: 'Hand of Baron',
    buffDescription: 'Empowers every champion in the party with Void-forged siege strength.',
    buffStatSummary: '+2 Attack & +15 Max HP',
    shopPriceGold: 2500,
  },
  {
    match: /aatrox|darkin|rhaast|varus/i,
    trophyName: 'Fractured Darkin Blade Shard',
    icon: '🩸',
    rarity: 'Mythic',
    buffName: 'World-Ender’s Defiance',
    buffDescription: 'Radiates crimson war-fervor; melee strikes siphon resolve.',
    buffStatSummary: '+3 Weapon Damage & +1 Crit Range',
    shopPriceGold: 2200,
  },
  {
    match: /viego|ruined|mordekaiser|thresh|karthus|hecarim/i,
    trophyName: 'Crown Shard of the Black Mist',
    icon: '👑',
    rarity: 'Legendary',
    buffName: 'Mist-Breaker’s Resolve',
    buffDescription: 'Hardens the party’s spirits against necrotic and Harrowing dread.',
    buffStatSummary: '+3 Magic Resist & +10 Opening Shield',
    shopPriceGold: 1600,
  },
  {
    match: /dragon|drake|elder|aurelion/i,
    trophyName: 'Elder Drake Cinder-Horn',
    icon: '🔥',
    rarity: 'Legendary',
    buffName: 'Aspect of the Dragon',
    buffDescription: 'Ignites party attacks with elemental dragonfire.',
    buffStatSummary: '+1d6 Fire Bonus Damage',
    shopPriceGold: 1800,
  },
  {
    match: /herald|void|vel|cho|bel/i,
    trophyName: 'Rift Herald’s Void-Eye Core',
    icon: '👁️',
    rarity: 'Epic',
    buffName: 'Eye of the Rift',
    buffDescription: 'Sharpens tactical foresight and opening charges.',
    buffStatSummary: '+2 Initiative & +2 AP',
    shopPriceGold: 950,
  },
];

export function createBossTrophy(
  bossName: string,
  slayer: { id?: string; name: string },
  dateOverride?: string
): PartyTrophy {
  const matched = BOSS_TROPHY_CATALOG.find((t) => t.match.test(bossName));
  const cleanDate = dateOverride || new Date().toISOString().slice(0, 10);
  return {
    id: `trophy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: matched ? matched.trophyName : `Trophy Relic of ${bossName}`,
    bossName,
    icon: matched ? matched.icon : '🏆',
    rarity: matched ? matched.rarity : 'Epic',
    dateDefeated: cleanDate,
    slainByCharacterId: slayer.id,
    slainByCharacterName: slayer.name,
    ownerCharacterId: slayer.id || null,
    displayedOnSheet: true,
    buffName: matched ? matched.buffName : `${bossName} Slayer’s Banner`,
    buffDescription: matched
      ? matched.buffDescription
      : `A prized battle trophy honoring the fall of ${bossName}.`,
    buffStatSummary: matched ? matched.buffStatSummary : '+1 Attack & +5 Opening Shield',
    buffActive: false,
    status: 'claimed',
    shopPriceGold: matched ? matched.shopPriceGold : 750,
    milestoneType: 'boss_kill',
    loreNote: `Final blow struck by ${slayer.name} on ${cleanDate}.`,
  };
}

/**
 * When a champion dies, all trophies currently owned by that champion move to the Shop
 * for anyone to purchase — permanently preserving `slainByCharacterName` on the relic!
 */
export function transferCharacterTrophiesToShop(
  trophies: PartyTrophy[],
  fallenChar: { id: string; name: string }
): { nextTrophies: PartyTrophy[]; movedCount: number } {
  let movedCount = 0;
  const nextTrophies = (trophies || []).map((t) => {
    if (t.status === 'claimed' && t.ownerCharacterId === fallenChar.id) {
      movedCount += 1;
      return {
        ...t,
        status: 'for_sale_in_shop' as const,
        ownerCharacterId: null,
        displayedOnSheet: false,
        buffActive: false,
        fallenOwnerName: fallenChar.name,
      };
    }
    return t;
  });
  return { nextTrophies, movedCount };
}

// ============================================================================
// 5. SENTIENT WEAPON & DARKIN WHISPERS
// ============================================================================

export const SENTIENT_WHISPER_PRESETS: Array<{
  id: string;
  weaponName: string;
  entityArchetype: SentientWeaponWhisper['entityArchetype'];
  quote: string;
  demand: string;
  willpowerDc: number;
  corruptionOnFail: number;
}> = [
  {
    id: 'whisper-darkin-blood',
    weaponName: 'Darkin Blade Shard',
    entityArchetype: 'darkin',
    quote: '“Why do you hesitate, mortal vessel? Their pulse drums like war-horns. Draw me and paint these cobblestones crimson.”',
    demand: 'Strike the nearest threat (or draw blood before sunset) or yield control.',
    willpowerDc: 15,
    corruptionOnFail: 20,
  },
  {
    id: 'whisper-ruined-king',
    weaponName: 'Blade of the Ruined King',
    entityArchetype: 'cursed',
    quote: '“All things fade into the Black Mist. Let go of mercy—claim their soul and you will never lose anyone again.”',
    demand: 'Refuse healing from an ally for 1 encounter, or resist the Mist’s sorrow.',
    willpowerDc: 14,
    corruptionOnFail: 15,
  },
  {
    id: 'whisper-hexcore',
    weaponName: 'Evolving Hexcore Relic',
    entityArchetype: 'hextech_relic',
    quote: '“Flesh is inefficient. Feed me one more crystal charge and I will show you perfection beyond mortal limits.”',
    demand: 'Channel an unauthorized arcane surge (+15 Corruption) or shut down the core.',
    willpowerDc: 14,
    corruptionOnFail: 15,
  },
  {
    id: 'whisper-void-maw',
    weaponName: 'Icathian Void-Touched Relic',
    entityArchetype: 'void_artifact',
    quote: '“We remember the silence before the stars. Open the seal. Let the hunger taste this room.”',
    demand: 'Pass a Willpower check or suffer Void static and compulsive fascination with the rift.',
    willpowerDc: 16,
    corruptionOnFail: 25,
  },
];

export function detectSentientGearOnCharacter(char: Character): string[] {
  const hits: string[] = [];
  const regex = /(darkin|cursed|ruined|hexcore|hextech|void|shimmer|aatrox|rhaast|mordekaiser|shadow|blood|relic|tear of|eclipse|duskblade)/i;
  (char.equippedWeapons || []).forEach((w) => {
    if (regex.test(`${w.name} ${w.properties || ''} ${w.masterworkPassive || ''}`)) {
      hits.push(w.name);
    }
  });
  (char.inventory || []).forEach((it) => {
    if (regex.test(it) && !hits.includes(it)) {
      hits.push(it);
    }
  });
  return hits;
}

// ============================================================================
// 6. BILGEWATER BLACK MARKET AUCTION PRESETS & NPC RIVALS
// ============================================================================

export interface BlackMarketLotPreset {
  id: string;
  itemName: string;
  itemDescription: string;
  itemCategory: string;
  rarity: 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  icon: string;
  currency: 'goldGears' | 'silverSerpents';
  startingBid: number;
  minIncrement: number;
  npcMaxCeiling: number;
}

export const BLACK_MARKET_LOT_PRESETS: BlackMarketLotPreset[] = [
  {
    id: 'lot-gp-flintlock',
    itemName: 'Gangplank’s Powder-Keg Flintlock',
    itemDescription: 'Smuggled off the Dead Pool. Crits detonate for +2d6 bonus fire splash damage and grant +20 GG on kills.',
    itemCategory: 'Contraband Weapon',
    rarity: 'Legendary',
    icon: '🔫',
    currency: 'goldGears',
    startingBid: 250,
    minIncrement: 25,
    npcMaxCeiling: 650,
  },
  {
    id: 'lot-tahm-ledger',
    itemName: 'Tahm Kench’s Soul-Bound Ledger',
    itemDescription: 'Once per day, sign a bargain to turn any failed d20 roll into a Natural 20—at a price decided later by the DM.',
    itemCategory: 'Forbidden Relic',
    rarity: 'Mythic',
    icon: '📜',
    currency: 'goldGears',
    startingBid: 400,
    minIncrement: 50,
    npcMaxCeiling: 1100,
  },
  {
    id: 'lot-shimmer-crate',
    itemName: 'Chem-Baron’s Grade-A Shimmer Case (3 Vials)',
    itemDescription: 'Pure Zaunite combat Shimmer. Grants +2d8 damage and doubled movement speed for 3 turns (+25 Corruption).',
    itemCategory: 'Contraband Consumable',
    rarity: 'Epic',
    icon: '🧪',
    currency: 'silverSerpents',
    startingBid: 120,
    minIncrement: 15,
    npcMaxCeiling: 360,
  },
  {
    id: 'lot-hexcore-proto',
    itemName: 'Stolen Piltover Hexcore Prototype',
    itemDescription: 'Unregistered academy sphere humming with raw arcane power. +2 Spell DC, +2 AP, and 1 free Tier-2 cast per day.',
    itemCategory: 'Smuggled Hextech',
    rarity: 'Legendary',
    icon: '💠',
    currency: 'goldGears',
    startingBid: 350,
    minIncrement: 30,
    npcMaxCeiling: 880,
  },
  {
    id: 'lot-kraken-idol',
    itemName: 'Nagakabouros Golden Kraken Idol',
    itemDescription: 'Blessed relic of the Serpent Isles. Grants advantage on Death Saves and water-breathing to the bearer.',
    itemCategory: 'Rare Curio',
    rarity: 'Rare',
    icon: '🐙',
    currency: 'silverSerpents',
    startingBid: 90,
    minIncrement: 10,
    npcMaxCeiling: 240,
  },
];

export const NPC_RIVAL_BIDDERS = [
  { name: 'Captain Fortune’s Quartermaster', taunt: '“Sarah wants that piece off the docks. Outbid me if you dare.”' },
  { name: 'Sump Baron’s Envoy', taunt: '“Zaun pays in coin and blood. Raise the paddle!”' },
  { name: 'Black Rose Broker', taunt: '“A trifling sum for a relic of this pedigree.”' },
  { name: 'Twisted Fate’s Proxy', taunt: '“Lady Luck says this lot belongs in my coat pocket.”' },
  { name: 'Piltover Collector', taunt: '“Name your price—House Ferros will double it.”' },
];

// ============================================================================
// 7. CHARACTER "ETERNALS" LIFETIME TRACKERS & MILESTONE CALLOUTS
// ============================================================================

export interface EternalDefinition {
  key: keyof Omit<CharacterEternals, 'milestonesReached'>;
  label: string;
  shortLabel: string;
  description: string;
  unit: string;
  series: 'Series I' | 'Starter Series';
  accentColor: string;
  thresholds: number[];
}

export const ETERNAL_DEFINITIONS: EternalDefinition[] = [
  {
    key: 'damageAbsorbed',
    label: 'Total Damage Absorbed',
    shortLabel: 'Damage Absorbed',
    description: 'Lifetime punishment tanked across shields and HP without backing down.',
    unit: 'DMG',
    series: 'Series I',
    accentColor: '#38bdf8',
    thresholds: [25, 75, 150, 300, 500, 1000, 2500, 5000],
  },
  {
    key: 'nat1sSurvived',
    label: 'Natural 1s Survived',
    shortLabel: 'Nat 1s Survived',
    description: 'Catastrophic Natural 1 fumbles endured while living to tell the tale.',
    unit: 'Fumbles',
    series: 'Series I',
    accentColor: '#fb7185',
    thresholds: [1, 3, 5, 10, 20, 35, 50],
  },
  {
    key: 'biggestOverkill',
    label: 'Biggest Overkill Hit',
    shortLabel: 'Biggest Overkill',
    description: 'Single highest excess damage dealt beyond a defeated enemy’s remaining HP.',
    unit: 'Overkill',
    series: 'Series I',
    accentColor: '#f59e0b',
    thresholds: [5, 15, 30, 50, 75, 100, 150],
  },
  {
    key: 'tavernGoldSpent',
    label: 'GG Spent in Taverns',
    shortLabel: 'Tavern GG Spent',
    description: 'Gold Gears spent on Slaughter Docks ales, card tables, and Poro races.',
    unit: 'GG',
    series: 'Series I',
    accentColor: '#facc15',
    thresholds: [10, 50, 150, 350, 750, 1500, 5000],
  },
  {
    key: 'totalDamageDealt',
    label: 'Lifetime Damage Inflicted',
    shortLabel: 'Damage Dealt',
    description: 'Cumulative physical, arcane, and true damage unleashed upon Runeterra’s foes.',
    unit: 'DMG',
    series: 'Starter Series',
    accentColor: '#f97316',
    thresholds: [50, 150, 350, 750, 1500, 3500, 7500],
  },
  {
    key: 'spellsChanneled',
    label: 'Arcane Abilities Channeled',
    shortLabel: 'Spells Channeled',
    description: 'Total Q/W/E/R abilities and spells cast in the heat of battle.',
    unit: 'Casts',
    series: 'Starter Series',
    accentColor: '#c084fc',
    thresholds: [3, 10, 25, 50, 100, 200],
  },
  {
    key: 'criticalStrikes',
    label: 'Critical Strikes Landed',
    shortLabel: 'Crits Landed',
    description: 'Devastating Natural 20 and empowered critical blows struck in combat.',
    unit: 'Crits',
    series: 'Starter Series',
    accentColor: '#0ac8b9',
    thresholds: [1, 5, 10, 25, 50, 100],
  },
  {
    key: 'closeCalls',
    label: 'Death’s Door Escapes',
    shortLabel: 'Close Calls',
    description: 'Death Saves passed or hits survived while standing under 20% HP.',
    unit: 'Escapes',
    series: 'Series I',
    accentColor: '#34d399',
    thresholds: [1, 3, 5, 10, 20, 40],
  },
];

export function getDefaultEternals(): CharacterEternals {
  return {
    damageAbsorbed: 0,
    nat1sSurvived: 0,
    biggestOverkill: 0,
    tavernGoldSpent: 0,
    spellsChanneled: 0,
    totalDamageDealt: 0,
    criticalStrikes: 0,
    closeCalls: 0,
    milestonesReached: {},
  };
}

export function getEternalProgress(def: EternalDefinition, value: number) {
  let passedCount = 0;
  let nextThreshold = def.thresholds[def.thresholds.length - 1];
  let prevThreshold = 0;
  for (const t of def.thresholds) {
    if (value >= t) {
      passedCount += 1;
      prevThreshold = t;
    } else {
      nextThreshold = t;
      break;
    }
  }
  const maxed = value >= def.thresholds[def.thresholds.length - 1];
  const pct = maxed
    ? 100
    : Math.max(0, Math.min(100, Math.round(((value - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100)));
  return { passedCount, prevThreshold, nextThreshold, pct, maxed };
}

/**
 * Applies additive deltas (or max-record update for biggestOverkill) to a character's Eternals
 * and returns both the updated Character and any newly crossed Milestone Callouts!
 */
export function applyEternalDeltas(
  char: Character,
  deltas: Partial<{
    damageAbsorbed: number;
    nat1sSurvived: number;
    biggestOverkill: number; // treated as candidate new record (Math.max)
    tavernGoldSpent: number;
    spellsChanneled: number;
    totalDamageDealt: number;
    criticalStrikes: number;
    closeCalls: number;
  }>
): { updatedChar: Character; callouts: EternalMilestoneCallout[] } {
  const prev: CharacterEternals = {
    ...getDefaultEternals(),
    ...(char.eternals || {}),
    milestonesReached: { ...(char.eternals?.milestonesReached || {}) },
  };

  const next: CharacterEternals = {
    ...prev,
    damageAbsorbed: prev.damageAbsorbed + Math.max(0, Math.round(deltas.damageAbsorbed || 0)),
    nat1sSurvived: prev.nat1sSurvived + Math.max(0, Math.round(deltas.nat1sSurvived || 0)),
    biggestOverkill: Math.max(prev.biggestOverkill, Math.max(0, Math.round(deltas.biggestOverkill || 0))),
    tavernGoldSpent: prev.tavernGoldSpent + Math.max(0, Math.round(deltas.tavernGoldSpent || 0)),
    spellsChanneled: prev.spellsChanneled + Math.max(0, Math.round(deltas.spellsChanneled || 0)),
    totalDamageDealt: prev.totalDamageDealt + Math.max(0, Math.round(deltas.totalDamageDealt || 0)),
    criticalStrikes: prev.criticalStrikes + Math.max(0, Math.round(deltas.criticalStrikes || 0)),
    closeCalls: prev.closeCalls + Math.max(0, Math.round(deltas.closeCalls || 0)),
    milestonesReached: { ...(prev.milestonesReached || {}) },
  };

  const callouts: EternalMilestoneCallout[] = [];
  const now = Date.now();

  for (const def of ETERNAL_DEFINITIONS) {
    const newVal = next[def.key];
    const oldReached = Number(next.milestonesReached?.[def.key] || 0);
    // Find highest threshold reached now
    let highestCrossed = oldReached;
    for (const t of def.thresholds) {
      if (newVal >= t && t > highestCrossed) {
        highestCrossed = t;
      }
    }
    if (highestCrossed > oldReached) {
      next.milestonesReached![def.key] = highestCrossed;
      callouts.push({
        id: `et-${char.id}-${def.key}-${highestCrossed}-${now}`,
        characterId: char.id,
        characterName: char.name,
        eternalKey: def.key,
        eternalLabel: def.label,
        milestoneValue: highestCrossed,
        currentValue: newVal,
        unit: def.unit,
        accentColor: def.accentColor,
        createdAt: now,
      });
    }
  }

  return {
    updatedChar: {
      ...char,
      eternals: next,
    },
    callouts,
  };
}
