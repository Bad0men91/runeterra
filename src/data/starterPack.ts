import { Race, ClassDefinition, Spell, School, WorldBook } from '../types';
import { monstersData } from './monstersData';
import { weaponsData } from './weaponsData';
import { potionsData, itemsData } from './itemsData';
import { jobsData } from './jobsData';
import { loreData } from './loreData';
import { spellsData } from './spellsData';
import { religionsData } from './religionsData';

export const STARTER_PACK = {
  races: [
    {
      id: 'r1',
      name: 'Human (Valoran & Shurima)',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+1 to two abilities of choice',
      traits: 'Runeterran Versatility (gain one extra skill proficiency and one tool or language proficiency). Unyielding Ambition (once per long rest, add +1d6 to any failed attack roll or saving throw). Regional Heritage (choose Piltover, Demacia, Noxus, Ionia, Bilgewater, or Shurima for bonus lore advantage).',
      desc: 'From the gilded bridges of Piltover and white petricite citadels of Demacia to the iron legions of Noxus and sunlit oases of Shurima, humans are the most widespread and adaptable mortals of Runeterra.',
      legend: 'Whether rising from the sump of Zaun or leading a Demacian vanguard, legends of Runeterra prove mortal willpower can rival even Aspects and Ascended.'
    },
    {
      id: 'r2',
      name: 'Yordle',
      size: 'Small',
      speed: 30,
      abilityBonuses: '+2 Dexterity, +1 Charisma or Intelligence',
      traits: 'Bandle Glamour (cast subtle illusion to disguise yordle features from mundane observers). Spirit-Realm Nimbleness (advantage on saves against charm and magical effects; squeeze through spaces meant for Tiny creatures). Whimsical Spark (once per short rest, reroll a 1 on an attack, check, or save).',
      desc: 'Immortal, diminutive spirit-folk hailing from the hidden realm of Bandle City. Curious, eccentric, and endlessly inventive, Yordles slip through spirit portals across Runeterra to tinker, duel, explore, or cause glorious chaos.',
      legend: 'Every academy in Piltover debates whether Professor Heimerdinger has lived for three centuries or simply forgot to keep count after inventing his first Hextech turret.'
    },
    {
      id: 'r3',
      name: 'Vastaya',
      size: 'Medium',
      speed: 35,
      abilityBonuses: '+2 Dexterity, +1 Charisma or Wisdom',
      traits: 'Wild Magic Resonance (sense ambient spirit magic within 30ft; advantage on saves against spirit corruption). Chimeric Grace (choose Fox-Kin Ahri-line, Bird-Kin Lhotlan, Monkey-Kin Shimon, or Chameleon-Kin Oovi-Kat for natural 1d4 claws, gliding feathers, or camouflage). Keen Senses (darkvision 60ft).',
      desc: 'Chimeric descendants of mortals and ancient Vastayashai’rei spirits, dwelling primarily in the wild provinces of Ionia. Graceful, proud, and fiercely attuned to the living magic flowing through Runeterra.',
      legend: 'The Lhotlan rebels Xayah and Rakan are sung of in every Ionian village for liberating wild magic from the Quinlon spirit-dams.'
    },
    {
      id: 'r4',
      name: 'Iceborn',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Constitution, +1 Strength',
      traits: 'True Ice Resilience (immunity to non-magical extreme cold; resistance to cold damage; can wield True Ice weapons without suffering frostburn). Freljordian Endurance (advantage on Constitution saves against exhaustion). Frost-Forged Might (count as one size larger for carrying and grappling).',
      desc: 'Rare mortals born in the freezing wastes of the Freljord who possess ancient Watchers-touched blood, allowing them to endure bitter blizzards bare-skinned and wield lethal weapons carved from unmelting True Ice.',
      legend: 'Queen Ashe of the Avarosans and Sejuani of the Winter’s Claw both trace their True Ice armaments to the Three Sisters who shaped the Freljord.'
    },
    {
      id: 'r5',
      name: 'Baccai / Ascended-Touched',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Strength or Intelligence, +1 Constitution',
      traits: 'Sun-Disc Echo (resistance to radiant and fire damage; ignore desert heat exhaustion). Celestial Surge (once per long rest, grow shimmering golden aura for 1 minute, adding +1d6 radiant damage to melee or spell hits). Ageless Memory (advantage on Shuriman history and arcana checks).',
      desc: 'Warriors and mystics touched by the celestial energies of Shurima’s Sun Disc—either imperfect Baccai who survived the Ascension ritual with animal-headed forms, or desert scions carrying dormant Ascended radiance.',
      legend: 'Beneath the golden ruins of Nerimazeth, Baccai guardians still watch over relics of the old Sun Empire alongside Nasus’s wandering archivists.'
    },
    {
      id: 'r6',
      name: 'Chem-Augmented Zaunite (Cyborg)',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Constitution, +1 Intelligence or Strength',
      traits: 'Chemtech Prosthetics (integrated brass-and-glass limb grants +1 AC or unarmed strike 1d6 bludgeoning/poison). Gray-Lung Filter (resistance to poison damage and immunity to inhaled toxic smog). Shimmer Surge (once per short rest, gain +15ft speed and advantage on one Strength or Dexterity check for 1 round).',
      desc: 'Survivors, engineers, and street brawlers of the Undercity of Zaun who replaced lost limbs—or upgraded healthy ones—with Hextech actuators, pressurized Chemtech valves, and glowing synth-glass conduits.',
      legend: 'From Viktor’s Glorious Evolution clinics to the Firelight hover-garages, Zaunites refuse to let flesh limit what ingenuity can survive.'
    },
    {
      id: 'r7',
      name: 'Freljordian Troll',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Strength, +2 Constitution, -1 Charisma',
      traits: 'Frost Troll Regeneration (as a bonus action once per short rest, regain 1d8 + CON modifier HP). Ice-Tusk Bite (natural 1d6 piercing attack). Brutal Clubmaster (advantage on Strength checks to shove, break doors, or smash structures).',
      desc: 'Towering, blue-hided brutes of the northern frostlands who thrive on raw meat, raucous brawls, and territorial pride. Cleverer than outsiders assume, especially since Trundle united the northern tribes under his True Ice club.',
      legend: 'Every troll warband remembers how Trundle outwitted the old Ice Witch Lissandra and claimed Boneshiver to crown himself Troll King.'
    },
    {
      id: 'r8',
      name: 'Minotaur',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Strength, +1 Constitution',
      traits: 'Horns of the Reckoner (natural 1d6 piercing horn attack; moving 20ft straight toward a target lets you attempt a free shove prone). Unbreakable Charge (advantage on saves against being frightened or forcibly moved). Labyrinthine Instinct (never get lost underground or in city alleys).',
      desc: 'Horned warriors hailing from the Great Barrier mountains and Noxian borderlands. Many were once forced into the Reckoning pits of Noxus, emerging as unstoppable champions or fierce oath-sworn liberators.',
      legend: 'Alistar the Minotaur shattered the iron gates of the Noxian arena and swore never to let another proud clan wear shackles.'
    },
    {
      id: 'r9',
      name: 'Shadow Isles Revenant (Undead)',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Constitution, +1 Wisdom or Charisma',
      traits: 'Touched by the Black Mist (resistance to necrotic and poison damage; no need to breathe, eat, or sleep). Spectral Phase (once per short rest, move through solid creatures or 5ft of thin wall until end of turn). Soul Lantern Sight (darkvision 120ft, see invisible spirits).',
      desc: 'Souls bound between life and death by the Ruination of the Blessed Isles. While most wraiths succumb to torment, rare revenants retain their conscience and wander Runeterra seeking redemption, vengeance, or escape from the Harrowing.',
      legend: 'Yorick Mori still walks the ruined shores of Helia with the Waters of Life around his neck, raising the dead only to end the Mist forever.'
    },
    {
      id: 'r10',
      name: 'Marai (Tide-Vastaya)',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Wisdom, +1 Charisma',
      traits: 'Amphibious Tidecaller (swim speed 40ft, breathe air and water effortlessly). Abyssal Sight (darkvision 90ft even in murky ocean depths). Ebb and Flow (once per long rest, surge soothing seawater to heal an ally for 1d6 + WIS HP within 30ft).',
      desc: 'Oceanic Vastaya dwelling in glowing coral citadels west of Mount Targon. Guardians of the Moonstone light that keeps terrifying Void-abyssal horrors at bay beneath the waves.',
      legend: 'Nami the Tidecaller braved the dry surface world alone to secure a Moonstone from the Aspect of the Moon for her endangered tribe.'
    },
    {
      id: 'r11',
      name: 'Targonian (Solari / Lunari)',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Wisdom or Strength, +1 Charisma',
      traits: 'Mountain Climber (acclimated to extreme altitude; climbing costs no extra movement). Sun or Moon Blessing (choose Solari Flare for radiant resistance + light burst, or Lunari Veil for darkvision 60ft + advantage on Stealth in dim light). Celestial Resolve (advantage on saves vs fear).',
      desc: 'Devout, hardened highland tribes living along the sheer slopes of Mount Targon. Divided between the golden sun-warriors of the Solari and the silver moon-mystics of the Lunari, all look upward toward the starlit summit.',
      legend: 'Only one climber in a thousand reaches the Peak of Targon alive—and those chosen return as living vessels of the Celestial Aspects.'
    },
    {
      id: 'r12',
      name: 'Buhru Sea-Kin (Serpent Isles)',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Strength, +1 Wisdom',
      traits: 'Trial of Nagakabouros (advantage on checks to resist grapple, paralysis, or stillness effects). Kraken-Hunter Sea Legs (advantage on Acrobatics and Athletics aboard ships or in surging water). Salt-Blooded (resistance to cold water and storm exhaustion).',
      desc: 'Proud, tattooed islanders of the Serpent Isles surrounding Bilgewater, devotees of the Bearded Lady Nagakabouros. They despise stagnation and fear neither Harrowing mists nor giant sea serpents.',
      legend: 'Truth Bearer Illaoi once broke a Harrowing incursion at the Slaughter Docks single-handedly by summoning the golden spirit tentacles of her goddess.'
    },
    {
      id: 'r13',
      name: 'Ixtali Elemental-Born',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Intelligence, +1 Dexterity',
      traits: 'Axiomata Attunement (sense shifts in earth, water, fire, and air within 60ft). Jungle Canopy Stride (ignore non-magical dense foliage difficult terrain). Elemental Spark (know one elemental cantrip: stone shard, flame flick, gust, or water whip).',
      desc: 'Arcane aristocrats and jungle scouts raised within the hidden arcology of Ixaocan deep in the eastern rainforests. Masters of elemental axioms who remember a Runeterra before the Rune Wars.',
      legend: 'Empress-aspirant Qiyana claims the jungle itself bends before the Yun Tal masters of the Axiomata.'
    },
    {
      id: 'r14',
      name: 'Void-Touched Survivor',
      size: 'Medium',
      speed: 30,
      abilityBonuses: '+2 Dexterity, +1 Constitution',
      traits: 'Symbiotic Carapace (unarmored AC equals 12 + DEX modifier). Void-Seeker Sight (darkvision 120ft and sense Voidborn within 120ft). Icathian Surge (once per short rest, fire a crackling plasma bolt dealing 1d8 force damage, range 60ft).',
      desc: 'Rare mortals from Icathia or Shurima’s borderlands who survived contact with the Abyssal Void—either bonded to a living Void carapace or permanently altered by purple rift energy they now turn against the Void itself.',
      legend: 'Kai’Sa, Daughter of the Void, survived a decade in the subterranean tunnels of Shurima by wearing a living Void skin as armor.'
    }
  ] as Race[],

  classes: [
    {
      id: 'c1',
      name: 'Hextech Artificer',
      castingType: 'Hybrid',
      hitDie: 'd8',
      primaryAbility: 'Intelligence',
      savingThrows: 'Constitution, Intelligence',
      features: 'Lvl 1: Hextech Crystal Infusions. Lvl 2: Mercury Gadgetry & Turret Rig. Lvl 5: Overclocked Acceleration Gate. Lvl 9: Arcane Capacitor. Lvl 13: Masterwork Apex Device.',
      desc: 'Piltovan inventors and academy prodigies who harness refined Hex Crystals to power transforming hammers, plasma rifles, clockwork turrets, and arcane exosuits.',
      legend: 'Jayce Talis and Heimerdinger ushered Piltover into the Age of Progress by bridging raw magic with brass precision engineering.'
    },
    {
      id: 'c2',
      name: 'Chem-Baron Enforcer',
      castingType: 'Martial (no Mana)',
      hitDie: 'd10',
      primaryAbility: 'Strength',
      savingThrows: 'Strength, Constitution',
      features: 'Lvl 1: Chem-Tank Overdrive. Lvl 2: Shimmer Injector. Lvl 5: Extra Attack. Lvl 9: Corrosive Smash. Lvl 13: Sump Juggernaut.',
      desc: 'Cybernetically augmented bruisers and enforcers from the lanes of Zaun, wielding pressurized chem-gauntlets, scatter-cannons, and glowing Shimmer canisters.',
      legend: 'When a Chem-Baron wants a debt collected in the Promenade or the Sump, an armored Enforcer walks through the wall instead of knocking.'
    },
    {
      id: 'c3',
      name: 'Ionian Martial Artist',
      castingType: 'Martial (no Mana)',
      hitDie: 'd8',
      primaryAbility: 'Dexterity',
      savingThrows: 'Strength, Dexterity',
      features: 'Lvl 1: Wuju / Spirit Flow Strike. Lvl 2: Dragon’s Discipline. Lvl 5: Extra Attack & Deflect Projectiles. Lvl 9: Balance of the First Lands. Lvl 13: Meditative Transcendence.',
      desc: 'Disciplined warrior-monks and blade-dancers trained in the monasteries of Hirana, Kinkou, or the Wuju order, channeling inner spirit energy into blinding strikes.',
      legend: 'Master Yi and Lee Sin proved that a single centered spirit can stand against entire Noxian warhosts.'
    },
    {
      id: 'c4',
      name: 'Demacian Vanguard',
      castingType: 'Martial (no Mana)',
      hitDie: 'd10',
      primaryAbility: 'Strength',
      savingThrows: 'Strength, Constitution',
      features: 'Lvl 1: Petricite Shieldwall. Lvl 2: Demacian Justice Rally. Lvl 5: Extra Attack. Lvl 9: Courage of the Dauntless. Lvl 13: Unbreakable Banner.',
      desc: 'Noble-hearted heavy knights and elite Dauntless Vanguard soldiers clad in magic-absorbing Petricite steel, sworn to defend the realm with iron discipline.',
      legend: 'Garen Crownguard and Jarvan IV lead the Dauntless Vanguard from the front—never retreating an inch while an ally still stands.'
    },
    {
      id: 'c5',
      name: 'Noxian Warmason',
      castingType: 'Martial (no Mana)',
      hitDie: 'd10',
      primaryAbility: 'Strength',
      savingThrows: 'Strength, Intelligence',
      features: 'Lvl 1: Trifarian Tactics. Lvl 2: Siege Breaker Strike. Lvl 5: Extra Attack. Lvl 9: Battlefield Fortification. Lvl 13: Vision of Empire.',
      desc: 'Tactical conquerors, combat engineers, and Trifarian commanders who believe strength—Might, Vision, and Guile—is the sole measure of worth across Runeterra.',
      legend: 'Warmasons chart every borderland road years before the Noxian legions ever march across the horizon.'
    },
    {
      id: 'c6',
      name: 'Piltover Warden',
      castingType: 'Martial (no Mana)',
      hitDie: 'd10',
      primaryAbility: 'Dexterity',
      savingThrows: 'Dexterity, Intelligence',
      features: 'Lvl 1: Hextech Carbine / Atlas Gauntlets. Lvl 2: Yordle Snap Trap & Investigation. Lvl 5: Extra Attack. Lvl 9: Headshot Precision. Lvl 13: Ace in the Hole.',
      desc: 'Sharp-eyed detectives, peacekeepers, and sharpshooters protecting the City of Progress with precision Hextech rifles, reinforced gauntlets, and ironclad instincts.',
      legend: 'Sheriff Caitlyn Kiramman and Enforcer Vi turned the tide against the Chem-Barons through unmatched grit and pinpoint marksmanship.'
    },
    {
      id: 'c7',
      name: 'Bilgewater Corsair',
      castingType: 'Martial (no Mana)',
      hitDie: 'd8',
      primaryAbility: 'Dexterity',
      savingThrows: 'Dexterity, Charisma',
      features: 'Lvl 1: Black-Powder Parrrley. Lvl 2: Powder Keg Sabotage. Lvl 5: Extra Attack. Lvl 9: Swashbuckler’s Luck. Lvl 13: Broadside Barrage.',
      desc: 'Daring sea-captains, bounty hunters, and smugglers of the Serpent Isles armed with flintlock pistols, curved cutlasses, and crates of explosive powder kegs.',
      legend: 'Captain Sarah Fortune toppled the Reaver King Gangplank in a single night of cannon fire across Bilgewater Bay.'
    },
    {
      id: 'c8',
      name: 'Shadow Assassin',
      castingType: 'Hybrid',
      hitDie: 'd8',
      primaryAbility: 'Dexterity',
      savingThrows: 'Dexterity, Charisma',
      features: 'Lvl 1: Living Shadow Step. Lvl 2: Razor Shuriken Ambush. Lvl 5: Extra Attack. Lvl 9: Death Mark. Lvl 13: Master of the Unseen Blade.',
      desc: 'Deadly acolytes of the Order of Shadow and Noxian Guild of Blades who vanish into living darkness to eliminate high-value targets before their guards blink.',
      legend: 'Zed broke the ancient Kinkou seals to master forbidden shadow arts—and forged an order feared from Ionia to Noxus.'
    },
    {
      id: 'c9',
      name: 'Arcane Mage',
      castingType: 'Mana-User',
      hitDie: 'd6',
      primaryAbility: 'Intelligence',
      savingThrows: 'Intelligence, Wisdom',
      features: 'Lvl 1: Rune Overload. Lvl 2: Leyline Flux. Lvl 6: Realm Warp Step. Lvl 10: Arcane Mastery. Lvl 14: World Rune Conduit.',
      desc: 'Scholars and prodigies wielding raw Runeterran magic—from Demacian light-weavers and Shuriman ascendant savants to wandering guardians of the World Runes.',
      legend: 'The Rune Mage Ryze has walked every continent of Runeterra for a millennium to lock away the relics that nearly shattered the world.'
    },
    {
      id: 'c10',
      name: 'Enchanter Support',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Charisma',
      savingThrows: 'Wisdom, Charisma',
      features: 'Lvl 1: Astral Blessing & Shield. Lvl 2: Song of Celerity. Lvl 6: Ardent Harmony. Lvl 10: Crescent Protection. Lvl 14: Starlight Wish.',
      desc: 'Radiant healers, wind-callers, and mystic musicians who empower allies with protective shields, celestial restoration, and battle-turning enchantments.',
      legend: 'From Soraka’s starlight sanctuaries to Janna’s purifying gale over Zaun, Enchanters keep hope alive in Runeterra’s darkest hours.'
    },
    {
      id: 'c11',
      name: 'Freljordian Shaman',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Wisdom',
      savingThrows: 'Constitution, Wisdom',
      features: 'Lvl 1: Spirit Walker Stances (Bear, Ram, Boar, Phoenix). Lvl 2: Hearth-Flame Blessing. Lvl 6: Blizzard Invocation. Lvl 10: Demigod Aspect. Lvl 14: Voice of the Wild.',
      desc: 'Spirit-walkers and frost-seers who commune with the primordial demigods of the Freljord—Volibear, Ornn, Anivia, and the Iron Boar.',
      legend: 'Udyr mastered the primal spirits of both Freljord and Ionia so the ancient wilds would never drown out mortal harmony.'
    },
    {
      id: 'c12',
      name: 'Crimson Hemomancer',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Constitution',
      savingThrows: 'Constitution, Charisma',
      features: 'Lvl 1: Transfusion Siphon. Lvl 2: Sanguine Pool. Lvl 6: Tides of Blood. Lvl 10: Crimson Pact. Lvl 14: Hemoplague.',
      desc: 'Aristocratic blood-mages of the Noxian Crimson Circle practicing ancient Darkin-derived arts to drain vitality from foes and mend their own flesh.',
      legend: 'Lord Vladimir has outlived emperors and eras alike inside his velvet-draped salons in the Immortal Bastion.'
    },
    {
      id: 'c13',
      name: 'Sentinel of Light',
      castingType: 'Hybrid',
      hitDie: 'd10',
      primaryAbility: 'Dexterity',
      savingThrows: 'Dexterity, Wisdom',
      features: 'Lvl 1: Relic Stone Sidearm. Lvl 2: Piercing Light. Lvl 5: Extra Attack. Lvl 9: Mist-Ward Aura. Lvl 13: Dawning Shadow.',
      desc: 'Ancient monster-hunters armed with radiant Relic Stone weapons crafted in the Blessed Isles to banish Black Mist wraiths, demons, and horrors.',
      legend: 'Lucian and Senna carried the Sentinel light across every storm-wracked port to confront the Ruined King.'
    },
    {
      id: 'c14',
      name: 'Targonian Aspect-Touched',
      castingType: 'Hybrid',
      hitDie: 'd10',
      primaryAbility: 'Charisma',
      savingThrows: 'Strength, Charisma',
      features: 'Lvl 1: Starforged Armament. Lvl 2: Zenith Leap. Lvl 5: Extra Attack. Lvl 9: Celestial Aegis. Lvl 13: Solar / Lunar Eclipse.',
      desc: 'Champions chosen by the celestial entities atop Mount Targon—channeling radiant sunfire, pale crescent blades, or the unbreakable spear of War.',
      legend: 'Even when the Aspect of War fell, the mortal soldier Atreus reignited the spear through sheer human defiance.'
    },
    {
      id: 'c15',
      name: 'Void Hunter',
      castingType: 'Martial (no Mana)',
      hitDie: 'd10',
      primaryAbility: 'Dexterity',
      savingThrows: 'Dexterity, Constitution',
      features: 'Lvl 1: Abyssal Tracker. Lvl 2: Void-Carapace Bolt. Lvl 5: Extra Attack. Lvl 9: Rift-Adaptation. Lvl 13: Icathian Rain.',
      desc: 'Grim desert rangers and rift-stalkers dedicated to hunting Voidlings, Xer’Sai burrowers, and reality-warping horrors before they consume Shurima.',
      legend: 'Kassadin descends into the darkest chasms of Icathia wielding a Nether Blade stolen from ancient Horok.'
    },
    {
      id: 'c16',
      name: 'Kinkou Ninja',
      castingType: 'Hybrid',
      hitDie: 'd8',
      primaryAbility: 'Wisdom',
      savingThrows: 'Dexterity, Wisdom',
      features: 'Lvl 1: Spirit Blade / Smoke Shroud. Lvl 2: Twilight Dash. Lvl 5: Extra Attack. Lvl 9: Stand United Ward. Lvl 13: Eye of Twilight.',
      desc: 'Masked keepers of balance walking between the Physical and Spirit Realms of Ionia, pruning excess chaos and defending sacred groves.',
      legend: 'Eye of Twilight Shen patrols both realms at once, striking down rogue demons and warlords with equal calm.'
    },
    {
      id: 'c17',
      name: 'Ixtali Elementalist',
      castingType: 'Mana-User',
      hitDie: 'd6',
      primaryAbility: 'Intelligence',
      savingThrows: 'Intelligence, Dexterity',
      features: 'Lvl 1: Elemental Axiom (Earth, River, Flame, Wind). Lvl 2: Terrashape Shift. Lvl 6: Ohmlatl Resonance. Lvl 10: Primal Surge. Lvl 14: Supreme Display of Talent.',
      desc: 'Scholars of Ixaocan’s Yun Tal caste who bend terrain, river currents, flame, and jungle stone into devastating geometric spells.',
      legend: 'For three thousand years, Ixtali elemental wards kept the entire rainforest hidden from foreign empires.'
    },
    {
      id: 'c18',
      name: 'Yordle Demolitionist',
      castingType: 'Hybrid',
      hitDie: 'd8',
      primaryAbility: 'Intelligence',
      savingThrows: 'Dexterity, Intelligence',
      features: 'Lvl 1: Hexplosive Satchel. Lvl 2: Bouncing Bomb. Lvl 5: Blast Jump. Lvl 9: Short Fuse Barrage. Lvl 13: Mega Inferno Bomb.',
      desc: 'Maniacal ordnance geniuses and cannon-toting daredevils who solve every locked door, siege tower, and monster problem with bigger Hexplosives.',
      legend: 'Ziggs and Tristana turned blasting powder into a fine art form—usually from a blast radius everyone else considers unwise.'
    },
    {
      id: 'c19',
      name: 'Noxian Reckoner',
      castingType: 'Martial (no Mana)',
      hitDie: 'd12',
      primaryAbility: 'Strength',
      savingThrows: 'Strength, Charisma',
      features: 'Lvl 1: Crowd Adoration. Lvl 2: Spinning Axes / Haymaker Grit. Lvl 5: Extra Attack. Lvl 9: Pit Champion’s Roar. Lvl 13: Show Stopper.',
      desc: 'Flamboyant gladiators and bare-knuckle pit bosses of the Noxian fighting rings who thrive on blood, spectacle, and roaring crowds.',
      legend: 'Sett rose from an outcast half-vastaya pit fighter to owning the entire underground arena.'
    },
    {
      id: 'c20',
      name: 'Freljordian Berserker',
      castingType: 'Martial (no Mana)',
      hitDie: 'd12',
      primaryAbility: 'Strength',
      savingThrows: 'Strength, Constitution',
      features: 'Lvl 1: Undying Rage. Lvl 2: Reckless Swing. Lvl 5: Extra Attack. Lvl 9: Ragnarok Unstoppable. Lvl 13: Glorious Death Defied.',
      desc: 'Fearless frost-raiders who charge headlong into blizzards and mammoth herds, growing stronger and more unstoppable the closer they come to death.',
      legend: 'Olaf the Lokfar raider seeks a glorious death in battle—only for fate to deny him by letting him win every fight.'
    },
    {
      id: 'c21',
      name: 'Buhru Tidecaller',
      castingType: 'Mana-User',
      hitDie: 'd10',
      primaryAbility: 'Wisdom',
      savingThrows: 'Strength, Wisdom',
      features: 'Lvl 1: Idol of Nagakabouros. Lvl 2: Test of Spirit. Lvl 6: Tentacle Smash. Lvl 10: Motion Eternal. Lvl 14: Leap of Faith.',
      desc: 'Priest-warriors of the Serpent Isles who wield massive golden totems and summon spectral ocean tentacles to test the worth of mortal souls.',
      legend: 'To the Buhru, standing still is the only sin—the storm rewards those who push forward.'
    },
    {
      id: 'c22',
      name: 'Petricite Mageseeker',
      castingType: 'Hybrid',
      hitDie: 'd10',
      primaryAbility: 'Intelligence',
      savingThrows: 'Intelligence, Wisdom',
      features: 'Lvl 1: Petricite Chains. Lvl 2: Spell-Siphon Absorb. Lvl 5: Extra Attack. Lvl 9: Counter-Arcana Shackles. Lvl 13: Hijack Spellcraft.',
      desc: 'Anti-magic investigators—or rebellious chain-breakers like Sylas—trained to detect hidden spellcasters, absorb ambient magic into Petricite, and turn enemy spells back against them.',
      legend: 'Petricite does not destroy magic; it stores it—a secret that shook Demacia to its marble foundations.'
    },
    {
      id: 'c23',
      name: 'Shuriman Sandweaver',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Intelligence',
      savingThrows: 'Constitution, Intelligence',
      features: 'Lvl 1: Arise! Sand Soldier. Lvl 2: Shifting Sands. Lvl 6: Stoneweaver Surf. Lvl 10: Sun-Disc Pillar. Lvl 14: Emperor’s Divide.',
      desc: 'Desert geomancers and imperial prodigies who command Shurima’s golden dunes, raising spectral sand soldiers and surfing across waves of sculpted rock.',
      legend: 'When Emperor Azir rose beneath the restored Sun Disc, an entire legion of golden sand awakened at his command.'
    },
    {
      id: 'c24',
      name: 'Zaun Chem-Alchemist',
      castingType: 'Hybrid',
      hitDie: 'd8',
      primaryAbility: 'Intelligence',
      savingThrows: 'Constitution, Intelligence',
      features: 'Lvl 1: Poison Trail Tank. Lvl 2: Mega Adhesive & Volatile Flask. Lvl 6: Insanity Potion. Lvl 10: Shimmer Mutation. Lvl 14: Apex Concoction.',
      desc: 'Brilliant, morally flexible bio-chemists of Zaun who brew reactive serums, corrosive clouds, and experimental Shimmer tonics in pressurized backpack vats.',
      legend: 'In the undercity laboratories of Zaun, every cure and every toxin is separated by a single drop.'
    },
    {
      id: 'c25',
      name: 'Chronomancer',
      castingType: 'Mana-User',
      hitDie: 'd6',
      primaryAbility: 'Intelligence',
      savingThrows: 'Intelligence, Wisdom',
      features: 'Lvl 1: Z-Drive / Time Bomb. Lvl 2: Rewind Seconds. Lvl 6: Parallel Convergence. Lvl 10: Time Warp Haste. Lvl 14: Chronoshift.',
      desc: 'Masters of fractured time—from Icathian tower sage Zilean to Zaunite street genius Ekko—who rewind fatal mistakes and freeze enemies in stasis.',
      legend: 'Ekko shattered a stolen Hextech crystal into a Zero-Drive so he could relive every second until his friends made it home.'
    },
    {
      id: 'c26',
      name: 'Black Mist Wraithbinder',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Charisma',
      savingThrows: 'Wisdom, Charisma',
      features: 'Lvl 1: Soul Lantern. Lvl 2: Dark Passage. Lvl 6: Mist Walkers. Lvl 10: Death Sentence Chain. Lvl 14: Sovereign of the Harrowing.',
      desc: 'Occultists, penitent shepherds, and chain-wardens who command wisps of the Shadow Isles’ Black Mist to trap souls or guide lost spirits.',
      legend: 'The Lantern of Thresh collects screams, while Yorick’s spade binds Mist Walkers to tear down the Ruined King.'
    },
    {
      id: 'c27',
      name: 'Card-Shark Duelist',
      castingType: 'Hybrid',
      hitDie: 'd8',
      primaryAbility: 'Charisma',
      savingThrows: 'Dexterity, Charisma',
      features: 'Lvl 1: Pick a Card (Blue Mana, Red Blast, Gold Stun). Lvl 2: Loaded Dice. Lvl 5: Extra Attack. Lvl 9: Stacked Deck. Lvl 13: Destiny Gate Teleport.',
      desc: 'Silver-tongued Bilgewater gamblers and arcane tricksters who infuse playing cards with elemental magic and vanish in a swirl of golden fate.',
      legend: 'Twisted Fate has never met a locked vault—or a Bilgewater card table—he couldn’t talk or teleport his way out of.'
    },
    {
      id: 'c28',
      name: 'Demacian Silverwing Knight',
      castingType: 'Martial (no Mana)',
      hitDie: 'd10',
      primaryAbility: 'Dexterity',
      savingThrows: 'Strength, Dexterity',
      features: 'Lvl 1: Bonded Silverwing / Valor Falcon. Lvl 2: Heightened Senses Scout. Lvl 5: Extra Attack. Lvl 9: Skystrike Dive. Lvl 13: Wings of Demacia.',
      desc: 'Elite aerial scouts and cavalry riders bonded with ferocious Demacian raptors and Silverwings, patrolling the mountain borders from above the clouds.',
      legend: 'Ranger-Knight Quinn and her azurite eagle Valor track Noxian warbands miles before they spot a single feather.'
    },
    {
      id: 'c29',
      name: 'Spirit Blossom Medium',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Wisdom',
      savingThrows: 'Wisdom, Charisma',
      features: 'Lvl 1: Spirit Tether. Lvl 2: Soul Unbound. Lvl 6: Blossom Ward. Lvl 10: Azakana Banishment. Lvl 14: Gatekeeper’s Judgment.',
      desc: 'Ionian mystics and masked demon-hunters who peer into the Spirit Realm to soothe restless ancestors and seal parasitic Azakana.',
      legend: 'Yone returned from death wearing the mask of an Azakana he defeated, hunting lesser demons across the First Lands.'
    },
    {
      id: 'c30',
      name: 'Darkin-Touched Slayer',
      castingType: 'Hybrid',
      hitDie: 'd12',
      primaryAbility: 'Strength',
      savingThrows: 'Strength, Constitution',
      features: 'Lvl 1: Living Weapon Bond. Lvl 2: Blood-Drinker Cleave. Lvl 5: Extra Attack. Lvl 9: Umbral Harvest. Lvl 13: World-Ender Form.',
      desc: 'Warriors who carry an ancient, whispering Darkin relic weapon—constantly battling its corrupting will in exchange for terrifying martial supremacy.',
      legend: 'Kayn wields the Darkin scythe Rhaast in an eternal contest of wills: either the shadow master conquers the blade, or the Darkin consumes him.'
    },
    {
      id: 'c31',
      name: 'Starlight Bard & Wandering Caretaker',
      castingType: 'Mana-User',
      hitDie: 'd8',
      primaryAbility: 'Charisma',
      savingThrows: 'Dexterity, Charisma',
      features: 'Lvl 1: Meeps & Cosmic Chimes. Lvl 2: Caretaker’s Shrine. Lvl 6: Magical Journey Portal. Lvl 10: Tempered Fate Stasis. Lvl 14: Symphony of the Cosmos.',
      desc: 'Cosmic nomads and musical emissaries who collect ancient chimes, open glowing tunnels through solid stone, and keep Runeterra’s celestial balance intact.',
      legend: 'Whenever a dangerous relic threatens mortal hands, three resonant horn-notes herald Bard’s silent arrival.'
    },
    {
      id: 'c32',
      name: 'Hearth-Forge Warden',
      castingType: 'Hybrid',
      hitDie: 'd12',
      primaryAbility: 'Constitution',
      savingThrows: 'Strength, Constitution',
      features: 'Lvl 1: Living Forge (craft upgrades in the field). Lvl 2: Bellows Breath. Lvl 5: Extra Attack. Lvl 9: Masterwork Relic Upgrade. Lvl 13: Call of the Forge God.',
      desc: 'Master blacksmith-knights inspired by Ornn of Hearth-Home, capable of hammering masterwork Runeterra armaments right beside a blazing campfire.',
      legend: 'Ornn forged the Howling Abyss bridge and the greatest artifacts of the Freljord—and values quiet craftsmanship above all praise.'
    }
  ] as ClassDefinition[],

  schools: [
    {
      id: 'sc1',
      name: 'Hextech (Piltover Academy)',
      location: 'Piltover Academy & Clan Ferros Laboratories',
      entryRequirements: 'Present a working clockwork schematic or stabilize a raw Hex Crystal fragment without triggering an arcane surge.',
      tuitionCost: '150 Gold Gears per term, or sponsorship from a Piltover Merchant House',
      pros: 'Ultra-reliable precision casting, access to Hextech crystal infusions, blueprints, and guild workshop facilities.',
      cons: 'Expensive crystal reagents; strict Piltover Council oversight on weaponized prototypes.',
      legendaryPath: 'Apex Hex-Architect — channel Tier-10 Hextech constructs and instantaneous Hexgate portals.',
      sport: 'Sky-Skiff Relay — high-altitude Hextech glider obstacle racing over the Sun Gates.',
      graduateJob: 'Academy Fellow, Hexgate Engineer, Clan Artificer',
      lockedSpell: 'HEXGATE SINGULARITY',
      desc: 'The crowning fusion of arcane crystal energy and Piltover mechanical precision—gleaming brass, cobalt lightning, and limitless progress.'
    },
    {
      id: 'sc2',
      name: 'Chemtech (Zaun Collegium)',
      location: 'Zaun Promenade & Sump Alchemical Vats',
      entryRequirements: 'Survive brewing a reactive alchemical tonic in the Gray without losing consciousness.',
      tuitionCost: '40 Gold Gears or a rare Sump bio-specimen',
      pros: 'Potent bio-enhancements, corrosive toxins, Shimmer catalysts, and resilient cybernetic upgrades.',
      cons: 'Volatile side effects; despised by high-society Piltover nobles.',
      legendaryPath: 'Glorious Evolutionist — transcend mortal frailty with perfected Chemtech synthesis.',
      sport: 'Sump Hover-Derby — full-contact hoverboard sprint through Zaun’s glowing chemical pipes.',
      graduateJob: 'Chem-Alchemist, Augments Surgeon, Baron Enforcer',
      lockedSpell: 'SHIMMER OVERDRIVE PROTOCOL',
      desc: 'Forbidden alchemy, glowing emerald reactors, and desperate brilliance forged in the neon smog beneath Piltover.'
    },
    {
      id: 'sc3',
      name: 'Elemental / Ixtali (The Axiomata)',
      location: 'Ixaocan Arcology, Deep Eastern Jungles of Ixtal',
      entryRequirements: 'Pass the Vidalion elemental aptitude trial before the Yun Tal masters.',
      tuitionCost: 'Oath of secrecy protecting Ixtal’s hidden borders',
      pros: 'Absolute mathematical mastery over earth, water, flame, and wind without relying on external tools.',
      cons: 'Strict caste hierarchy; outsiders are rarely permitted to leave Ixaocan with Yun Tal secrets.',
      legendaryPath: 'Grand Axiom Sovereign — reshape entire battlefields, rivers, and stone fortresses at will.',
      sport: 'Axiom Duels — ritualized elemental sparring atop shifting jade platforms.',
      graduateJob: 'Yun Tal Elementalist, Jungle Sentinel, Arcane Cartographer',
      lockedSpell: 'SUPREME DISPLAY OF TALENT',
      desc: 'The oldest organized elemental science in Runeterra, treating fire, rock, river, and sky as exact geometric truths.'
    },
    {
      id: 'sc4',
      name: 'Spirit / Ionian (Placidium & Kinkou)',
      location: 'Placidium of Navori & Hirana Monastery, Ionia',
      entryRequirements: 'Meditate beneath a Spirit Blossom tree for three nights until the First Lands answer.',
      tuitionCost: 'Service to the balance of the Spirit and Physical Realms',
      pros: 'Harmonious mana recovery, barrier wards, spirit dashes, and immunity to spiritual corruption.',
      cons: 'Demands discipline and emotional balance; reckless aggression disrupts Ionian channels.',
      legendaryPath: 'Enlightened Avatar — merge mortal form with the ancient soul of Ionia.',
      sport: 'Blossom Blade-Dance — synchronized martial choreography over rushing temple streams.',
      graduateJob: 'Kinkou Warden, Spirit Healer, Monastery Master',
      lockedSpell: 'MANTRA OF TRANSCENDENCE',
      desc: 'Living magic drawn from the harmony between mortal souls and the breathing spirit-forests of the First Lands.'
    },
    {
      id: 'sc5',
      name: 'Celestial / Targonian (Solari & Lunari)',
      location: 'Mount Targon High Sanctums & Starlit Peak',
      entryRequirements: 'Endure the Sun-Trial or Moon-Vigil along the frigid cliffs of Mount Targon.',
      tuitionCost: 'Lifelong devotion to the Stars, Sun, or Moon',
      pros: 'Unmatched radiant healing, starlight barriers, cosmic divination, and Aspect-blessed strikes.',
      cons: 'Bitter schism between Solari and Lunari orders; intense celestial expectations.',
      legendaryPath: 'Chosen of the Stars — call down starfire and cosmic stasis directly from the firmament.',
      sport: 'Cliffside Ascent — ropeless speed-climbing up Targon’s sheer silver faces.',
      graduateJob: 'Solari Dawn-Guard, Lunari Seer, Starlight Emissary',
      lockedSpell: 'SOLAR FLARE CATACLYSM',
      desc: 'Radiant power channeled from the sun, silver moon, and ancient constellations watching over Runeterra from beyond the sky.'
    },
    {
      id: 'sc6',
      name: 'Hemomancy / Noxian (The Crimson Circle)',
      location: 'The Immortal Bastion, Noxus Prime',
      entryRequirements: 'Offer a vial of blood and survive the Crimson Salon initiation.',
      tuitionCost: '100 Noxian Marks and sworn utility to Noxian ambition',
      pros: 'Self-sustaining life drain, crimson shielding, vitality amplification, and Darkin-rooted endurance.',
      cons: 'Viewed with terror outside Noxus; high risk of losing empathy to eternal hunger.',
      legendaryPath: 'Sanguine Sovereign — command oceans of vital essence and defy mortal aging.',
      sport: 'The Reckoning — aristocratic blood-duels in Noxus Prime’s obsidian arenas.',
      graduateJob: 'Crimson Aristocrat, Imperial War-Mage, Black Rose Envoy',
      lockedSpell: 'HEMOPLAGUE DOMINION',
      desc: 'Ancient blood-magic refined by Vladimir and the Noxian elite, bending the crimson river of life itself.'
    },
    {
      id: 'sc7',
      name: 'Shadow / Black Mist (Shadow Isles & Order of Shadow)',
      location: 'Ruined Helia & Forbidden Ionian Shadow Temples',
      entryRequirements: 'Walk willingly into a veil of living shadow or Black Mist without breaking.',
      tuitionCost: 'A fragment of memory or sworn allegiance to the Shadow',
      pros: 'Unrivaled stealth, shadow clones, necrotic burst, and soul-trapping control.',
      cons: 'Relentless pursuit by the Sentinels of Light; constant temptation of the Ruination.',
      legendaryPath: 'Master of the Unseen Mist — command legions of living shadows and spectral wraiths.',
      sport: 'Wraith-Tag — silent midnight infiltration trials across haunted rooftops.',
      graduateJob: 'Shadow Assassin, Soul Shepherd, Mist Investigator',
      lockedSpell: 'HARROWING OF THE RUINED KING',
      desc: 'Forbidden arts of living shadow and spectral Black Mist—lethal, haunting, and feared on every shore.'
    },
    {
      id: 'sc8',
      name: 'Void (Icathian Rift Conclave)',
      location: 'Sunken Ruins of Icathia, Southern Shurima',
      entryRequirements: 'Survive direct exposure to a purple Void Rift without losing your sanity.',
      tuitionCost: 'Permanent physical or psychic mutation',
      pros: 'Reality-tearing plasma, disintegration rays, silence fields, and rift-walk teleportation.',
      cons: 'Attracts Voidborn predators; universally outlawed by civilized nations.',
      legendaryPath: 'Rift-Walker Ascendant — slice open pocket dimensions and unmake enemy magic.',
      sport: 'Rift-Dash — high-stakes survival runs through collapsing Shuriman sinkholes.',
      graduateJob: 'Void Hunter, Rift Cartographer, Forbidden Scholar',
      lockedSpell: 'LIFE FORM DISINTEGRATION RAY',
      desc: 'Dangerous, purple-violet cosmic disintegration tapped from the hungry abyss beyond reality—wielded by scholars mad or brave enough to fight the Void with fire.'
    },
    {
      id: 'sc9',
      name: 'Petricite / Anti-Magic (Demacian Order)',
      location: 'Great City of Demacia & Fossbarrow Vaults',
      entryRequirements: 'Demonstrate iron mental discipline and resistance to arcane compulsion.',
      tuitionCost: '50 Gold Gears or service in the Demacian Guard',
      pros: 'Absorbs hostile spells, breaks enchantments, empowers Petricite armor, and shields allies from mages.',
      cons: 'Limited raw elemental offense unless storing stolen enemy magic.',
      legendaryPath: 'Colossus Awakening — channel stored Petricite power like Galio to nullify armies of mages.',
      sport: 'Tourney of the Silver Shield — armored jousting and counter-spell drills.',
      graduateJob: 'Mageseeker Warden, Petricite Smith, Dauntless Protector',
      lockedSpell: 'HERO’S ENTRANCE AEGIS',
      desc: 'Forged from fossilized magical whitewood, Demacia’s Petricite arts absorb, dampen, and redirect arcane blasts.'
    },
    {
      id: 'sc10',
      name: 'Rune Magic (Order of the World Runes)',
      location: 'Hidden Vaults beneath Demacia & Ancient Leyline Shrines',
      entryRequirements: 'Prove incorruptible willpower when standing near an unsealed Rune fragment.',
      tuitionCost: 'No gold—only eternal vigilance against arcane catastrophe',
      pros: 'Pure arcane overload, mass teleportation, spell-flux combos, and universal magical literacy.',
      cons: 'Every tyrant and sorcerer in Runeterra covets your scrolls.',
      legendaryPath: 'Keeper of the World Runes — wield creation-era sigils without shattering the realm.',
      sport: 'Sigil Chess — rapid-fire arcane glyph duels testing speed and foresight.',
      graduateJob: 'Wandering Rune-Keeper, Leyline Archivist, Arcane Advisor',
      lockedSpell: 'REALM WARP CATACLYSM',
      desc: 'The primordial language of creation that shaped Runeterra—pure blue-violet sigils of terrifying speed and power.'
    }
  ] as School[],

  spells: spellsData,

  weapons: weaponsData,
  potions: potionsData,
  items: itemsData,
  books: [] as WorldBook[],

  jobs: jobsData,
  monsters: monstersData,
  lore: loreData,
  religions: religionsData
};
