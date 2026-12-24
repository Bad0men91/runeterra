import { Character, EquippedWeapon, ItemEvolutionProgress } from '../types';

export interface ItemEvolutionTemplate {
  id: string;
  baseKeywords: string[];
  displayBaseName: string;
  masterworkName: string;
  conditionLabel: string;
  triggerKind: 'crit' | 'attack' | 'spell' | 'round' | 'kill';
  targetStacks: number;
  bonusAttack: number;
  bonusDamageDice: string;
  masterworkPassive: string;
  flavor: string;
}

export const ITEM_EVOLUTION_TEMPLATES: ItemEvolutionTemplate[] = [
  {
    id: 'tear_of_the_goddess',
    baseKeywords: ['tear of the goddess', 'tear', 'archangel', 'manamune'],
    displayBaseName: 'Tear of the Goddess',
    masterworkName: "Seraph's Embrace (Ornn Masterwork)",
    conditionLabel: 'Channel Spells / Abilities',
    triggerKind: 'spell',
    targetStacks: 8,
    bonusAttack: 2,
    bonusDamageDice: '+1d6 Arcane',
    masterworkPassive: 'Lifeline Barrier: Grants +12 Opening Shield & +10 Max Mana at combat start.',
    flavor: 'Brimming with purified celestial mana, tempered at Hearth-Home.',
  },
  {
    id: 'infinity_edge',
    baseKeywords: ['infinity edge', 'ie'],
    displayBaseName: 'Infinity Edge',
    masterworkName: 'Edge of Finality (Ornn Masterwork)',
    conditionLabel: 'Land Critical Strikes',
    triggerKind: 'crit',
    targetStacks: 10,
    bonusAttack: 3,
    bonusDamageDice: '+1d8 Radiant',
    masterworkPassive: 'Perfection: Critical strikes occur on 19–20 and deal +6 bonus True Damage.',
    flavor: 'Ornn folded star-iron directly into the golden edge.',
  },
  {
    id: 'trinity_force',
    baseKeywords: ['trinity force', 'triforce', 'sheen'],
    displayBaseName: 'Trinity Force',
    masterworkName: 'Infinity Force (Ornn Masterwork)',
    conditionLabel: 'Land Weapon Attacks',
    triggerKind: 'attack',
    targetStacks: 10,
    bonusAttack: 2,
    bonusDamageDice: '+1d6 Force',
    masterworkPassive: 'Threefold Spellblade: After casting an ability, your next attack deals +1d8 Force.',
    flavor: 'Three Runeterran virtues reforged into unstoppable momentum.',
  },
  {
    id: 'ludens_tempest',
    baseKeywords: ['luden', 'tempest', 'echo', 'staff', 'wand', 'scepter'],
    displayBaseName: "Luden's Tempest",
    masterworkName: 'Eye of Luden (Ornn Masterwork)',
    conditionLabel: 'Cast Spells / Abilities',
    triggerKind: 'spell',
    targetStacks: 8,
    bonusAttack: 2,
    bonusDamageDice: '+1d6 Lightning',
    masterworkPassive: 'Echoing Discharge: Spells splash +4 Lightning damage to an adjacent foe.',
    flavor: 'Crackling Hextech lenses amplify every arcane pulse.',
  },
  {
    id: 'kraken_slayer',
    baseKeywords: ['kraken', 'bow', 'rifle', 'pistol', 'cannon', 'crossbow', 'gun'],
    displayBaseName: 'Kraken Slayer',
    masterworkName: 'Wyrmfallen Sacrifice (Ornn Masterwork)',
    conditionLabel: 'Land Strikes / Crits',
    triggerKind: 'attack',
    targetStacks: 10,
    bonusAttack: 2,
    bonusDamageDice: '+1d6 True',
    masterworkPassive: 'Bring It Down: Every 3rd strike deals +6 True Damage ignoring armor.',
    flavor: 'Forged to pierce sea-leviathan hides and Void carapace alike.',
  },
  {
    id: 'black_cleaver',
    baseKeywords: ['cleaver', 'axe', 'greataxe', 'halberd', 'greatsword'],
    displayBaseName: 'Black Cleaver',
    masterworkName: 'Obsidian Cleaver (Ornn Masterwork)',
    conditionLabel: 'Land Heavy Strikes',
    triggerKind: 'attack',
    targetStacks: 10,
    bonusAttack: 2,
    bonusDamageDice: '+1d6 Slashing',
    masterworkPassive: 'Carve Armor: Hits shred 1 enemy AC for the rest of combat (stacks up to -3).',
    flavor: 'Heavier, darker, and hungry for Noxian war-plate.',
  },
  {
    id: 'hextech_rocketbelt',
    baseKeywords: ['rocketbelt', 'hextech', 'protobelt', 'gauntlet'],
    displayBaseName: 'Hextech Rocketbelt',
    masterworkName: 'Upgraded Aeropack (Ornn Masterwork)',
    conditionLabel: 'Use Abilities / Strikes',
    triggerKind: 'spell',
    targetStacks: 8,
    bonusAttack: 2,
    bonusDamageDice: '+1d6 Fire',
    masterworkPassive: 'Supersonic Surge: +5 ft Speed and +4 Fire damage on ability impacts.',
    flavor: 'Twin Piltover thrusters reinforced with Freljordian forge-steel.',
  },
  {
    id: 'sunfire_aegis',
    baseKeywords: ['sunfire', 'aegis', 'shield', 'warmog', 'thornmail'],
    displayBaseName: 'Sunfire Aegis',
    masterworkName: 'Forgefire Crest (Ornn Masterwork)',
    conditionLabel: 'Endure Combat Rounds',
    triggerKind: 'round',
    targetStacks: 8,
    bonusAttack: 1,
    bonusDamageDice: '+1d6 Fire',
    masterworkPassive: 'Immolate Aura: Grants +2 AC and scorches melee attackers for 4 Fire damage.',
    flavor: 'Still glowing with coals from Ornn’s subterranean furnace.',
  },
  {
    id: 'rabadons_deathcap',
    baseKeywords: ['rabadon', 'deathcap', 'grimoire', 'tome', 'orb'],
    displayBaseName: "Rabadon's Deathcap",
    masterworkName: "Rabadon's Deathcrown (Ornn Masterwork)",
    conditionLabel: 'Channel Arcane Spells',
    triggerKind: 'spell',
    targetStacks: 10,
    bonusAttack: 2,
    bonusDamageDice: '+1d8 Arcane',
    masterworkPassive: 'Magical Opus: +18 Ability Power and +1 Spell Save DC.',
    flavor: 'Crowned with molten runic gold that sings with raw magic.',
  },
  {
    id: 'zhonyas_hourglass',
    baseKeywords: ['zhonya', 'hourglass', 'clockwork', 'relic'],
    displayBaseName: "Zhonya's Hourglass",
    masterworkName: "Zhonya's Paradox (Ornn Masterwork)",
    conditionLabel: 'Endure Combat Rounds',
    triggerKind: 'round',
    targetStacks: 6,
    bonusAttack: 1,
    bonusDamageDice: '+1d4 Radiant',
    masterworkPassive: 'Golden Stasis: +10 Opening Shield and +10 Magic Resist.',
    flavor: 'Sands of golden time sealed inside indestructible True-Glass.',
  },
  {
    id: 'dorans_blade',
    baseKeywords: ["doran's blade", 'doran', 'sword', 'blade', 'dagger', 'katana', 'rapier', 'spear', 'hammer', 'mace'],
    displayBaseName: "Doran's Blade",
    masterworkName: 'Ornn-Tempered Dawnblade (Ornn Masterwork)',
    conditionLabel: 'Land Weapon Attacks',
    triggerKind: 'attack',
    targetStacks: 8,
    bonusAttack: 2,
    bonusDamageDice: '+1d4 Fire',
    masterworkPassive: 'Hearth-Tempered Edge: Heal 2 HP whenever you land a weapon hit.',
    flavor: 'Even a humble starter blade becomes mythic under Ornn’s hammer.',
  },
];

export function matchEvolutionTemplate(itemName: string): ItemEvolutionTemplate {
  const lower = (itemName || '').toLowerCase();
  for (const tpl of ITEM_EVOLUTION_TEMPLATES) {
    if (tpl.baseKeywords.some((kw) => lower.includes(kw))) {
      return tpl;
    }
  }
  return {
    id: 'ornn_custom_masterwork',
    baseKeywords: [],
    displayBaseName: itemName || 'Signature Weapon',
    masterworkName: `Ornn Masterwork ${itemName || 'Relic'}`,
    conditionLabel: 'Land Attacks / Crits',
    triggerKind: 'attack',
    targetStacks: 10,
    bonusAttack: 2,
    bonusDamageDice: '+1d4 Fire',
    masterworkPassive: 'Living Forge Blessing: +2 Attack Rolls & +1d4 molten fire damage on hit.',
    flavor: 'Reforged in sacred Freljordian flame by the Master of the Hearth.',
  };
}

export function getEvolutionKey(itemName: string): string {
  return (itemName || 'weapon')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Advances evolution progress on a character's eligible equipped weapons / tracked relics
 * and automatically upgrades them into an Ornn Masterwork once targetStacks is reached!
 */
export function advanceCharacterItemEvolutions(
  char: Character,
  eventKind: 'crit' | 'attack' | 'spell' | 'round' | 'kill',
  amount = 1
): {
  updatedChar: Character;
  newlyMasterworked: Array<{ baseName: string; masterworkName: string; passive: string }>;
} {
  const nextEvolutions: Record<string, ItemEvolutionProgress> = { ...(char.itemEvolutions || {}) };
  const nextWeapons: EquippedWeapon[] = [...(char.equippedWeapons || [])];
  const newlyMasterworked: Array<{ baseName: string; masterworkName: string; passive: string }> = [];

  // Ensure primary equipped weapon is tracked automatically
  if (nextWeapons.length > 0) {
    const primary = nextWeapons[0];
    const key = getEvolutionKey(primary.name);
    if (!nextEvolutions[key]) {
      const tpl = matchEvolutionTemplate(primary.name);
      nextEvolutions[key] = {
        itemName: primary.name,
        templateId: tpl.id,
        currentStacks: primary.isMasterwork ? tpl.targetStacks : 0,
        targetStacks: tpl.targetStacks,
        isMasterwork: Boolean(primary.isMasterwork),
        masterworkName: primary.isMasterwork ? primary.name : tpl.masterworkName,
      };
    }
  }

  // Also auto-track iconic relics carried in inventory (e.g. Tear of the Goddess, Zhonya's, Sunfire)
  const iconicRelicNames = ['tear of the goddess', 'zhonya', 'sunfire', 'rabadon', 'infinity edge', 'trinity force'];
  (char.inventory || []).forEach((invName) => {
    const lower = invName.toLowerCase();
    if (iconicRelicNames.some((kw) => lower.includes(kw))) {
      const key = getEvolutionKey(invName);
      if (!nextEvolutions[key]) {
        const tpl = matchEvolutionTemplate(invName);
        nextEvolutions[key] = {
          itemName: invName,
          templateId: tpl.id,
          currentStacks: 0,
          targetStacks: tpl.targetStacks,
          isMasterwork: false,
          masterworkName: tpl.masterworkName,
        };
      }
    }
  });

  Object.entries(nextEvolutions).forEach(([key, prog]) => {
    if (prog.isMasterwork) return;
    const tpl =
      ITEM_EVOLUTION_TEMPLATES.find((t) => t.id === prog.templateId) ||
      matchEvolutionTemplate(prog.itemName);

    const matchesTrigger =
      tpl.triggerKind === eventKind ||
      (eventKind === 'crit' && (tpl.triggerKind === 'attack' || tpl.triggerKind === 'crit')) ||
      (eventKind === 'kill' && tpl.triggerKind === 'attack');

    if (!matchesTrigger) return;

    const gain = eventKind === 'crit' ? Math.max(amount, 2) : amount;
    const nextStacks = Math.min(prog.targetStacks, (prog.currentStacks || 0) + gain);
    const completed = nextStacks >= prog.targetStacks;

    nextEvolutions[key] = {
      ...prog,
      currentStacks: nextStacks,
      isMasterwork: completed,
      masterworkName: completed ? tpl.masterworkName : prog.masterworkName,
      evolvedAt: completed ? new Date().toISOString() : prog.evolvedAt,
    };

    if (completed) {
      newlyMasterworked.push({
        baseName: prog.itemName,
        masterworkName: tpl.masterworkName,
        passive: tpl.masterworkPassive,
      });

      // Upgrade matching equipped weapon in-place with boosted stats & new passive!
      const wIdx = nextWeapons.findIndex(
        (w) => getEvolutionKey(w.name) === key || w.name.toLowerCase() === prog.itemName.toLowerCase()
      );
      if (wIdx >= 0) {
        const w = nextWeapons[wIdx];
        nextWeapons[wIdx] = {
          ...w,
          name: tpl.masterworkName,
          isMasterwork: true,
          masterworkBonusAttack: tpl.bonusAttack,
          masterworkBonusDamage: tpl.bonusDamageDice,
          masterworkPassive: tpl.masterworkPassive,
          evolutionTemplateId: tpl.id,
          properties: [w.properties, `Ornn Masterwork: ${tpl.masterworkPassive}`]
            .filter(Boolean)
            .join(' · '),
        };
      }
    }
  });

  const prevForged = char.mastery?.masterworksForged || 0;
  const updatedChar: Character = {
    ...char,
    equippedWeapons: nextWeapons,
    itemEvolutions: nextEvolutions,
    mastery:
      newlyMasterworked.length > 0
        ? {
            totalCrits: char.mastery?.totalCrits || 0,
            bossesSlain: char.mastery?.bossesSlain || 0,
            enemiesSlain: char.mastery?.enemiesSlain || 0,
            regionsVisited: char.mastery?.regionsVisited || [],
            questsFinished: char.mastery?.questsFinished || 0,
            battlesWon: char.mastery?.battlesWon || 0,
            shutdownsClaimed: char.mastery?.shutdownsClaimed || 0,
            restsTaken: char.mastery?.restsTaken || 0,
            masterworksForged: prevForged + newlyMasterworked.length,
            masteryPoints: (char.mastery?.masteryPoints || 0) + newlyMasterworked.length * 160,
          }
        : char.mastery,
  };

  return { updatedChar, newlyMasterworked };
}
