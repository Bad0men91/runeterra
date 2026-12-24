import { Faction } from '../types';

export const INITIAL_FACTIONS: Faction[] = [
  {
    id: 'fac-1',
    name: 'Piltover Council & Academy of Progress',
    reputation: 'Friendly',
    standingScore: 45,
    leader: 'Councilor Mel Medarda & Jayce Talis',
    headquarters: 'Piltover Academy & Council Hall',
    bannerColor: '#0ac8b9',
    description: 'The mercantile clans, Piltover Wardens, and visionary Hextech inventors guiding the City of Progress above the Sun Gates.',
    perks: [
      '⚙️ Academy Workshop Access: 20% discount on Hextech infusions and crystal batteries.',
      '🎈 Hexgate Charter: Priority boarding on Piltover airships across Valoran and Shurima.',
      '📜 Council Writ: Waives Sun Gates harbor tolls and grants Warden escort access.'
    ]
  },
  {
    id: 'fac-2',
    name: 'The Firelights of Zaun',
    reputation: 'Allied',
    standingScore: 70,
    leader: 'Ekko, The Boy Who Shattered Time',
    headquarters: 'The Great Tree Sanctuary, Zaun Sump',
    bannerColor: '#22c55e',
    description: 'Masked hoverboard rebels and community protectors carving out a clean, Shimmer-free refuge deep inside the Undercity of Zaun.',
    perks: [
      '🛹 Hoverboard Upgrades: Access to crystal freeze-bombs and repair bays.',
      '🌿 Sump Safe-Harbor: Free shelter, clean water, and healing beneath the Great Tree.',
      '🔧 Undercity Intel: Advance warnings on Chem-Baron shipments and Enforcer raids.'
    ]
  },
  {
    id: 'fac-3',
    name: 'The Dauntless Vanguard of Demacia',
    reputation: 'Friendly',
    standingScore: 35,
    leader: 'King Jarvan IV & Captain Garen Crownguard',
    headquarters: 'The Great City of Demacia',
    bannerColor: '#38bdf8',
    description: 'Demacia’s elite silver-and-blue heavy infantry sworn to uphold justice, protect the realm’s borders, and wield Petricite steel against arcane threats.',
    perks: [
      '🛡️ Petricite Forging: 15% discount on Demacian heavy armor and anti-magic shields.',
      '🦅 Silverwing Escort: Free stabling and road resupply at every Demacian garrison.',
      '⚔️ Crown Bounties: +20% Gold Gears payout on monster and raider contracts.'
    ]
  },
  {
    id: 'fac-4',
    name: 'The Noxian Trifarix & Warmasons',
    reputation: 'Neutral',
    standingScore: 10,
    leader: 'Grand General Jericho Swain & Darius',
    headquarters: 'The Immortal Bastion, Noxus Prime',
    bannerColor: '#dc2626',
    description: 'An expansionist meritocracy ruled by Might, Vision, and Guile. Anyone who proves their strength may rise regardless of birthright.',
    perks: [
      '⚔️ Reckoning Patronage: Access to high-stakes arena purses and Noxian black-iron steel.',
      '🗺️ Warmason Roads: Rapid imperial supply caches across contested borderlands.',
      '🦅 Crimson Sight: Rumors from Swain’s ravens reveal troop movements early.'
    ]
  },
  {
    id: 'fac-5',
    name: 'The Kinkou Order & Ionian Placidium',
    reputation: 'Friendly',
    standingScore: 40,
    leader: 'Shen (Eye of Twilight) & Karma',
    headquarters: 'Kinkou Monastery & Placidium of Navori',
    bannerColor: '#ec4899',
    description: 'Stewards of harmony between the Physical and Spirit Realms of Ionia, guarding sacred groves and pruning demonic Azakana.',
    perks: [
      '🌸 Spirit Blossom Rest: Long rests in Ionian sanctuaries restore full Mana and clear fear.',
      '☯️ Twilight Wards: Free Spirit-incense and anti-demon seals before shadow delves.',
      '🍃 Herbal Bounty: Double yield when foraging Ionian alchemy blooms.'
    ]
  },
  {
    id: 'fac-6',
    name: 'Sentinels of Light',
    reputation: 'Friendly',
    standingScore: 50,
    leader: 'Lucian, Senna & Akshan',
    headquarters: 'Hidden Relic Outposts across Runeterra',
    bannerColor: '#facc15',
    description: 'An ancient order of monster hunters wielding radiant Relic Stone weaponry to push back the Black Mist and Shadow Isles Harrowings.',
    perks: [
      '✨ Relic Ammunition: Free consecrated light-charges granting +1d6 radiant vs Undead.',
      '🏮 Mist Wardens: Complimentary Sentinel Relic Lanterns for Shadow Isles voyages.',
      '⚓ Safe Passages: Hidden coastal waystations stocked with healing supplies.'
    ]
  },
  {
    id: 'fac-7',
    name: 'The Avarosan Alliance (Freljord)',
    reputation: 'Neutral',
    standingScore: 15,
    leader: 'Warmother Ashe & Tryndamere',
    headquarters: 'Rakelstake & Hearth-Home Passes',
    bannerColor: '#93c5fd',
    description: 'The largest coalition of Freljordian tribes striving to unite the frozen north through peace, shared harvests, and mutual defense.',
    perks: [
      '❄️ Iceborn Guides: Ignore blizzard navigation penalties across the Freljord.',
      '🐑 Poro-Snax Supply: Complimentary winter furs, hearth-mead, and warm rations.',
      '🐗 Tundra Mounts: Access to trained Elnuks and Drüvask war-boars.'
    ]
  },
  {
    id: 'fac-8',
    name: 'Bilgewater Free Captains & Buhru Temple',
    reputation: 'Neutral',
    standingScore: 5,
    leader: 'Captain Sarah Fortune & Truth Bearer Illaoi',
    headquarters: 'Slaughter Docks, Bilgewater Bay',
    bannerColor: '#f97316',
    description: 'Daring sea-monster hunters, privateers, and Serpent Isles priestesses keeping Bilgewater rich and defying the Harrowing.',
    perks: [
      '🏴‍☠️ Harpoon Dock Discounts: 20% off ship repairs, cannons, and Silver Serpent exchange.',
      '🐙 Nagakabouros Blessing: Immunity to seasickness and advantage vs Black Mist dread.',
      '🎲 Backroom Access: High-roller invitation to Twisted Fate’s card parlors.'
    ]
  },
  {
    id: 'fac-9',
    name: 'The Reborn Sun Empire of Shurima',
    reputation: 'Neutral',
    standingScore: 15,
    leader: 'Emperor Azir & Archivist Nasus',
    headquarters: 'The Golden Capital of Shurima',
    bannerColor: '#eab308',
    description: 'Resurrected beneath the blazing Sun Disc, the ancient desert empire calls nomads, oasis cities, and relic-scholars back under golden banners.',
    perks: [
      '☀️ Oasis Sanctuary: Free desert provisions, water skins, and shade lodging.',
      '🏛️ Great Library Access: Advantage on History & Arcana checks regarding Ascended lore.',
      '⛵ Sand-Skimmer Charter: Discounted rapid desert transit across the Great Sai.'
    ]
  },
  {
    id: 'fac-10',
    name: 'The Solari & Lunari of Mount Targon',
    reputation: 'Neutral',
    standingScore: 10,
    leader: 'Leona (Radiant Dawn) & Diana (Scorn of the Moon)',
    headquarters: 'Slopes & Moon-Caverns of Mount Targon',
    bannerColor: '#c084fc',
    description: 'Twin celestial faiths venerating the Aspects of Sun and Moon atop Runeterra’s highest cosmic peak—caught between ancient rivalry and shared celestial duty.',
    perks: [
      '🌟 Celestial Guidance: Advantage on navigating starlit wilderness and mountain climbs.',
      '☀️ Solar & Lunar Wards: Access to radiant and silver-forged blessings against Void foes.'
    ]
  },
  {
    id: 'fac-11',
    name: 'The Chem-Baron Syndicate of Zaun',
    reputation: 'Unfriendly',
    standingScore: -20,
    leader: 'Baroness Renata Glasc & Sump Magnates',
    headquarters: 'Glasc Industries Towers, Zaun',
    bannerColor: '#84cc16',
    description: 'Ruthless industrial oligarchs controlling Zaun’s Shimmer refineries, chem-pipelines, and black-market cybernetics through debt and lethal chemistry.',
    perks: [
      '🧪 Black-Market Chemtech: Access to experimental Shimmer augments and rare toxins.',
      '⚠️ Baron Leverage: Every favor carries a steep interest rate—and hired Enforcers collect.'
    ]
  },
  {
    id: 'fac-12',
    name: 'The Order of Shadow (Ionia)',
    reputation: 'Unfriendly',
    standingScore: -15,
    leader: 'Master Zed & Kayn',
    headquarters: 'Hidden Shadow Temples of Navori',
    bannerColor: '#ef4444',
    description: 'Militant Ionian shadow-assassins who broke from the Kinkou Order, embracing forbidden shadow magic to defend Ionia against Noxian invaders by any brutal means.',
    perks: [
      '🗡️ Shadow Training: Secret contracts and forbidden stealth techniques for trusted blades.',
      '⚠️ Kinkou Tension: Openly aiding Zed lowers standing with traditional Ionian monasteries.'
    ]
  },
  {
    id: 'fac-13',
    name: 'The Black Rose Cabal',
    reputation: 'Unfriendly',
    standingScore: -35,
    leader: 'LeBlanc, The Deceiver & Lord Vladimir',
    headquarters: 'Hidden Salons beneath the Immortal Bastion',
    bannerColor: '#a855f7',
    description: 'A millennia-old Noxian secret society of illusionists, hemomancers, and relic hunters manipulating empires from the shadows to prepare for Mordekaiser’s return.',
    perks: [
      '🌹 Forbidden Relics: Rumored black-market access to cursed Darkin & Shadow Isles lore.',
      '⚠️ Watchful Eyes: Crossing the Pale Woman invites illusions and sudden ambushes.'
    ]
  },
  {
    id: 'fac-14',
    name: 'The Void Cult of Icathia',
    reputation: 'Hostile',
    standingScore: -75,
    leader: 'Malzahar, The Prophet of the Void',
    headquarters: 'Sunken Ruins of Icathia, Shurima',
    bannerColor: '#7e22ce',
    description: 'Apocalyptic fanatics heralding the purple abyss of the Void, opening rifts to summon Xer’Sai, Voidlings, and Baron-kin horrors.',
    perks: [
      '⚠️ Active Threat: Void-touched ambushers stalk Shuriman trade caravans.',
      '🟣 High Bounty: Delivering Void Coral trophies pays triple at Piltover & Shurima guilds.'
    ]
  }
];
