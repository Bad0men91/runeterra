const fs = require('fs');
const loreContent = `import { LoreEntry } from '../types';

export const loreData: LoreEntry[] = [
  { 
    id: 'l1', 
    title: 'The Shape of Dragorthia', 
    category: 'Location', 
    content: 'Dragorthia is a continent of stark contrasts, shaped by primordial magic and ancient cataclysms. The glacier mountains dominate the northern frostlands, forming an impenetrable frozen wall where only the hardiest survive. Dune seas roll across the south, hiding forgotten tombs and ruined cities beneath shifting sands. Towering canopy jungles span the east, teeming with exotic flora, venomous creatures, and hidden enclaves of ancient elves. The ancient Ashfall volcano ridges divide the west, a constant reminder of the dragons that once ruled the skies. Beneath all these surface lands lie thousands of miles of interconnecting Deepdelver dungeon vaults—a subterranean world built by a lost civilization, now home to horrors and treasures alike.' 
  },
  { 
    id: 'l2', 
    title: 'The Ashfall Wars & The Forty Days', 
    category: 'History', 
    content: 'Two centuries ago, the sky turned to ash for forty days when ancient dragons clashed over the central volcanic ridge in a conflict known as the Ashfall Wars. The sheer magnitude of their elemental fury blackened the sun, causing worldwide crop failures and plunging empires into chaos. Out of the smoke walked the Ashkin, mortals transformed by the draconic fallout, marked by soot-grey skin and eyes like banked coals. The wars shattered old empires, leading to the rise of new factions like Titania and Harthmire. Even today, the Ashfall ridges remain a perilous zone, haunted by the restless spirits of fallen dragons and the ash-crazed cults that worship them.' 
  },
  { 
    id: 'l3', 
    title: 'The Six Sixes: Gods of Dragorthia', 
    category: 'Faction', 
    content: 'The pantheon consists of Six Gods, known as the Six Sixes. Karush, the God of Luck, Dice, and Rat-Kin gamblers, favors those who take bold risks. Vuur, the God of Chaos, Fire, and War, is worshipped by bloodthirsty warlords and those who seek strength through destruction. Esha, Goddess of Passion, Song, and Beauty, inspires bards and lovers alike. Ruushir, God of Discipline, Order, and Ironward Knights, commands unyielding obedience and justice. Grim-Hook, God of Goblinkin Scrap and Tinkering, blesses the chaotic ingenuity of inventors and scavengers. Amu, Goddess of Peace, Mercy, and Still Waters, offers solace to the broken and oppressed. These gods do not merely watch from afar; they actively intervene, granting boons to their most devoted followers and cursing those who defy their tenets.' 
  },
  { 
    id: 'l4', 
    title: 'Dragons & Wyrm Sovereigns', 
    category: 'History', 
    content: 'Dragons soar the skies over every Dragorthian biome, though their numbers are vastly diminished since the Ashfall Wars. The greatest among them are the Wyrm Sovereigns—ancient dragons of immense power and intellect who rule entire mountain ranges or hidden valleys. Some claim mountain peaks as landlords, demanding gold and sacrifices as tribute from the towns below. Others walk disguised among mortals, shaping politics, manipulating empires, or seeking arcane knowledge. Wyrmspoken mages, those who have struck bargains with these ancient beings, wield formidable elemental magic but are often bound by terrible pacts that demand a heavy price.' 
  },
  { 
    id: 'l5', 
    title: 'The Imperial Legion of Titania', 
    category: 'Faction', 
    content: 'Titania is a glittering imperial power built on cedi currency, disciplined legion platoons, and the prestige of the Crown Arcanum tower academy. Titania views itself as the sole bastion of order in a chaotic world. Their legions are highly organized, employing battle-mages and heavily armored infantry to expand their borders and enforce their laws. Despite its gleaming facade, Titania is plagued by political corruption, secret societies, and the constant threat of rebellion from conquered territories. The Emperor\'s word is absolute, but the true power often lies in the hands of the wealthy merchant lords and the archmages of the Arcanum.' 
  },
  { 
    id: 'l6', 
    title: 'The Harthmire Merchant Federation', 
    category: 'Faction', 
    content: 'The Harthmire Merchant Federation dominates the central trade roads of Dragorthia. Relying on gold coins, heavily armed caravan escorts, and ruthless mercenary contracts, Harthmire is a plutocracy where wealth equals power. They maintain strict neutrality in imperial wars, selling weapons and supplies to all sides. The Federation\'s capital is a sprawling metropolis of bazaars, banks, and guildhalls, where everything is for sale—from ancient artifacts to illegal spellbooks. Behind the scenes, the merchant princes engage in cutthroat politics, assassinations, and economic sabotage to secure monopolies and destroy their rivals.' 
  },
  { 
    id: 'l7', 
    title: 'The Five Magic Academies', 
    category: 'Location', 
    content: 'Dragorthia\'s premier magical institutions hold immense political and arcane power. The Ember Conservatory focuses on volatile elemental evocation, built directly into the side of a dormant volcano. The Still Archive, a monastery of patient abjuration, is dedicated to warding against extraplanar threats. The Verdant Circle, hidden deep within the canopy jungles, teaches the ancient arts of living nature magic and druidic lore. The Hollow Choir, located in a vast cathedral-crypt, explores the dark arts of necromancy and spirit communication. Finally, the Crown Arcanum in Titania teaches universal archmagic, accepting only the wealthiest and most talented students.' 
  },
  { 
    id: 'l8', 
    title: 'Deepdelver Dungeon Vaults', 
    category: 'Location', 
    content: 'The Deepdelver Dungeon Vaults are a vast network of subterranean tunnels and chambers carved by an ancient, lost civilization of dwarf engineers centuries ago. They span the entire continent, housing lost royal treasuries, ancient magical constructs, and chitinous horrors that dwell in the deep dark. Adventurers flock to these vaults seeking fame and fortune, but the mortality rate is staggeringly high. Foreman Hask, a legendary explorer, mapped forty miles alone after losing his entire crew to a nest of hook-spiders. The vaults are not merely ruins; they are a living, breathing ecosystem of monsters, traps, and forgotten magic.' 
  },
  { 
    id: 'l9', 
    title: 'The Borderland Warbands', 
    category: 'Faction', 
    content: 'In the contested valleys between the major empires, the Borderland Warbands rule supreme. Composed primarily of Wargborn, Orcs, and exiled outcasts, these warbands are fiercely independent and honor the God of Chaos, Vuur. Led by the fearsome Chieftain Ruk Bloodhowl, they settle disputes through brutal arena duels rather than diplomacy. They are not mindless savages, however; they have a complex honor code and a deep respect for strength and survival. The warbands frequently raid merchant caravans and border towns, making them a constant thorn in the side of Titania and Harthmire.' 
  },
  { 
    id: 'l10', 
    title: 'Rat-Kin Warrens & Karush\'s Shrine', 
    category: 'Location', 
    content: 'Underneath every major Dragorthian city lies a sprawling, labyrinthine Rat-Kin warren. These dark tunnels are home to thieves, smugglers, and those who have fallen through the cracks of society. At the heart of each warren lies a shrine to Karush, the God of Luck and Dice. These shrines are chaotic places, overflowing with silver coins, loaded dice, and the desperate prayers of gamblers. The Rat-Kin are masters of information gathering, and their warrens serve as the ultimate black market. It is said that if you have enough gold and are willing to risk everything on a roll of the dice, the Rat-Kin can get you anything you desire.' 
  },
  {
    id: 'l11',
    title: 'The Crimson Brood (Vampires)',
    category: 'Creature',
    content: 'Vampires in Dragorthia are not solitary stalkers but organized noble houses known collectively as the Crimson Brood. Originating from the cursed city of Nighthollow, these undead aristocrats view themselves as the rightful rulers of the night. They do not merely feed on blood; they demand it as taxation from the mortal serfs who live on their lands. The Brood is divided into several warring factions, each practicing a different form of blood magic. They are immune to aging and disease but are fiercely territorial, often employing thralls, werewolves, and necromancers to fight their proxy wars. Their greatest weakness isn\\'t sunlight, but rather holy silver blessed by the clerics of Amu.'
  },
  {
    id: 'l12',
    title: 'Goblin Tinkers and the Scrap Hordes',
    category: 'Faction',
    content: 'Far from the mindless fodder found in other realms, Dragorthian Goblins are obsessive inventors and manic engineers. Worshipping Grim-Hook, they build ramshackle steam-mechs, volatile explosive devices, and rusted airships out of scavenged parts. Their scrap-cities are chaotic, soot-stained marvels of haphazard engineering that somehow function despite all laws of physics. A goblin horde is less a disciplined army and more a rolling wave of experimental artillery, unpredictable and highly dangerous. They are often hired as mercenaries by those desperate or crazy enough to employ them, though collateral damage is always guaranteed.'
  },
  {
    id: 'l13',
    title: 'The Lycanthrope Tribes (Werewolves)',
    category: 'Creature',
    content: 'The deep forests and frozen taigas are home to the Lycanthrope Tribes, humans afflicted by the Curse of the Moon. Unlike the solitary feral beasts of legend, these werewolves have formed tight-knit packs with complex social structures and shamanistic traditions. They worship the primal spirits of the hunt and fiercely defend their territories from loggers, miners, and the expanding empires. Some packs have learned to control their transformations, serving as elite scouts and shock troops for the Borderland Warbands, while others embrace the beast entirely, hunting any traveler foolish enough to enter their woods after dark.'
  },
  {
    id: 'l14',
    title: 'The Blacktide Corsairs (Pirates)',
    category: 'Faction',
    content: 'The southern coasts and island chains are terrorized by the Blacktide Corsairs, a massive armada of pirates, smugglers, and rogue naval officers. Sailing on ships enchanted with wind-magic and armed with goblin-made cannons, the Corsairs answer only to the Pirate King of Blacktide Haven. They do not just raid merchant galleons; they run illegal arcana smuggling rings, slave markets, and a highly lucrative monster-hunting enterprise. The Pirate King maintains his rule through ruthless cunning and a pact with a leviathan of the deep, ensuring that no imperial navy can ever successfully siege his stronghold.'
  },
  {
    id: 'l15',
    title: 'Cult of the Void-Eater',
    category: 'Cult',
    content: 'An ancient, apocalyptic cult that predates the Ashfall Wars. The Cult of the Void-Eater believes that the material world is an aberration and seeks to summon an extraplanar entity known only as the Devourer. They operate in the shadows, infiltrating governments, magic academies, and merchant guilds. Their members practice forbidden void magic, drawing power from the spaces between the stars, which slowly drives them mad. The Inquisition of Titania considers them the greatest threat to the realm, executing any suspected cultist without trial.'
  },
  {
    id: 'l16',
    title: 'Heroes of the First Age: Kaelen & Morwen',
    category: 'History',
    content: 'Before the empires arose, during the era of chaos known as the First Age, two figures stood against the darkness: Kaelen the Sun-Touched, a paladin wielding a blade forged from a fallen star, and Morwen the Shadow-Weaver, an elven rogue who could step between heartbeats. Together, they defeated the necromancer king of Oakhaven and sealed the Hellgate of the Northern Wastes. Their legendary weapons are said to still exist, hidden deep within the Deepdelver Vaults, waiting for heroes worthy enough to wield them against the coming twilight.'
  }
];
`;

fs.writeFileSync('src/data/loreData.ts', loreContent);
console.log('loreData.ts updated');
