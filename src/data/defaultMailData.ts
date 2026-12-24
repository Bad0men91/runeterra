import { MailLetter, Character } from '../types';

// ZERO AUTOMATED MAIL: Only DM/Admin or players may send mail. No automated mock mail should ever be seeded.
export const INITIAL_MAIL: MailLetter[] = [];

export interface CourierCarrierProfile {
  type: MailLetter['courierType'];
  name: string;
  icon: string;
  speedMultiplier: number; // 1 = standard (24h base), 0.5 = double speed (12h base), 0.25 = quad speed (6h)
  baseHours: number;
  costGp: number;
  description: string;
  hazardResistance: string;
}

export const COURIER_CARRIERS: CourierCarrierProfile[] = [
  {
    type: 'Carrier Falcon',
    name: 'Demacian Silverwing Hawk',
    icon: '🦅',
    speedMultiplier: 0.25,
    baseHours: 6,
    costGp: 25,
    description: 'Bypasses mountain passes and sea straits via direct aerial flight. Fastest winged courier in Runeterra.',
    hazardResistance: 'Immune to highway blockades and flooded trade roads. Vulnerable to Freljordian blizzards.',
  },
  {
    type: 'Royal Outrider',
    name: 'Piltover Hex-Relay Outrider',
    icon: '🐎',
    speedMultiplier: 0.5,
    baseHours: 12,
    costGp: 15,
    description: 'Armored Piltover Wardens riding fresh relay steeds across the paved Progress Highways.',
    hazardResistance: 'High combat prowess against raiders; takes fortified trade roads.',
  },
  {
    type: 'Mounted Courier Beast',
    name: 'Freljordian Drüvask & Sand-Strider',
    icon: '🐾',
    speedMultiplier: 0.75,
    baseHours: 18,
    costGp: 8,
    description: 'Sturdy frontier mount capable of crossing Freljordian glaciers, Shuriman dunes, and rugged passes.',
    hazardResistance: 'Resilient against harsh wilderness terrain; steady pacing.',
  },
  {
    type: 'Caravan Runner',
    name: 'Sun-Gate Guild Caravan',
    icon: '🎪',
    speedMultiplier: 1.0,
    baseHours: 24,
    costGp: 4,
    description: 'Protected merchant convoy traveling between Piltover, Noxus, Shurima, and fortified hubs.',
    hazardResistance: 'Well-defended against ambushes, but tied to slower freight convoys.',
  },
  {
    type: 'Foot Courier',
    name: 'Zaun Firelight Runner',
    icon: '🚶',
    speedMultiplier: 1.5,
    baseHours: 36,
    costGp: 2,
    description: 'Agile back-alley scout following hidden mountain trails, undercity vents, and forest shortcuts.',
    hazardResistance: 'Low cost; slips past Noxian checkpoints and border guards unnoticed.',
  },
];

/**
 * Robust matcher to verify if a mail letter belongs to a given character.
 * Checks character id, character name, 'all', 'party', and case-insensitive name matching.
 */
export const isLetterForCharacter = (letter: MailLetter, character: Character): boolean => {
  if (!letter || !character) return false;
  const targetId = (letter.recipientCharacterId || '').trim().toLowerCase();
  const targetName = (letter.recipientName || '').trim().toLowerCase();
  const charId = (character.id || '').trim().toLowerCase();
  const charName = (character.name || '').trim().toLowerCase();

  // Party-wide broadcasts
  if (targetId === 'all' || targetId === 'party' || targetId === 'party_conclave' || targetId === 'everyone') {
    return true;
  }
  // Direct ID match
  if (targetId && (targetId === charId || targetId === charName)) {
    return true;
  }
  // Direct or partial Name match
  if (targetName && charName) {
    if (targetName === charName) return true;
    if (targetName.includes(charName) || charName.includes(targetName)) return true;
  }

  return false;
};

/**
 * Filter out any legacy initial mock letters (e.g. 'mail-init-1') that might exist in storage.
 */
export const cleanRealMailOnly = (letters: MailLetter[] | undefined): MailLetter[] => {
  if (!Array.isArray(letters)) return [];
  return letters.filter((l) => l && !l.id.startsWith('mail-init-'));
};
