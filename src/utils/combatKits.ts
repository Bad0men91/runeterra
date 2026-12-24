import { CombatStatusKind, LeagueAbilitySlot } from '../types';

export interface DiceRollOutcome {
  total: number;
  rolls: number[];
  modifier: number;
  formula: string;
}

export function rollDiceExpression(expr: string, extraBonus = 0, isCrit = false): DiceRollOutcome {
  const clean = (expr || '1d8').trim().toLowerCase();
  const match = clean.match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/);
  if (!match) {
    const base = 1 + Math.floor(Math.random() * 8);
    const total = Math.max(1, (isCrit ? base * 2 : base) + extraBonus);
    return {
      total,
      rolls: [base],
      modifier: extraBonus,
      formula: `${expr}${extraBonus ? (extraBonus > 0 ? `+${extraBonus}` : extraBonus) : ''}`,
    };
  }

  const rawCount = Math.min(20, Math.max(1, Number(match[1])));
  const count = isCrit ? rawCount * 2 : rawCount;
  const sides = Math.max(2, Number(match[2]));
  const sign = match[3] === '-' ? -1 : 1;
  const flatMod = match[4] ? sign * Number(match[4]) : 0;
  const totalMod = flatMod + extraBonus;

  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(1 + Math.floor(Math.random() * sides));
  }
  const sum = rolls.reduce((a, b) => a + b, 0);
  const total = Math.max(1, sum + totalMod);

  return {
    total,
    rolls,
    modifier: totalMod,
    formula: `${count}d${sides}${totalMod !== 0 ? (totalMod > 0 ? `+${totalMod}` : totalMod) : ''}`,
  };
}

export const STATUS_META: Record<
  CombatStatusKind,
  { icon: string; badgeClass: string; desc: string }
> = {
  Stunned: {
    icon: '💫',
    badgeClass: 'bg-amber-950/85 text-amber-200 border-amber-400/70',
    desc: 'Incapacitated — loses next turn',
  },
  Rooted: {
    icon: '🌿',
    badgeClass: 'bg-emerald-950/85 text-emerald-200 border-emerald-400/70',
    desc: 'Immobilized — attacks against gain +2 to hit',
  },
  Shielded: {
    icon: '🛡️',
    badgeClass: 'bg-slate-800/90 text-white border-white/70',
    desc: 'Protected by an active white barrier',
  },
  Ignited: {
    icon: '🔥',
    badgeClass: 'bg-orange-950/85 text-orange-200 border-orange-400/70',
    desc: 'Burning — takes True Damage at start of turn',
  },
  Slowed: {
    icon: '❄️',
    badgeClass: 'bg-cyan-950/85 text-cyan-200 border-cyan-400/70',
    desc: 'Chilled — speed halved & -2 to DEX/dodge',
  },
};

/**
 * Generates a lore-accurate League of Legends Q/W/E/R tabletop ability kit
 * tailored to the character's Runeterra class archetype.
 */
export function buildLeagueAbilityKit(className?: string, level = 1): LeagueAbilitySlot[] {
  const cl = (className || '').toLowerCase();
  const tierScale = Math.max(1, Math.min(4, Math.ceil(level / 4)));

  if (cl.includes('hextech') || cl.includes('artificer') || cl.includes('piltover')) {
    return [
      {
        key: 'Q',
        name: 'Shock Blast',
        icon: '⚡',
        cooldownMax: 2,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'magic',
        diceExpr: `${tierScale}d8+3`,
        targetMode: 'enemy',
        saveType: 'DEX',
        statusApplied: 'Slowed',
        statusDuration: 1,
        description: 'Fire a calibrated Hextech orb that crackles across armor and slows the target.',
      },
      {
        key: 'W',
        name: 'Hextech Deflector',
        icon: '🛡️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 5,
        damageType: 'shield',
        diceExpr: `${tierScale + 1}d6+4`,
        targetMode: 'ally',
        statusApplied: 'Shielded',
        statusDuration: 2,
        description: 'Project a shimmering Piltover barrier onto yourself or an ally.',
      },
      {
        key: 'E',
        name: 'Hex-Snare Snap Trap',
        icon: '⚙️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 5,
        damageType: 'physical',
        diceExpr: `${tierScale}d8+2`,
        targetMode: 'enemy',
        saveType: 'DEX',
        statusApplied: 'Rooted',
        statusDuration: 1,
        description: 'Snap a motorized Hextech snare shut, piercing and rooting the foe.',
      },
      {
        key: 'R',
        name: 'ULT: Arcane Overload Beam',
        icon: '💎',
        cooldownMax: 5,
        cooldownRemaining: 0,
        manaCost: 10,
        damageType: 'magic',
        diceExpr: `${tierScale + 2}d8+5`,
        targetMode: 'enemy',
        saveType: 'CON',
        statusApplied: 'Stunned',
        statusDuration: 1,
        description: 'Discharge a focused Hexcore beam dealing high Magic Damage and attempting to stun.',
      },
    ];
  }

  if (cl.includes('demacian') || cl.includes('vanguard') || cl.includes('paladin') || cl.includes('knight')) {
    return [
      {
        key: 'Q',
        name: 'Decisive Strike',
        icon: '⚔️',
        cooldownMax: 2,
        cooldownRemaining: 0,
        manaCost: 3,
        damageType: 'physical',
        diceExpr: `${tierScale + 1}d10`,
        targetMode: 'enemy',
        statusApplied: 'Slowed',
        statusDuration: 1,
        description: 'Overhead Petricite-steel cleave that breaks enemy guard and slows them.',
      },
      {
        key: 'W',
        name: 'Courage Bulwark',
        icon: '🛡️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'shield',
        diceExpr: `${tierScale + 2}d8+6`,
        targetMode: 'self',
        statusApplied: 'Shielded',
        statusDuration: 2,
        description: 'Brace behind Demacian steel, gaining a hefty white shield.',
      },
      {
        key: 'E',
        name: 'Shield of Daybreak',
        icon: '☀️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 5,
        damageType: 'magic',
        diceExpr: `${tierScale + 1}d6`,
        targetMode: 'enemy',
        saveType: 'CON',
        statusApplied: 'Stunned',
        statusDuration: 1,
        description: 'Slam radiant Petricite forward, stunning an enemy in a flash of dawn.',
      },
      {
        key: 'R',
        name: 'ULT: Demacian Justice',
        icon: '👑',
        cooldownMax: 5,
        cooldownRemaining: 0,
        manaCost: 10,
        damageType: 'true',
        diceExpr: `${tierScale + 2}d12`,
        targetMode: 'enemy',
        description: 'Summon a giant spectral sword from the sky dealing colossal True Damage (bonus vs wounded foes).',
      },
    ];
  }

  if (cl.includes('noxian') || cl.includes('warmason') || cl.includes('fighter') || cl.includes('barbarian') || cl.includes('chem')) {
    return [
      {
        key: 'Q',
        name: 'Decimate Cleave',
        icon: '🪓',
        cooldownMax: 2,
        cooldownRemaining: 0,
        manaCost: 3,
        damageType: 'physical',
        diceExpr: `${tierScale + 1}d10`,
        targetMode: 'enemy',
        statusApplied: 'Ignited',
        statusDuration: 2,
        description: 'Sweeping crimson axe swing that inflicts bleeding/burn True Damage over time.',
      },
      {
        key: 'W',
        name: 'Crippling Strike',
        icon: '🩸',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'physical',
        diceExpr: `${tierScale + 1}d8`,
        targetMode: 'enemy',
        statusApplied: 'Slowed',
        statusDuration: 2,
        description: 'Hamstring strike that severely slows the target for 2 turns.',
      },
      {
        key: 'E',
        name: 'Iron Will Surge',
        icon: '🛡️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'shield',
        diceExpr: `${tierScale + 1}d10+4`,
        targetMode: 'self',
        statusApplied: 'Shielded',
        statusDuration: 2,
        description: 'Channel Trifarian grit or Chem-boost to raise a thick white battle shield.',
      },
      {
        key: 'R',
        name: 'ULT: Noxian Guillotine',
        icon: '💀',
        cooldownMax: 5,
        cooldownRemaining: 0,
        manaCost: 9,
        damageType: 'true',
        diceExpr: `${tierScale + 2}d12`,
        targetMode: 'enemy',
        statusApplied: 'Ignited',
        statusDuration: 2,
        description: 'Leap and slam down with unstoppable True Damage execution force.',
      },
    ];
  }

  if (cl.includes('enchanter') || cl.includes('support') || cl.includes('cleric') || cl.includes('bard') || cl.includes('shaman')) {
    return [
      {
        key: 'Q',
        name: 'Inner Flame',
        icon: '✨',
        cooldownMax: 2,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'magic',
        diceExpr: `${tierScale + 1}d8`,
        targetMode: 'enemy',
        saveType: 'DEX',
        statusApplied: 'Slowed',
        statusDuration: 1,
        description: 'Hurl a bolt of Ionian spirit energy that explodes and slows the enemy.',
      },
      {
        key: 'W',
        name: 'Astral Blessing',
        icon: '💚',
        cooldownMax: 2,
        cooldownRemaining: 0,
        manaCost: 5,
        damageType: 'heal',
        diceExpr: `${tierScale + 1}d8+4`,
        targetMode: 'ally',
        description: 'Mend an ally’s wounds with vibrant green celestial/spirit healing.',
      },
      {
        key: 'E',
        name: 'Inspire Aegis',
        icon: '🛡️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 5,
        damageType: 'shield',
        diceExpr: `${tierScale + 2}d6+5`,
        targetMode: 'ally',
        statusApplied: 'Shielded',
        statusDuration: 2,
        description: 'Wrap an ally in a radiant white Mantra barrier that absorbs incoming damage.',
      },
      {
        key: 'R',
        name: 'ULT: Spirit Convergence',
        icon: '🌟',
        cooldownMax: 5,
        cooldownRemaining: 0,
        manaCost: 11,
        damageType: 'heal',
        diceExpr: `${tierScale + 2}d10+6`,
        targetMode: 'all-allies',
        statusApplied: 'Shielded',
        statusDuration: 2,
        description: 'Flood every standing ally with healing energy and protective radiance.',
      },
    ];
  }

  if (cl.includes('shadow') || cl.includes('assassin') || cl.includes('rogue') || cl.includes('corsair') || cl.includes('martial')) {
    return [
      {
        key: 'Q',
        name: 'Razor Shuriken',
        icon: '🗡️',
        cooldownMax: 1,
        cooldownRemaining: 0,
        manaCost: 3,
        damageType: 'physical',
        diceExpr: `${tierScale + 1}d8+2`,
        targetMode: 'enemy',
        description: 'Whip twin shadow-forged blades for crisp, high-crit physical damage.',
      },
      {
        key: 'W',
        name: 'Shadow Smoke Veil',
        icon: '🌫️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'shield',
        diceExpr: `${tierScale + 1}d8+3`,
        targetMode: 'self',
        statusApplied: 'Shielded',
        statusDuration: 2,
        description: 'Vanish into living mist, gaining an evasive white veil barrier.',
      },
      {
        key: 'E',
        name: 'Hamstring Snare',
        icon: '⛓️',
        cooldownMax: 3,
        cooldownRemaining: 0,
        manaCost: 4,
        damageType: 'physical',
        diceExpr: `${tierScale + 1}d6`,
        targetMode: 'enemy',
        saveType: 'DEX',
        statusApplied: 'Rooted',
        statusDuration: 1,
        description: 'Pin the enemy in place with shadow chains or a Bilgewater hook.',
      },
      {
        key: 'R',
        name: 'ULT: Death Mark',
        icon: '🌑',
        cooldownMax: 5,
        cooldownRemaining: 0,
        manaCost: 9,
        damageType: 'true',
        diceExpr: `${tierScale + 2}d12`,
        targetMode: 'enemy',
        statusApplied: 'Ignited',
        statusDuration: 2,
        description: 'Carve an X of shadow across the target, detonating for devastating True Damage and Ignition.',
      },
    ];
  }

  // Default: Arcane Mage / Rune Weaver / Universal Champion Kit
  return [
    {
      key: 'Q',
      name: 'Light Binding',
      icon: '🔮',
      cooldownMax: 2,
      cooldownRemaining: 0,
      manaCost: 4,
      damageType: 'magic',
      diceExpr: `${tierScale + 1}d8`,
      targetMode: 'enemy',
      saveType: 'DEX',
      statusApplied: 'Rooted',
      statusDuration: 1,
      description: 'Hurl a sphere of Runic light that deals Magic Damage and roots the target.',
    },
    {
      key: 'W',
      name: 'Prismatic Barrier',
      icon: '🛡️',
      cooldownMax: 3,
      cooldownRemaining: 0,
      manaCost: 5,
      damageType: 'shield',
      diceExpr: `${tierScale + 1}d8+5`,
      targetMode: 'ally',
      statusApplied: 'Shielded',
      statusDuration: 2,
      description: 'Sweep your focus to grant yourself or an ally a gleaming white arcane shield.',
    },
    {
      key: 'E',
      name: 'Ignite Runes',
      icon: '🔥',
      cooldownMax: 3,
      cooldownRemaining: 0,
      manaCost: 5,
      damageType: 'magic',
      diceExpr: `${tierScale + 1}d8`,
      targetMode: 'enemy',
      saveType: 'CON',
      statusApplied: 'Ignited',
      statusDuration: 2,
      description: 'Sear the foe with arcane fire that continues burning for True Damage.',
    },
    {
      key: 'R',
      name: 'ULT: Final Spark',
      icon: '⚡',
      cooldownMax: 5,
      cooldownRemaining: 0,
      manaCost: 11,
      damageType: 'magic',
      diceExpr: `${tierScale + 3}d10`,
      targetMode: 'enemy',
      saveType: 'DEX',
      statusApplied: 'Stunned',
      statusDuration: 1,
      description: 'Unleash a blinding beam of World Rune energy across the battlefield.',
    },
  ];
}
