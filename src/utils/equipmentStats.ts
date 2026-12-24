import { Character } from '../types';
import { weaponsData } from '../data/weaponsData';
import { itemsData, potionsData } from '../data/itemsData';

/**
 * Deterministic, Firestore-safe document key for any item/weapon/armor/potion/gear.
 */
export function normalizeItemImageKey(nameOrId: string): string {
  const cleaned = String(nameOrId || '')
    .toLowerCase()
    .replace(/[’'`"]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'unnamed_item';
}

export interface ItemStatProfile {
  name: string;
  category: string;
  attackBonus: number;
  acBonus: number;
  baseAc?: number;
  armorType?: 'Light' | 'Medium' | 'Heavy' | 'Shield';
  dexCap?: number | null;
  minStr?: number;
  stealthDisadvantage?: boolean;
  magicResist: number;
  bonusHp: number;
  bonusMana: number;
  abilityPower: number;
  speedBonus: number;
  speedPenalty: number;
  critMin?: number;
  damageDice?: string;
  damageType?: string;
  effectSummary: string;
  tags: string[];
}

export interface EquippedItemEffect {
  itemName: string;
  slot: string;
  category: string;
  effectSummary: string;
  tags: string[];
  statLine: string;
}

export interface ComputedGearStats {
  effectiveAc: number;
  armorBaseAc: number;
  dexBonus: number;
  shieldBonus: number;
  bonusAcFromItems: number;
  armorName: string;
  armorTypeDisplay: string;
  shieldName: string | null;
  magicResist: number;
  gearMagicResist: number;
  bonusHp: number;
  effectiveMaxHp: number;
  bonusMana: number;
  effectiveMaxMana: number;
  attackBonus: number;
  gearAttackBonus: number;
  abilityPower: number;
  gearAbilityPower: number;
  effectiveSpeed: number;
  speedBonus: number;
  totalSpeedPenalty: number;
  hasStealthDisadvantage: boolean;
  strRequirementMet: boolean;
  minStrNeeded: number;
  critRange: number;
  equippedCount: number;
  itemEffects: EquippedItemEffect[];
}

const getAbilityMod = (score: number) => Math.floor(((score || 10) - 10) / 2);

const ITEM_LOOKUP_MAP = new Map<string, any>();
for (const w of weaponsData) {
  ITEM_LOOKUP_MAP.set(normalizeItemImageKey(w.name), { ...w, _source: 'weapon' });
}
for (const it of itemsData) {
  ITEM_LOOKUP_MAP.set(normalizeItemImageKey(it.name), { ...it, _source: 'item' });
}
for (const pot of potionsData) {
  ITEM_LOOKUP_MAP.set(normalizeItemImageKey(pot.name), { ...pot, _source: 'potion' });
}

export function findCatalogItemByName(name: string): any | null {
  if (!name) return null;
  const key = normalizeItemImageKey(name);
  if (ITEM_LOOKUP_MAP.has(key)) return ITEM_LOOKUP_MAP.get(key);

  // Strip custom suffixes like "(Equipped)" or "+1" or "[Forged]"
  const stripped = name.replace(/\s*(\[.*?\]|\(.*?\)|\+\d+)\s*/g, ' ').trim();
  const strippedKey = normalizeItemImageKey(stripped);
  if (ITEM_LOOKUP_MAP.has(strippedKey)) return ITEM_LOOKUP_MAP.get(strippedKey);

  // Partial containment match for upgraded/custom-named items
  for (const [k, val] of ITEM_LOOKUP_MAP.entries()) {
    if (k.length >= 5 && (key.includes(k) || k.includes(key))) {
      return val;
    }
  }
  return null;
}

/**
 * Parses a weapon, armor, wondrous relic, boot, jewelry, clothing, or custom item
 * into tangible tabletop + League stat bonuses and effect summaries.
 */
export function getItemStatProfile(raw: any): ItemStatProfile {
  const name: string = raw?.name || raw?.title || String(raw || 'Item');
  const catalogMatch = raw?._source ? raw : findCatalogItemByName(name);
  const item = catalogMatch ? { ...catalogMatch, ...raw } : raw || {};

  const lowerName = name.toLowerCase();
  const textBlob = `${name} ${item.effect || ''} ${item.properties || ''} ${item.desc || ''} ${item.styleBonus || ''}`;
  const lowerBlob = textBlob.toLowerCase();

  let attackBonus = 0;
  let acBonus = 0;
  let magicResist = 0;
  let bonusHp = 0;
  let bonusMana = 0;
  let abilityPower = 0;
  let speedBonus = 0;
  let speedPenalty = Number(item.speedPenalty || 0);
  let critMin: number | undefined;
  const tags: string[] = [];

  // Rarity baseline scaling for iconic League items
  const rarity = String(item.rarity || '').toLowerCase();
  const isWeapon = item._source === 'weapon' || !!item.damageDice;
  const isArmor = item.category === 'Armor' || ['Light', 'Medium', 'Heavy'].includes(item.armorType);
  const isShield = item.category === 'Shield' || item.armorType === 'Shield';

  // --- Explicit numeric pattern parsing ---
  const hpMatch = lowerBlob.match(/\+(\d+)\s*(?:max\s*hp|hp\b|hit\s*points)/i);
  if (hpMatch) bonusHp += Number(hpMatch[1]);

  const manaMatch = lowerBlob.match(/\+(\d+)\s*(?:max\s*mana|mana\b)/i);
  if (manaMatch) bonusMana += Number(manaMatch[1]);

  const speedMatch = lowerBlob.match(/\+(\d+)\s*ft(?:\s*(?:movement\s*|travel\s*)?speed)?/i);
  if (speedMatch) speedBonus += Number(speedMatch[1]);

  const acMatch = lowerBlob.match(/\+(\d+)\s*(?:bonus\s*)?ac\b/i);
  if (acMatch && !isShield && !isArmor) {
    acBonus += Number(acMatch[1]);
  }

  const atkMatch = lowerBlob.match(/\+(\d+)\s*(?:flat\s*)?(?:to\s*)?(?:melee\/ranged\s*)?attack/i);
  if (atkMatch) attackBonus += Number(atkMatch[1]);

  const spellPowMatch = lowerBlob.match(/\+(\d+)\s*(?:to\s*)?spell\s*(?:power|attack|damage)/i);
  if (spellPowMatch) abilityPower += Number(spellPowMatch[1]) * 12;

  const mrSaveMatch = lowerBlob.match(/\+(\d+)\s*(?:to\s*)?(?:all\s*)?(?:saving\s*throws?\s*)?vs\s*magic/i);
  if (mrSaveMatch) magicResist += Number(mrSaveMatch[1]) * 6;

  // --- Named iconic League item profiles ---
  if (lowerName.includes('infinity edge')) {
    attackBonus = Math.max(attackBonus, 3);
    critMin = 19;
    tags.push('Crit 19-20 (+50%)');
  } else if (lowerName.includes('doran’s blade') || lowerName.includes("doran's blade")) {
    attackBonus = Math.max(attackBonus, 1);
    bonusHp = Math.max(bonusHp, 6);
    tags.push('Life Drain +2 HP');
  } else if (lowerName.includes('trinity force')) {
    attackBonus = Math.max(attackBonus, 2);
    bonusHp = Math.max(bonusHp, 12);
    speedBonus = Math.max(speedBonus, 10);
    abilityPower = Math.max(abilityPower, 10);
    tags.push('Spellblade +1d8');
  } else if (lowerName.includes('b.f. sword') || lowerName.includes('bloodthirster') || lowerName.includes('ruined king') || lowerName.includes('kraken slayer') || lowerName.includes('collector') || lowerName.includes('lord dominik') || lowerName.includes('black cleaver')) {
    attackBonus = Math.max(attackBonus, 2);
    if (lowerName.includes('black cleaver')) {
      bonusHp = Math.max(bonusHp, 15);
      tags.push('Armor Shred');
    }
    if (lowerName.includes('ruined king')) tags.push('Lifesteal');
    if (lowerName.includes('kraken')) tags.push('3rd-Hit True Dmg');
    if (lowerName.includes('collector')) tags.push('Execute <10%');
  } else if (lowerName.includes('rabadon')) {
    abilityPower = Math.max(abilityPower, 65);
    tags.push('+35% Spell Amp');
  } else if (lowerName.includes('zhonya')) {
    acBonus = Math.max(acBonus, 2);
    abilityPower = Math.max(abilityPower, 35);
    tags.push('Active: Stasis');
  } else if (lowerName.includes('guardian angel')) {
    acBonus = Math.max(acBonus, 2);
    attackBonus = Math.max(attackBonus, 1);
    tags.push('Passive: Revive 50%');
  } else if (lowerName.includes('warmog')) {
    bonusHp = Math.max(bonusHp, 40);
    tags.push('Regen 10 HP/rd');
  } else if (lowerName.includes('spirit visage')) {
    magicResist = Math.max(magicResist, 20);
    bonusHp = Math.max(bonusHp, 18);
    tags.push('+25% Healing/Shields');
  } else if (lowerName.includes('force of nature')) {
    magicResist = Math.max(magicResist, 28);
    bonusHp = Math.max(bonusHp, 14);
    speedBonus = Math.max(speedBonus, 10);
    tags.push('Magic Resist Aura');
  } else if (lowerName.includes('banshee')) {
    magicResist = Math.max(magicResist, 22);
    abilityPower = Math.max(abilityPower, 30);
    tags.push('Spell Shield');
  } else if (lowerName.includes('abyssal mask')) {
    magicResist = Math.max(magicResist, 18);
    bonusHp = Math.max(bonusHp, 15);
    abilityPower = Math.max(abilityPower, 12);
    tags.push('Magic Shred Aura');
  } else if (lowerName.includes('sunfire aegis')) {
    bonusHp = Math.max(bonusHp, 20);
    tags.push('Immolate 1d8 Fire');
  } else if (lowerName.includes('thornmail') || lowerName.includes('bramble vest')) {
    bonusHp = Math.max(bonusHp, lowerName.includes('thornmail') ? 16 : 8);
    tags.push('Thorns + Grievous');
  } else if (lowerName.includes('frozen heart')) {
    bonusMana = Math.max(bonusMana, 15);
    tags.push('Winter Aura -2 Enemy Atk');
  } else if (lowerName.includes('dead man')) {
    bonusHp = Math.max(bonusHp, 15);
    speedBonus = Math.max(speedBonus, 10);
    tags.push('Momentum +2d6');
  } else if (lowerName.includes('jak’sho') || lowerName.includes("jak'sho")) {
    magicResist = Math.max(magicResist, 20);
    bonusHp = Math.max(bonusHp, 20);
    tags.push('Adaptive +3 AC');
  } else if (lowerName.includes('randuin')) {
    bonusHp = Math.max(bonusHp, 18);
    tags.push('-30% Crit Taken');
  } else if (lowerName.includes('hextech rocketbelt')) {
    abilityPower = Math.max(abilityPower, 28);
    bonusHp = Math.max(bonusHp, 12);
    speedBonus = Math.max(speedBonus, 5);
    tags.push('Active: Rocket Dash');
  } else if (lowerName.includes('luden') || lowerName.includes('liandry') || lowerName.includes('void staff') || lowerName.includes('morellonomicon') || lowerName.includes('rylai') || lowerName.includes('rod of ages') || lowerName.includes('lich bane') || lowerName.includes('nashor')) {
    abilityPower = Math.max(abilityPower, 32);
    if (lowerName.includes('rod of ages')) {
      bonusHp = Math.max(bonusHp, 15);
      bonusMana = Math.max(bonusMana, 10);
    }
    if (lowerName.includes('liandry')) tags.push('Torment Burn');
    if (lowerName.includes('luden')) tags.push('Arcane Missiles');
    if (lowerName.includes('void staff')) tags.push('40% Magic Pen');
    if (lowerName.includes('rylai')) tags.push('Chilling Slow');
  } else if (lowerName.includes('doran’s ring') || lowerName.includes("doran's ring")) {
    bonusHp = Math.max(bonusHp, 5);
    abilityPower = Math.max(abilityPower, 15);
    tags.push('+2 Mana on Kill');
  } else if (lowerName.includes('doran’s shield') || lowerName.includes("doran's shield")) {
    bonusHp = Math.max(bonusHp, 8);
    tags.push('Regen +3 HP on Hit');
  } else if (lowerName.includes('petricite') || lowerName.includes('maw of malmortius') || lowerName.includes('hexdrinker') || lowerName.includes('wit’s end') || lowerName.includes("wit's end") || lowerName.includes('verdant barrier') || lowerName.includes('mercury')) {
    magicResist = Math.max(magicResist, lowerName.includes('maw') || lowerName.includes('petricite') ? 18 : 12);
    tags.push('Anti-Magic Ward');
  } else if (lowerName.includes('moonstone') || lowerName.includes('ardent censer') || lowerName.includes('staff of flowing water') || lowerName.includes('redemption') || lowerName.includes('mikael') || lowerName.includes('locket') || lowerName.includes('shurelya')) {
    abilityPower = Math.max(abilityPower, 20);
    magicResist = Math.max(magicResist, 8);
    tags.push('Support Aura');
  }

  // Generic fallbacks for weapons/items/jewelry/clothing that don't match explicit names above
  if (isWeapon) {
    if (lowerBlob.includes('crit') && lowerBlob.includes('19-20')) critMin = 19;
    if (item.keyAbility === 'int' || item.keyAbility === 'wis' || item.keyAbility === 'cha') {
      abilityPower = Math.max(abilityPower, 18);
    }
    if (attackBonus === 0) {
      if (lowerBlob.includes('2d8') || lowerBlob.includes('2d6') || lowerBlob.includes('1d12')) {
        attackBonus = 2;
      } else if (lowerBlob.includes('1d10')) {
        attackBonus = 1;
      }
    }
    if (lowerBlob.includes('life steal') || lowerBlob.includes('lifesteal') || lowerBlob.includes('heals')) tags.push('Sustain');
    if (lowerBlob.includes('true damage')) tags.push('True Damage');
    if (lowerBlob.includes('grievous')) tags.push('Grievous Wounds');
    if (lowerBlob.includes('slow')) tags.push('Slows Target');
    if (lowerBlob.includes('shield')) tags.push('Shielding');
  }

  if (lowerBlob.includes('magic resist') || lowerBlob.includes('resistance to magic')) {
    magicResist = Math.max(magicResist, 14);
  }
  if (item.category === 'Jewelry' || lowerName.includes('ring') || lowerName.includes('amulet') || lowerName.includes('pendant')) {
    if (abilityPower === 0 && magicResist === 0 && acBonus === 0 && bonusHp === 0) {
      abilityPower = rarity.includes('legend') ? 25 : rarity.includes('rare') ? 14 : 6;
      magicResist = rarity.includes('legend') ? 12 : rarity.includes('rare') ? 6 : 3;
    }
  }
  if (item.category === 'Clothing' || lowerName.includes('cloak') || lowerName.includes('mantle') || lowerName.includes('robe')) {
    if (magicResist === 0 && speedBonus === 0 && acBonus === 0) {
      magicResist = 4;
    }
  }
  if (lowerName.includes('boots') || lowerName.includes('greaves') || lowerName.includes('treads') || lowerName.includes('shoes') || lowerName.includes('steelcaps') || lowerName.includes('soles')) {
    if (speedBonus === 0) speedBonus = 10;
    if (lowerName.includes('steelcaps')) acBonus = Math.max(acBonus, 1);
    if (lowerName.includes('sorcerer')) abilityPower = Math.max(abilityPower, 15);
    if (lowerName.includes('berserker')) attackBonus = Math.max(attackBonus, 1);
  }

  // Build concise effect summary
  const effectSummary =
    item.effect ||
    item.properties ||
    item.styleBonus ||
    item.desc ||
    'Equipped Runeterra gear.';

  const uniqueTags = Array.from(new Set(tags)).slice(0, 3);

  return {
    name,
    category: item.category || (isWeapon ? 'Weapon' : isArmor ? 'Armor' : isShield ? 'Shield' : 'Gear'),
    attackBonus,
    acBonus,
    baseAc: item.baseAc,
    armorType: item.armorType,
    dexCap: item.dexCap,
    minStr: item.minStr,
    stealthDisadvantage: item.stealthDisadvantage,
    magicResist,
    bonusHp,
    bonusMana,
    abilityPower,
    speedBonus,
    speedPenalty,
    critMin,
    damageDice: item.damageDice,
    damageType: item.damageType,
    effectSummary,
    tags: uniqueTags,
  };
}

export function formatStatProfileBadges(profile: ItemStatProfile): Array<{ label: string; color: string }> {
  const badges: Array<{ label: string; color: string }> = [];
  if (profile.baseAc && profile.armorType === 'Shield') {
    badges.push({ label: `+${profile.baseAc} Shield AC`, color: 'text-sky-300 border-sky-500/40 bg-sky-950/50' });
  } else if (profile.baseAc) {
    badges.push({ label: `Base AC ${profile.baseAc}`, color: 'text-sky-300 border-sky-500/40 bg-sky-950/50' });
  }
  if (profile.acBonus > 0) {
    badges.push({ label: `+${profile.acBonus} AC`, color: 'text-sky-300 border-sky-500/40 bg-sky-950/50' });
  }
  if (profile.attackBonus > 0) {
    badges.push({ label: `+${profile.attackBonus} ATK`, color: 'text-orange-300 border-orange-500/40 bg-orange-950/50' });
  }
  if (profile.abilityPower > 0) {
    badges.push({ label: `+${profile.abilityPower} AP`, color: 'text-purple-300 border-purple-500/40 bg-purple-950/50' });
  }
  if (profile.magicResist > 0) {
    badges.push({ label: `+${profile.magicResist} MR`, color: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/50' });
  }
  if (profile.bonusHp > 0) {
    badges.push({ label: `+${profile.bonusHp} HP`, color: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50' });
  }
  if (profile.bonusMana > 0) {
    badges.push({ label: `+${profile.bonusMana} MP`, color: 'text-blue-300 border-blue-500/40 bg-blue-950/50' });
  }
  if (profile.speedBonus > 0) {
    badges.push({ label: `+${profile.speedBonus}ft SPD`, color: 'text-amber-300 border-amber-500/40 bg-amber-950/50' });
  }
  if (profile.critMin && profile.critMin < 20) {
    badges.push({ label: `Crit ${profile.critMin}-20`, color: 'text-yellow-300 border-yellow-500/40 bg-yellow-950/50' });
  }
  return badges;
}

/**
 * Computes live derived stats across ALL equipped armor, shields, weapons,
 * and active Paper Doll slots without double-counting duplicate names.
 */
export function computeCharacterGearStats(character: Character): ComputedGearStats {
  const stats = character?.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const dexMod = getAbilityMod(stats.dex);
  const strScore = stats.str || 10;
  const intMod = getAbilityMod(stats.int);
  const wisMod = getAbilityMod(stats.wis);
  const chaMod = getAbilityMod(stats.cha);
  const conMod = getAbilityMod(stats.con);
  const profBonus = Math.ceil((character?.level || 1) / 4) + 1;

  // Gather unique equipped entries
  const seenKeys = new Set<string>();
  const equippedArmorList = [...(character?.equippedArmor || [])];
  const equippedWeaponsList = [...(character?.equippedWeapons || [])];
  const extraEquippedProfiles: Array<{ slot: string; profile: ItemStatProfile }> = [];

  for (const arm of equippedArmorList) {
    seenKeys.add(normalizeItemImageKey(arm.name));
  }
  for (const w of equippedWeaponsList) {
    seenKeys.add(normalizeItemImageKey(w.name));
  }

  // Also inspect active Paper Doll slots (combat loadout or town loadout if active)
  const activeSlots =
    character?.activeLoadoutSet === 'town'
      ? character?.townPaperDollSlots || {}
      : character?.paperDollSlots || {};

  const discoveredArmors: Array<ItemStatProfile> = [];
  const discoveredShields: Array<ItemStatProfile> = [];

  Object.entries(activeSlots).forEach(([slotKey, itemName]) => {
    if (!itemName || typeof itemName !== 'string') return;
    const normKey = normalizeItemImageKey(itemName);
    if (seenKeys.has(normKey)) return;
    seenKeys.add(normKey);

    const profile = getItemStatProfile({ name: itemName });
    if (profile.armorType === 'Shield') {
      discoveredShields.push(profile);
    } else if (profile.armorType && ['Light', 'Medium', 'Heavy'].includes(profile.armorType)) {
      discoveredArmors.push(profile);
    }
    extraEquippedProfiles.push({ slot: slotKey, profile });
  });

  // Resolve primary armor & shield (prioritize explicit equippedArmor, fall back to Paper Doll armor/shield)
  const wornArmorExplicit = equippedArmorList.find(
    (a) => a.armorType === 'Light' || a.armorType === 'Medium' || a.armorType === 'Heavy'
  );
  const wornShieldExplicit = equippedArmorList.find((a) => a.armorType === 'Shield');

  const wornArmor = wornArmorExplicit || (discoveredArmors[0]
    ? {
        name: discoveredArmors[0].name,
        armorType: discoveredArmors[0].armorType as 'Light' | 'Medium' | 'Heavy',
        baseAc: discoveredArmors[0].baseAc || 11,
        dexCap: discoveredArmors[0].dexCap ?? undefined,
        minStr: discoveredArmors[0].minStr || 0,
        stealthDisadvantage: !!discoveredArmors[0].stealthDisadvantage,
        speedPenalty: discoveredArmors[0].speedPenalty || 0,
      }
    : undefined);

  const wornShield = wornShieldExplicit || (discoveredShields[0]
    ? {
        name: discoveredShields[0].name,
        armorType: 'Shield' as const,
        baseAc: discoveredShields[0].baseAc || 1,
        speedPenalty: discoveredShields[0].speedPenalty || 0,
        stealthDisadvantage: !!discoveredShields[0].stealthDisadvantage,
      }
    : undefined);

  let armorBaseAc = 10;
  let dexBonus = dexMod;
  let armorName = 'Unarmored';
  let armorTypeDisplay = 'Unarmored';

  if (wornArmor) {
    armorName = wornArmor.name;
    armorTypeDisplay = wornArmor.armorType;
    if (wornArmor.armorType === 'Light') {
      armorBaseAc = wornArmor.baseAc;
      dexBonus = dexMod;
    } else if (wornArmor.armorType === 'Medium') {
      armorBaseAc = wornArmor.baseAc;
      const cap = wornArmor.dexCap ?? 2;
      dexBonus = Math.min(dexMod, cap);
    } else if (wornArmor.armorType === 'Heavy') {
      armorBaseAc = wornArmor.baseAc;
      dexBonus = 0;
    }
  }

  const shieldBonus = wornShield ? wornShield.baseAc : 0;

  let bonusAcFromItems = 0;
  let gearMagicResist = 0;
  let bonusHp = 0;
  let bonusMana = 0;
  let gearAttackBonus = 0;
  let gearAbilityPower = 0;
  let speedBonus = 0;
  let totalSpeedPenalty = 0;
  let critRange = 20;
  const itemEffects: EquippedItemEffect[] = [];

  const accumulateProfile = (slot: string, profile: ItemStatProfile) => {
    bonusAcFromItems += profile.acBonus;
    gearMagicResist += profile.magicResist;
    bonusHp += profile.bonusHp;
    bonusMana += profile.bonusMana;
    gearAttackBonus += profile.attackBonus;
    gearAbilityPower += profile.abilityPower;
    speedBonus += profile.speedBonus;
    if (profile.critMin && profile.critMin < critRange) {
      critRange = profile.critMin;
    }

    const badges = formatStatProfileBadges(profile).map((b) => b.label);
    itemEffects.push({
      itemName: profile.name,
      slot,
      category: profile.category,
      effectSummary: profile.effectSummary,
      tags: profile.tags,
      statLine: badges.join(' · '),
    });
  };

  equippedArmorList.forEach((arm) => {
    if (arm.speedPenalty) totalSpeedPenalty += arm.speedPenalty;
    accumulateProfile(arm.armorType === 'Shield' ? 'Shield' : 'Armor', getItemStatProfile(arm));
  });

  equippedWeaponsList.forEach((w) => {
    accumulateProfile('Weapon', getItemStatProfile(w));
  });

  extraEquippedProfiles.forEach(({ slot, profile }) => {
    if (profile.speedPenalty) totalSpeedPenalty += profile.speedPenalty;
    accumulateProfile(slot, profile);
  });

  let strRequirementMet = true;
  if (wornArmor && wornArmor.minStr && strScore < wornArmor.minStr) {
    strRequirementMet = false;
    totalSpeedPenalty += 5;
  }

  const effectiveAc = armorBaseAc + dexBonus + shieldBonus + bonusAcFromItems;
  const baseSpeed = 30;
  const effectiveSpeed = Math.max(10, baseSpeed + speedBonus - totalSpeedPenalty);

  // Magic Resist: Base 25 + WIS/CON resistance + Gear MR
  const baseMagicResist = Math.max(10, 25 + wisMod * 3 + Math.floor(conMod * 2));
  const magicResist = baseMagicResist + gearMagicResist;

  // Ability Power: Casting stat scaling + Gear AP
  const bestCastMod = Math.max(intMod, wisMod, chaMod, 0);
  const baseAp = bestCastMod * 8 + ((character?.level || 1) - 1) * 3;
  const abilityPower = Math.max(0, baseAp + gearAbilityPower);

  // Primary Attack Bonus: Best equipped weapon stat or STR/DEX + proficiency + gearAttackBonus
  let bestWeaponStatMod = Math.max(getAbilityMod(stats.str), dexMod);
  if (equippedWeaponsList.length > 0) {
    const primary = equippedWeaponsList[0];
    if (primary.finesse === true || primary.finesse === 'true') {
      bestWeaponStatMod = Math.max(getAbilityMod(stats.str), dexMod);
    } else if (primary.keyAbility && stats[primary.keyAbility] !== undefined) {
      bestWeaponStatMod = getAbilityMod(stats[primary.keyAbility]);
    }
  }
  const attackBonus = bestWeaponStatMod + profBonus + gearAttackBonus;

  const baseMaxHp = Number(character?.maxHp || 12);
  const baseMaxMana = Number(character?.maxMana || 0);

  return {
    effectiveAc,
    armorBaseAc,
    dexBonus,
    shieldBonus,
    bonusAcFromItems,
    armorName,
    armorTypeDisplay,
    shieldName: wornShield?.name || null,
    magicResist,
    gearMagicResist,
    bonusHp,
    effectiveMaxHp: baseMaxHp + bonusHp,
    bonusMana,
    effectiveMaxMana: baseMaxMana + bonusMana,
    attackBonus,
    gearAttackBonus,
    abilityPower,
    gearAbilityPower,
    effectiveSpeed,
    speedBonus,
    totalSpeedPenalty,
    hasStealthDisadvantage:
      equippedArmorList.some((a) => a.stealthDisadvantage) ||
      discoveredArmors.some((a) => a.stealthDisadvantage),
    strRequirementMet,
    minStrNeeded: wornArmor?.minStr || 0,
    critRange,
    equippedCount: equippedArmorList.length + equippedWeaponsList.length + extraEquippedProfiles.length,
    itemEffects,
  };
}
