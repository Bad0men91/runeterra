const fs = require('fs');
let fileContent = fs.readFileSync('src/data/monstersData.ts', 'utf8');

const newMonsters = `
  { id: 'm1001', name: 'Crimson Brood Vampire Lord', category: 'Undead', hp: 144, ac: 16, speed: '30 ft, shapechange', attack: 'Multiattack: Bite +9 (1d6+4 piercing + 3d6 necrotic) & Rapier +9', traits: 'Regeneration 20, Charm, Legendary Resistance (3/day).', desc: 'Ancient vampire noble commanding the night.' },
  { id: 'm1002', name: 'Crimson Thrall', category: 'Undead', hp: 45, ac: 13, speed: '30 ft', attack: 'Claws +5, 2d4+3 slashing', traits: 'Undead Fortitude.', desc: 'Mindless servant of the Crimson Brood.' },
  { id: 'm1003', name: 'Goblin Tinkermage', category: 'Humanoid', hp: 35, ac: 14, speed: '30 ft', attack: 'Wrench +4, 1d6+2 bludgeoning', traits: 'Unstable Gadgetry: Roll 1d6 for random explosive effect on death.', desc: 'Manic goblin engineer bristling with arcane batteries.' },
  { id: 'm1004', name: 'Scrap-Mech Dreadnought', category: 'Construct', hp: 120, ac: 18, speed: '20 ft', attack: 'Rotary Buzzsaw +8, 3d8+5 slashing', traits: 'Overheat: Deals fire damage in 10ft radius when hp < 50%.', desc: 'Towering machine piloted by a cackling goblin.' },
  { id: 'm1005', name: 'Lycanthrope Alpha', category: 'Humanoid', hp: 90, ac: 15, speed: '40 ft', attack: 'Multiattack: Bite +7 (1d8+4) & 2 Claws +7 (2d4+4)', traits: 'Curse of Lycanthropy, Damage Immunity to non-silvered weapons.', desc: 'Pack leader of the deep forest werewolves.' },
  { id: 'm1006', name: 'Blacktide Corsair Captain', category: 'Humanoid', hp: 65, ac: 15, speed: '30 ft', attack: 'Multiattack: Cutlass +6 & Flintlock Pistol +6', traits: 'Sea Legs, Parry.', desc: 'Ruthless pirate captain sailing the southern coasts.' },
  { id: 'm1007', name: 'Void-Eater Cultist', category: 'Humanoid', hp: 33, ac: 12, speed: '30 ft', attack: 'Void Dagger +4, 1d4+2 piercing + 1d6 force', traits: 'Dark Devotion, Eldritch Whisper (1/day).', desc: 'Mad cultist channeling the power of the stars.' },
  { id: 'm1008', name: 'Avatar of Vuur', category: 'Fiend', hp: 200, ac: 19, speed: '40 ft, fly 60 ft', attack: 'Multiattack: Flaming Greatsword +12 (3d6+7 slashing + 2d6 fire)', traits: 'Aura of Chaos, Fire Immunity.', desc: 'Manifestation of the God of Chaos, Fire, and War.' }
`;

fileContent = fileContent.replace(/export const monstersData: Monster\[\] = \[/, 'export const monstersData: Monster[] = [' + newMonsters + ',');

fs.writeFileSync('src/data/monstersData.ts', fileContent);
console.log('monstersData.ts updated');
