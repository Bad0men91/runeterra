import { Villain } from '../types';

export const VILLAINS_PART_1: Villain[] = [
  {
    id: 'villain_mordekaiser',
    name: 'Mordekaiser',
    epithet: 'The Iron Revenant',
    region: 'Noxus',
    faction: 'Empire of Mitna Rachnun',
    archetype: 'Undead Warlord',
    threatTier: 'World-Ender',
    alignment: 'Lawful Evil',
    cr: 'CR 24',
    hp: 460,
    ac: 22,
    speed: '30 ft. (Unstoppable Stride)',
    stats: { str: 26, dex: 10, con: 26, int: 22, wis: 18, cha: 24 },
    resistances: 'Immune to necrotic, poison, psychic, charmed, frightened, exhaustion; Resistant to non-magical bludgeoning, piercing, and slashing',
    weaknesses: 'Relic anchors binding his iron armor to the mortal realm; disrupting the Ochnun necromantic wards weakens his tether',
    lair: 'Mitna Rachnun (The Death Realm) & The Immortal Bastion Vaults',
    quote: 'Destiny. Domination. Deceit.',
    summary: 'An ancient warlord slain twice and reborn thrice, forging an empire of enslaved souls in the afterlife to conquer Runeterra anew.',
    backstory:
      'Long before Noxus rose, the brutal conqueror Sahn-Uzal bathed the northern wildlands in blood, convinced that the Hall of Bones awaited him in glory. When death finally claimed him, he found neither feasting halls nor gods—only a gray wasteland of fading spirits dissolving into nothingness. Enraged by the lie, Sahn-Uzal refused to fade. Through sheer iron will, he learned the forbidden tongue of the dead, Ochnun, and whispered across the veil to mortal sorcerers who raised him into a towering suit of dark iron armor.\n\nReborn as Mordekaiser, he erected the Immortal Bastion and slaughtered empires, binding the souls of his victims into the very mortar of his afterlife citadel, Mitna Rachnun. Even when the Black Rose betrayed him and severed his anchor to the living world, it was precisely as he planned—his death merely sent him home to finish forging his legion of ironbound spirits. Now his return looms beneath the streets of Noxus.',
    motivesAndSchemes:
      'Mordekaiser seeks total dominion over both the living and the dead. His agents and coerced cultists scour Runeterra for his hidden skull and iron relics to reopen the rift beneath the Immortal Bastion so his spectral legions can march across Valoran.',
    alliesAndRivals:
      'Rivals: LeBlanc & The Black Rose (who orchestrated his downfall and live in terror of his return), Swain, Veigar (his former tortured captive). Thralls: Bound Ochnun Revenants and Death-Realm Soulforged.',
    powersSummary:
      'Master of Ochnun soul-necromancy and unstoppable juggernaut combat. Wields the massive spectral mace Nightfall, feeds on raw spirit essence to forge indestructible shields, and drags targets bodily into his personal Death Realm.',
    abilities: [
      {
        id: 'mord_p',
        slot: 'Passive',
        name: 'Darkness Rise',
        type: 'Necromantic Aura',
        mechanics: 'After 3 hits or spells, 15 ft. aura deals 3d8 necrotic damage at start of enemy turns; +10 ft. speed.',
        description: 'Swirling shards of iron and screaming soul-fire orbit Mordekaiser, shredding nearby mortals while fueling his relentless march.'
      },
      {
        id: 'mord_q',
        slot: 'Q',
        name: 'Obliterate',
        type: 'Heavy Necrotic Strike',
        mechanics: '15 ft. line, DC 21 DEX save or 6d10 bludgeoning + 4d8 necrotic (bonus +4d8 if hitting an isolated single target).',
        description: 'Mordekaiser slams Nightfall into the earth with cataclysmic force, crushing armor and bone alike—especially devastating to foes caught alone.'
      },
      {
        id: 'mord_w',
        slot: 'W',
        name: 'Indestructible',
        type: 'Soul Barrier',
        mechanics: 'Bonus action: converts 30% of damage dealt/taken into up to 80 Temp HP, or consumes the shield to heal half.',
        description: 'Stolen vitality hardens into spectral plates across his iron chassis, allowing him to shrug off barrages that would fell siege titans.'
      },
      {
        id: 'mord_e',
        slot: 'E',
        name: 'Death’s Grasp',
        type: 'Spectral Control',
        mechanics: '30 ft. line, DC 21 STR save or pulled 20 ft. toward Mordekaiser and takes 4d10 necrotic damage.',
        description: 'A colossal clawed hand of blackened spirit-iron erupts from the ground, dragging fleeing heroes straight into reach of Nightfall.'
      },
      {
        id: 'mord_r',
        slot: 'R (Ultimate)',
        name: 'Realm of Death',
        type: 'Planar Banishment',
        mechanics: 'Recharge 5–6. Target within 40 ft. makes DC 22 CHA save or is banished with Mordekaiser to Mitna Rachnun for 3 rounds; Mordekaiser steals 10% of their stats.',
        description: 'Reality fractures into green ash as Mordekaiser drags a single champion into his private Death Realm for an inescapable duel to the death.'
      },
      {
        id: 'mord_lair',
        slot: 'Lair Action',
        name: 'Bricks of the Bastion',
        type: 'Necromantic Lair',
        mechanics: 'Initiative 20: Summons 2 Ironbound Revenants (AC 16, HP 45) or forces DC 19 WIS save vs. frightened.',
        description: 'The walls of Mitna Rachnun groan as bound souls claw outward to grasp trespassers.'
      }
    ],
    signatureItems: ['Nightfall (Soul-Forged Mace)', 'Ochnun Grimoire Fragments', 'Iron Revenant Plate'],
    lootDrops: ['Shard of Nightfall (Legendary Weapon Core)', 'Ochnun Soul-Cipher', '3,500 Gold Gears in Ancient Noxian Bullion'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_aatrox',
    name: 'Aatrox',
    epithet: 'The Darkin Blade',
    region: 'Shurima',
    faction: 'The Darkin',
    archetype: 'World-Ender Darkin',
    threatTier: 'World-Ender',
    alignment: 'Chaotic Evil',
    cr: 'CR 23',
    hp: 430,
    ac: 21,
    speed: '40 ft., Fly 60 ft. (World Ender)',
    stats: { str: 28, dex: 16, con: 24, int: 16, wis: 15, cha: 22 },
    resistances: 'Immune to necrotic, frightened, charmed; Resistant to fire, cold, and non-magical weapon damage',
    weaknesses: 'Starving him of fresh flesh/blood decays his stolen host vessel; celestial Targonian magic disrupts Darkin bloodcraft',
    lair: 'Blood-Soaked Battlefields of Valoran & Shuriman Ruin Valleys',
    quote: 'I am not a king, I am not a god, I am... worse.',
    summary: 'A once-noble Shuriman Ascended corrupted by the Void and imprisoned inside his own greatsword, bent on ending all existence to find oblivion.',
    backstory:
      'In the golden age of Shurima, Aatrox was among the noblest of the Sunborn Ascended—winged god-warriors who stood against the horrors of Icathia. Though he helped seal the Void rifts, the war shattered his mind and left his brotherhood broken. When Shurima fell, the Ascended turned on one another in the cataclysmic Darkin Wars, using forbidden blood magic to warp flesh and bone.\n\nTerrified of their power, the Aspects of Targon tricked the Darkin and bound Aatrox’s immortal consciousness inside the very greatsword he carried. Trapped for millennia in suffocating, sightless dark, Aatrox went mad. When a foolish mortal finally gripped the blade, Aatrox devoured their body and sculpted it into a towering crimson mockery of his former glory. Now he cuts down armies, gods, and mortals alike—believing that only by slaughtering all of creation can he finally earn the release of true death.',
    motivesAndSchemes:
      'Aatrox marches wherever massive wars erupt, feeding on fallen soldiers to sustain a vessel strong enough to challenge the Aspects of Mount Targon and bring about universal apocalypse.',
    alliesAndRivals:
      'Rivals: Pantheon (whose celestial Aspect he slew), Zoe (the Aspect of Twilight who taught mortals to trap Darkin), Kayle, Morgana. Fractured Kin: Rhaast, Varus, Naafiri.',
    powersSummary:
      'Colossal greatsword mastery fused with hemomancy. Every strike cleaves battalions and siphons vitality back into his flesh-crafted form, culminating in a winged apocalyptic state that terrifies entire armies.',
    abilities: [
      {
        id: 'aat_p',
        slot: 'Passive',
        name: 'Deathbringer Stance',
        type: 'Darkin Hemomancy',
        mechanics: 'Once per round, next melee hit deals +4d8 necrotic damage (based on target max HP) and heals Aatrox for the full bonus dealt.',
        description: 'Aatrox twists the Darkin Blade through flesh, drinking his victim’s vitality to knit his decaying host body back together.'
      },
      {
        id: 'aat_q',
        slot: 'Q',
        name: 'The Darkin Blade (3-Stage Cleave)',
        type: 'Martial / Knockup',
        mechanics: '3 sequential strikes: Sweep (5d10), Crescent (6d10), Overhead Slam (8d10 + DC 21 STR save or knocked prone & stunned 1 turn).',
        description: 'Three escalating, earth-splitting greatsword arcs that punish anyone caught at the blade’s razor sweet spot.'
      },
      {
        id: 'aat_w',
        slot: 'W',
        name: 'Infernal Chains',
        type: 'Blood Binding',
        mechanics: '30 ft. range, DC 20 DEX save or bound in crimson chains; if target does not escape 15 ft. by end of next turn, yanked back to center for 5d8 necrotic.',
        description: 'Living chains of coagulated dark magic erupt from the ground to drag retreating heroes back into Aatrox’s execution zone.'
      },
      {
        id: 'aat_e',
        slot: 'E',
        name: 'Umbral Dash',
        type: 'Darkin Mobility',
        mechanics: 'Bonus action: 20 ft. lunge through enemies or low barriers; passive omnivamp restores 25% of all weapon damage dealt.',
        description: 'Aatrox surges forward in a blur of black-red mist to realign his cleaving arcs mid-swing.'
      },
      {
        id: 'aat_r',
        slot: 'R (Ultimate)',
        name: 'World Ender',
        type: 'Apocalyptic Form',
        mechanics: 'Recharge 6. Unfurls colossal demonic wings for 1 minute: Fly 60 ft., +5 to weapon damage, double healing, and nearby minions/allies make DC 21 WIS save or flee in terror.',
        description: 'Aatrox reveals his true god-slaying majesty, towering over the battlefield as a roaring avatar of blood and ruin.'
      }
    ],
    signatureItems: ['The Darkin Blade (Sentient Cursed Greatsword)', 'Blood-Sculpted Carapace'],
    lootDrops: ['Sanguine Sunborn Essence', 'Fragment of Cursed Darkin Steel', 'Ancient Shuriman War Banner'],
    accentColor: 'crimson'
  },
  {
    id: 'villain_viego',
    name: 'Viego',
    epithet: 'The Ruined King',
    region: 'Shadow Isles',
    faction: 'The Black Mist',
    archetype: 'Ruined Monarch',
    threatTier: 'World-Ender',
    alignment: 'Chaotic Evil',
    cr: 'CR 21',
    hp: 380,
    ac: 20,
    speed: '35 ft.',
    stats: { str: 22, dex: 20, con: 20, int: 16, wis: 12, cha: 24 },
    resistances: 'Immune to necrotic, poison, charmed, frightened; Resistant to cold and non-magical weapons',
    weaknesses: 'Relic-stone weapons of the Sentinels of Light pierce his Mist shroud; emotional appeals or visions of Isolde destabilize his focus',
    lair: 'The Sunken Throne of Helia (Shadow Isles)',
    quote: 'No price is too great. No atrocity beyond my reach. For her, I will do anything.',
    summary: 'The obsessed undead king of lost Camavor whose grief triggered the Ruination, unleashing the Black Mist across Runeterra to reclaim his dead queen.',
    backstory:
      'A thousand years ago, Viego was the pampered, volatile young sovereign of the distant empire of Camavor. Indifferent to ruling, he lived solely for his seamstress-turned-queen, Isolde. When an assassin’s poisoned dagger meant for Viego struck Isolde instead, madness consumed the king. Refusing to accept her death, he sailed across the sea to the Blessed Isles, slaughtering the keepers of Helia to plunge her corpse into the Waters of Life.\n\nIsolde briefly returned—only as a horrified wraith who impaled Viego through the chest with his own sword, Sanctity. The collision of the Waters’ magic and the cursed blade detonated in the Ruination, transforming the Blessed Isles into the Shadow Isles and shattering Isolde’s soul into fetters scattered across the world. Awakened centuries later with a gaping hole of Black Mist in his chest, Viego launches Harrowings across every nation of Runeterra, ruining whole kingdoms to reassemble his queen.',
    motivesAndSchemes:
      'Viego sends Harrowing storms to locate fragments of Isolde’s soul hidden inside relics, mortals, or vaults, possessing champions and monarchs who stand in his way.',
    alliesAndRivals:
      'Allies/Minions: Hecarim, Vex (briefly), Ruined thralls. Rivals: Lucian, Senna, Gwen, Akshan, Yorick, Maokai, and Thresh (who secretly manipulates his grief).',
    powersSummary:
      'Commands the Black Mist to corrupt minds and raise armies, fights as a deadly spectral duelist with his Zweihänder, and possesses the bodies and abilities of fallen foes.',
    abilities: [
      {
        id: 'viego_p',
        slot: 'Passive',
        name: 'Sovereign’s Domination',
        type: 'Soul Possession',
        mechanics: 'When a hostile creature dies within 30 ft., Viego can spend a bonus action to possess its wraith for 2 rounds, healing 40 HP and gaining its class abilities.',
        description: 'Viego tears the lingering echo from a slain foe, wearing their spectral shell and turning their own techniques against their friends.'
      },
      {
        id: 'viego_q',
        slot: 'Q',
        name: 'Blade of the Ruined King',
        type: 'Spectral Greatsword',
        mechanics: 'Melee 10 ft. reach, +13 to hit, 3d10 + 6 slashing + 3d8 necrotic; strikes twice against Mist-marked targets and heals Viego.',
        description: 'Viego thrusts Sanctity forward in a rapid double-strike that drains life essence directly from the wound.'
      },
      {
        id: 'viego_w',
        slot: 'W',
        name: 'Spectral Maw',
        type: 'Mist Lunge',
        mechanics: 'Dash 25 ft. and hurl condensed Mist (40 ft. range): DC 19 DEX save or 4d8 necrotic and stunned until end of next turn.',
        description: 'Gathering shrieking spirits around his gauntlet, Viego vaults forward and unleashes a paralyzing bolt of despair.'
      },
      {
        id: 'viego_e',
        slot: 'E',
        name: 'Harrowed Path',
        type: 'Black Mist Shroud',
        mechanics: 'Spreads a 60 ft. wall-clinging zone of Black Mist for 1 minute; inside, Viego is invisible until attacking and gains +15 ft. speed and +1 extra attack.',
        description: 'Cold emerald fog boils across stone and timber, turning the entire arena into Viego’s hunting ground.'
      },
      {
        id: 'viego_r',
        slot: 'R (Ultimate)',
        name: 'Heartbreaker',
        type: 'Execution Teleport',
        mechanics: 'Recharge 5–6. Teleport 40 ft. and slam downward: target with lowest HP takes 6d10 + missing-HP bonus necrotic; adjacent foes knocked back 15 ft. (DC 20 STR).',
        description: 'Viego vanishes in a hurricane of green lightning and plunges his sword straight down through a weakened hero’s defenses.'
      }
    ],
    signatureItems: ['Blade of the Ruined King (Sanctity)', 'Crown of Shattered Camavor'],
    lootDrops: ['Essence of the Black Mist', 'Camavoran Signet Ring', 'Blade of the Ruined King (Relic Blueprint)'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_belveth',
    name: "Bel'Veth",
    epithet: 'The Empress of the Void',
    region: 'The Void',
    faction: 'The Lavender Sea',
    archetype: 'Void Empress',
    threatTier: 'World-Ender',
    alignment: 'Neutral Evil',
    cr: 'CR 23',
    hp: 420,
    ac: 20,
    speed: '35 ft., Fly 50 ft.',
    stats: { str: 20, dex: 24, con: 22, int: 26, wis: 22, cha: 24 },
    resistances: 'Immune to psychic, necrotic, charmed, frightened; Resistant to radiant, force, and non-magical attacks',
    weaknesses: 'Attacking her true manta-form core beneath her illusory human head bypasses her mental projections',
    lair: 'The Lavender Sea (Ruins of Belveth, Coastal Shurima)',
    quote: 'This world shall not be forgotten. It shall be replaced.',
    summary: 'A terrifying new sovereign born from an entire devoured Shuriman city, intending to remake all of Runeterra in her alien image—and destroy even the Watchers.',
    backstory:
      'For eons, the Void sought only silence and erasure under the Frozen Watchers. Then a Void rift consumed the bustling Shuriman port city of Belveth—swallowing every citizen, library, ship, and memory whole. Instead of destroying what it ate, this new cancer digested ten thousand years of human ambition, beauty, and hunger, giving birth to an entity unlike any Voidborn before her: Bel’Veth.\n\nShe wears the eerie, serene face of a human woman above a monstrous winged manta form woven from pulsing violet coral. Unlike the Watchers, Bel’Veth does not want an empty void—she wants a thriving, grotesque empire of her own design, the Lavender Sea, built from the absorbed memories and bodies of all Runeterra. She even offers temporary bargains to mortals who might help her slay the Watchers first, knowing her victory over mankind is already inevitable.',
    motivesAndSchemes:
      'Expanding the Lavender Sea across southern Shurima while recruiting desperate heroes or cultists to weaken the Frozen Watchers trapped beneath the Freljord.',
    alliesAndRivals:
      'Servants: Malzahar (her ecstatic prophet), Void Remora swarms. Rivals: Kai’Sa, Kassadin, Vel’Koz (loyal to the old Watchers), Lissandra.',
    powersSummary:
      'Hypnotic telepathy, blistering multi-strike wing flurries, Void coral consumption that evolves her into her true leviathan form, and endless swarms of Void Remora.',
    abilities: [
      {
        id: 'bel_p',
        slot: 'Passive',
        name: 'Death in Lavender',
        type: 'Adaptation',
        mechanics: 'Each enemy downed leaves a Void Coral; consuming it heals 35 HP and permanently grants +1 bonus attack per turn for the encounter.',
        description: 'Bel’Veth absorbs the memories and reflexes of every fallen combatant, accelerating to an impossible flurry of strikes.'
      },
      {
        id: 'bel_q',
        slot: 'Q',
        name: 'Void Surge',
        type: '4-Directional Lunge',
        mechanics: '4 diagonal dashes (20 ft. each), dealing 3d8 + 7 piercing + psychic to every target passed through.',
        description: 'Her razor-edged manta wings slice across the battlefield along geometric vectors faster than mortal eyes can track.'
      },
      {
        id: 'bel_w',
        slot: 'W',
        name: 'Above and Below',
        type: 'Tail Slam',
        mechanics: '25 ft. line, DC 20 DEX save or 5d8 bludgeoning + knocked airborne/prone and slowed by half.',
        description: 'Bel’Veth whips her barbed tail downward, fracturing stone and hurling enemies off balance.'
      },
      {
        id: 'bel_e',
        slot: 'E',
        name: 'Royal Maelstrom',
        type: 'Damage Reduction Flurry',
        mechanics: 'Gains 50% damage reduction for 1 round while unleashing 6 rapid slashes (2d8 + 5 each) at the lowest-HP foe within 15 ft., healing for half dealt.',
        description: 'A blinding vortex of violet blades tears apart injured heroes while deflecting incoming spells and arrows.'
      },
      {
        id: 'bel_r',
        slot: 'R (Ultimate)',
        name: 'Endless Banquet',
        type: 'True Form Evolution',
        mechanics: 'Recharge 5–6. Consumes Void Coral to detonate in a 25 ft. radius (8d10 psychic/true damage, DC 21 CON) and unveils True Form (+80 Max HP, Fly 60 ft., spawns 4 Void Remora).',
        description: 'The false human mask splits apart as the Empress unleashes her full apocalyptic silhouette, turning fallen mortals into a swarm of Void Remora.'
      }
    ],
    signatureItems: ['Crown of the Lavender Sea', 'Memory-Coral Heart'],
    lootDrops: ['Lavender Void Core', 'Preserved Shuriman Codex of Belveth', 'Void Remora Carapace'],
    accentColor: 'violet'
  },
  {
    id: 'villain_fiddlesticks',
    name: 'Fiddlesticks',
    epithet: 'The Ancient Fear',
    region: 'Demacia',
    faction: 'The Ten Kings (Primordial Demons)',
    archetype: 'Primordial Demon',
    threatTier: 'World-Ender',
    alignment: 'Chaotic Evil',
    cr: 'CR 22',
    hp: 365,
    ac: 19,
    speed: '35 ft.',
    stats: { str: 16, dex: 22, con: 20, int: 14, wis: 24, cha: 26 },
    resistances: 'Immune to psychic, necrotic, frightened, charmed, poison; Resistant to all non-magical damage',
    weaknesses: 'Bright radiant truth magic and unwavering courage (immunity to fear) negate its deadliest ambush bonuses',
    lair: 'Mist-Choked Demacian Hinterlands & Abandoned Farmlands',
    quote: 'Help... me... (mimicking its last victim’s dying scream)',
    summary: 'The first and oldest of the Ten Primordial Demons—a shambling scarecrow housing an abyssal horror that mimics its victims’ final words to lure prey.',
    backstory:
      'Before cities, before Noxus or Demacia, at the very first scream of creation, Fiddlesticks was born. It is not merely a monster—it is the primal manifestation of pure terror, the eldest of the Ten Kings of demonkind. Having no true voice or human mind of its own, it inhabits a jagged puppet of rusted farm tools, burlap, and a glowing demon-cage ribcage, stalking the rural borders of Demacia.\n\nFiddlesticks does not reason, negotiate, or rule. It listens from the dark wheat fields, learning the terrified cries of travelers, children, and soldiers before repeating those exact voices back into the night to draw rescuers into the fog. Wherever paranoia and dread grip a province, the crows gather—and the scarecrow walks.',
    motivesAndSchemes:
      'Pure, bottomless consumption of terror. Its awakening in the Demacian hinterlands coincides with the Mage Rebellion, as widespread fear feeds its growing power.',
    alliesAndRivals:
      'Primordial Kin: Ashlesh (bound to Nilah) and the other Nine Kings. Lesser Demons (fear it): Evelynn, Tahm Kench, Nocturne, Raum (Swain’s demon).',
    powersSummary:
      'Unrivaled ambush horror, voice mimicry, soul-siphoning tethers, murder-of-crows teleportation storms, and paralyzing primal dread that breaks even veteran heroes.',
    abilities: [
      {
        id: 'fid_p',
        slot: 'Passive',
        name: 'A Harmless Scarecrow',
        type: 'Illusion & Ambush',
        mechanics: 'Places motionless Effigies across the battlefield; indistinguishable from Fiddlesticks without DC 22 Investigation. Striking from stealth imposes Fear (DC 21 WIS).',
        description: 'Identical scarecrows dot the mist—some explode into frantic flocks of crows, while one raises its rusted scythe.'
      },
      {
        id: 'fid_q',
        slot: 'Q',
        name: 'Terrify',
        type: 'Primordial Fear',
        mechanics: '60 ft. range, DC 21 WIS save or Frightened for 2 rounds and forced to dash away; already-frightened targets take 6d10 psychic damage.',
        description: 'Fiddlesticks unhinges its jaw to unleash a chorus of stolen screams, shattering mortal sanity.'
      },
      {
        id: 'fid_w',
        slot: 'W',
        name: 'Bountiful Harvest',
        type: 'Life Siphon',
        mechanics: 'Tethers all enemies within 25 ft.: deals 4d8 necrotic per turn and heals Fiddlesticks for 75% of total damage; final pulse deals +5d8 necrotic.',
        description: 'Crimson-black tendrils burst from the demon’s ribcage lantern, drinking the soul-heat of every creature nearby.'
      },
      {
        id: 'fid_e',
        slot: 'E',
        name: 'Reap',
        type: 'Scythe Slash',
        mechanics: '20 ft. arc, 4d10 slashing + necrotic; targets in the center are Silenced (cannot cast spells) until end of next turn (DC 20 CON).',
        description: 'A rusted, twitching scythe sweeps out in an unnatural arc that chokes incantations in casters’ throats.'
      },
      {
        id: 'fid_r',
        slot: 'R (Ultimate)',
        name: 'Crowstorm',
        type: 'Cataclysmic Ambush',
        mechanics: 'Recharge 5–6. Teleports 50 ft. into a swirling 25 ft. hurricane of shadow crows for 3 rounds: 6d8 psychic + slashing each round; if unseen on cast, all targets must save vs. Terrify.',
        description: 'The sky turns black with screaming ravens as Fiddlesticks erupts from the shadows in a cyclone of beaks, iron, and madness.'
      }
    ],
    signatureItems: ['Soul-Cage Lantern', 'Rusted Harvester Scythe', 'The Demon Key (stolen by Zoe)'],
    lootDrops: ['Black Feather of the First King', 'Cursed Scarecrow Talisman', 'Whispering Iron Bell'],
    accentColor: 'crimson'
  },
  {
    id: 'villain_thresh',
    name: 'Thresh',
    epithet: 'The Chain Warden',
    region: 'Shadow Isles',
    faction: 'Shadow Isles',
    archetype: 'Soul Warden',
    threatTier: 'Cataclysmic',
    alignment: 'Neutral Evil',
    cr: 'CR 17',
    hp: 295,
    ac: 19,
    speed: '35 ft.',
    stats: { str: 18, dex: 18, con: 20, int: 20, wis: 18, cha: 22 },
    resistances: 'Immune to necrotic, poison, frightened; Resistant to cold and non-magical weapons',
    weaknesses: 'Shattering or disrupting his Soul Lantern temporarily weakens his armor and frees trapped spirits to turn against him',
    lair: 'The Vaults of Helia & Roaming Harrowing Ships',
    quote: 'What delightful agony we shall inflict.',
    summary: 'A sadistic spectral jailer who delights in slowly breaking minds before trapping his victims’ souls for eternity inside his glowing green lantern.',
    backstory:
      'Even in mortal life, Thresh was a cruel, obsessive custodian of the Blessed Isles’ forbidden vaults. Tasked with guarding dangerous magical artifacts in subterranean chambers, he grew bitter, petty, and fascinated by torment—torturing prisoners and creatures in secret. When King Viego arrived seeking the Waters of Life, it was Thresh who gleefully guided the mad monarch past Helia’s defenses, eager to watch the world burn.\n\nThe Ruination remade Thresh into his truest self: a spectral warden bound in barbed chains, carrying a lantern that drinks the souls of the dead. Unlike Viego, Thresh has no tragic motive—he simply savors prolonged psychological torture. After absorbing immense power from the Ruination’s fallout, he now walks Runeterra freely, even assuming an unsettling human guise to hunt fresh minds across Noxus and Bilgewater.',
    motivesAndSchemes:
      'Collects rare, broken, and heroic souls for his lantern while orchestrating cruelties that drive noble heroes into despair before claiming them.',
    alliesAndRivals:
      'Rivals: Lucian, Senna (whom he imprisoned for years), Viego (whom he secretly betrayed to seize control of the Mist), Kalista.',
    powersSummary:
      'Master of battlefield control with hooked chains, soul-harvesting lantern magic, spatial cages of spectral walls, and escalating armor built from collected spirits.',
    abilities: [
      {
        id: 'thr_p',
        slot: 'Passive',
        name: 'Damnation',
        type: 'Soul Harvesting',
        mechanics: 'Every fallen creature drops a soul; each soul collected grants Thresh +1 AC (up to +4) and +1d6 necrotic on attacks.',
        description: 'Floating jade wisps drift from the slain into Thresh’s lantern, thickening his ghostly armor.'
      },
      {
        id: 'thr_q',
        slot: 'Q',
        name: 'Death Sentence',
        type: 'Hook & Restrain',
        mechanics: '45 ft. ranged chain attack (+11 to hit): 4d8 piercing + necrotic, target is Restrained and dragged 15 ft. closer; Thresh may dash directly to the hooked target.',
        description: 'Thresh whips his barbed sickle-chain through the gloom, ensnaring a hero and wrenching them out of formation.'
      },
      {
        id: 'thr_w',
        slot: 'W',
        name: 'Dark Passage',
        type: 'Soul Lantern',
        mechanics: 'Throws lantern up to 50 ft.: grants an undead ally 40 Temp HP and teleports that ally instantly to Thresh’s side.',
        description: 'The lantern’s eerie emerald glow beckons allies through the veil—or drags an unsuspecting soul inside.'
      },
      {
        id: 'thr_e',
        slot: 'E',
        name: 'Flay',
        type: 'Chain Sweep',
        mechanics: '20 ft. wide sweep, DC 18 STR save or 4d8 necrotic, pushed/pulled 15 ft., and speed halved for 1 round.',
        description: 'A vicious lash of spectral chains flays flesh and interrupts dashes, leaps, or spellcasting.'
      },
      {
        id: 'thr_r',
        slot: 'R (Ultimate)',
        name: 'The Box',
        type: 'Spectral Prison',
        mechanics: 'Recharge 5–6. Conjures a 5-walled spectral pentagon (20 ft. radius). Crossing a wall breaks it, dealing 7d10 necrotic damage and reducing speed by 80% for 2 rounds (DC 19 WIS).',
        description: 'Five towering walls of agonized green spirit-bars slam down around the party, turning escape into torture.'
      }
    ],
    signatureItems: ['The Soul Lantern', 'Barbed Chain-Scythe of Helia'],
    lootDrops: ['Warden’s Jade Soul-Gem', 'Spectral Chain Link', 'Freed Ancient Spirit Blessing'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_leblanc',
    name: 'LeBlanc',
    epithet: 'The Deceiver',
    region: 'Noxus',
    faction: 'The Black Rose',
    archetype: 'Black Rose Manipulator',
    threatTier: 'Cataclysmic',
    alignment: 'Neutral Evil',
    cr: 'CR 18',
    hp: 250,
    ac: 18,
    speed: '35 ft. (Blink Illusionist)',
    stats: { str: 10, dex: 20, con: 16, int: 24, wis: 20, cha: 26 },
    resistances: 'Immune to charmed, psychic illusions; Advantage on saves against divination and mind-reading',
    weaknesses: 'True Sight exposes her mirror clones; pinning down her real body prevents her Distortion snap-back',
    lair: 'Hidden Salons Beneath the Immortal Bastion, Noxus',
    quote: 'The Black Rose shall bloom once more.',
    summary: 'The ageless, enigmatic matron of the Black Rose—an illusionist puppet-master who has secretly shaped Noxian history for over a millennium.',
    backstory:
      'Even to her fellow cabalists, LeBlanc is a mystery. Known as the Pale Woman, she once served Mordekaiser before orchestrating the betrayal that banished the Iron Revenant from the mortal realm. Since the founding of Noxus, she has pulled strings from the shadows through the Black Rose—breeding magical weapons like Rell, funding dark experiments, placing puppet kings on foreign thrones, and trading secrets with demons.\n\nWhether LeBlanc is a single immortal sorceress or a fractured coven of mirror-clones sharing one mind is unknown. Kill her in a back alley in Noxus Prime, and she will greet you with a polite smile at a Demacian gala the next evening. Every plot she spins serves one terrifying goal: ensuring that when Mordekaiser inevitably returns, she holds enough forbidden power to survive—and rule the ashes.',
    motivesAndSchemes:
      'Manipulates wars, assassinations, and forbidden academies across Valoran to amass weapons capable of stopping Mordekaiser while undermining Swain’s Trifarix.',
    alliesAndRivals:
      'Allies: Vladimir (uneasy co-founder of the Black Rose), Elise, Cassiopeia. Rivals: Swain (her mortal chess rival), Mordekaiser, Rell, Annie, Samira.',
    powersSummary:
      'Peerless illusion magic, instant teleportation decoys, arcane sigils that detonate for lethal burst damage, and chains of pure etheric magic that root her prey.',
    abilities: [
      {
        id: 'lb_p',
        slot: 'Passive',
        name: 'Mirror Image',
        type: 'Illusion Escape',
        mechanics: 'When reduced below 40% HP, turns invisible for 1 round and spawns a lifelike clone (HP 60) that mimics spells and draws attacks.',
        description: 'With a smirk, LeBlanc dissolves into lavender smoke, leaving heroes hacking at a laughing mirage.'
      },
      {
        id: 'lb_q',
        slot: 'Q',
        name: 'Sigil of Malice',
        type: 'Arcane Mark',
        mechanics: '60 ft. range, 4d8 psychic damage and marks target; next spell hit detonates the mark for an additional 5d8 psychic damage.',
        description: 'A spinning golden-violet crest brands the victim’s brow, priming their mind for catastrophic arcane feedback.'
      },
      {
        id: 'lb_w',
        slot: 'W',
        name: 'Distortion',
        type: 'Blink & Snapback',
        mechanics: 'Teleport 40 ft., dealing 5d8 force damage in a 10 ft. radius (DC 20 DEX); may return to her starting pad as a free reaction within 1 round.',
        description: 'LeBlanc flashes across the battlefield in a burst of violet runes, vanishing back to safety before blades can fall.'
      },
      {
        id: 'lb_e',
        slot: 'E',
        name: 'Ethereal Chains',
        type: 'Arcane Tether',
        mechanics: '40 ft. range, DC 20 DEX save or tethered (3d8 force); if unbroken at start of her next turn, target takes 5d8 force and is Restrained for 1 round.',
        description: 'Glowing illusory shackles lash out from her staff, locking down assassins and mages alike.'
      },
      {
        id: 'lb_r',
        slot: 'R (Ultimate)',
        name: 'Mimic',
        type: 'Double-Cast Mastery',
        mechanics: 'Recharge 4–6. Immediately casts an empowered echo (+3d8 damage) of her last used ability (Q, W, or E) as a bonus action.',
        description: 'What seemed like a feint becomes an execution as a second amplified spell fires from an impossible angle.'
      }
    ],
    signatureItems: ['Staff of the Pale Woman', 'Black Rose Cipher Ring', 'Shadow-Mirror Brooch'],
    lootDrops: ['Black Rose Dossier (Major Campaign Secret)', 'Mirage Cloak', '1,800 Gold Gears'],
    accentColor: 'violet'
  },
  {
    id: 'villain_vladimir',
    name: 'Vladimir',
    epithet: 'The Crimson Reaper',
    region: 'Noxus',
    faction: 'The Black Rose & Crimson Circle',
    archetype: 'Blood Hemomancer',
    threatTier: 'Cataclysmic',
    alignment: 'Neutral Evil',
    cr: 'CR 18',
    hp: 315,
    ac: 18,
    speed: '35 ft.',
    stats: { str: 14, dex: 18, con: 24, int: 22, wis: 16, cha: 26 },
    resistances: 'Immune to necrotic, poison, disease; Regenerates 20 HP at the start of each turn if any bleeding creature is within 30 ft.',
    weaknesses: 'Radiant fire, healing-reduction curses (Grievous Wounds), and constructs/undead without blood starve his siphon',
    lair: 'The Crimson Basilica (Noxus Prime)',
    quote: 'The rivers will run red.',
    summary: 'An immortal aristocratic hemomancer taught forbidden blood magic by the Darkin themselves, ruling a decadent Noxian blood-cult across centuries.',
    backstory:
      'Born a forgotten prince of Camavor—and uncle to the future Ruined King Viego—Vladimir was traded as a hostage to a ruthless Darkin warlord during the Darkin Wars. Expecting the boy to die, the Darkin instead marveled at Vladimir’s ruthless poise and taught him the forbidden art of hemomancy: bending blood, life force, and flesh to one’s will. When the Darkin fell, Vladimir drank his master’s essence and emerged functionally immortal.\n\nCenturies later, he co-founded the Black Rose alongside LeBlanc and established the Crimson Circle—an elite salon of Noxian nobles who worship beauty, decadence, and eternal youth bought with mortal blood. Though memory fades over millennia and he paints portraits to remember his past selves, Vladimir remains one of the deadliest sorcerers alive.',
    motivesAndSchemes:
      'Indulges aristocratic vanity while quietly accumulating political leverage over Noxian noble houses and preparing contingencies against both Swain and the Darkin.',
    alliesAndRivals:
      'Allies: LeBlanc (co-conspirator), the Crimson Circle aristocrats. Relatives/Rivals: Viego (his nephew), Swain, surviving Darkin.',
    powersSummary:
      'Master of Darkin-derived hemomancy. Liquefies his own body into an untargetable pool of boiling blood, drains life force from afar, and infects entire squads with delayed plagues of crimson ruin.',
    abilities: [
      {
        id: 'vlad_p',
        slot: 'Passive',
        name: 'Crimson Pact',
        type: 'Vitality Scaling',
        mechanics: 'Whenever Vladimir heals above Max HP, excess becomes Temp HP (up to 60); his spell DC increases by +1 while above 75% HP.',
        description: 'Every drop of stolen life thickens his arcane potency and fortifies his ageless physique.'
      },
      {
        id: 'vlad_q',
        slot: 'Q',
        name: 'Transfusion',
        type: 'Blood Siphon',
        mechanics: '40 ft. range, DC 20 CON save or 5d8 necrotic and Vladimir heals half; every 3rd cast (Crimson Rush) deals 8d8 necrotic and heals 100%.',
        description: 'A ribbon of crimson vitality rips straight from the victim’s veins across the room into Vladimir’s outstretched hand.'
      },
      {
        id: 'vlad_w',
        slot: 'W',
        name: 'Sanguine Pool',
        type: 'Untargetable Form',
        mechanics: 'Reaction or Bonus Action (costs 15 HP): dissolves into a boiling pool of blood for 1 round—immune to all attacks/spells, moves through foes dealing 3d8 necrotic and slowing them.',
        description: 'Swords and fireballs pass harmlessly through a bubbling mirror of scarlet liquid beneath the heroes’ boots.'
      },
      {
        id: 'vlad_e',
        slot: 'E',
        name: 'Tides of Blood',
        type: 'Crimson Nova',
        mechanics: '25 ft. radius burst, DC 20 DEX save or 6d8 necrotic damage and movement halved.',
        description: 'Vladimir compresses a swirling reservoir of his own blood before detonating it in razor-sharp crimson needles.'
      },
      {
        id: 'vlad_r',
        slot: 'R (Ultimate)',
        name: 'Hemoplague',
        type: 'Virulent Hemomancy',
        mechanics: 'Recharge 5–6. 30 ft. radius cloud (DC 21 CON): affected foes take +20% damage from all sources for 2 rounds, then erupt for 7d10 necrotic while healing Vladimir 30 HP per hero struck.',
        description: 'A virulent crimson mist seeps into the party’s lungs, boiling from within before returning their life force to the Reaper.'
      }
    ],
    signatureItems: ['Crimson Signet of Camavor', 'Blood-Crystal Chalice'],
    lootDrops: ['Vial of Darkin-Taught Ichor', 'Crimson Circle Salon Key', '2,200 Gold Gears'],
    accentColor: 'crimson'
  },
  {
    id: 'villain_swain',
    name: 'Swain',
    epithet: 'The Noxian Grand General',
    region: 'Noxus',
    faction: 'Noxian Empire (The Trifarix)',
    archetype: 'Demon-Bound Strategist',
    threatTier: 'Cataclysmic',
    alignment: 'Lawful Evil',
    cr: 'CR 17',
    hp: 300,
    ac: 19,
    speed: '30 ft., Fly 40 ft. (Demonic Ascension)',
    stats: { str: 16, dex: 14, con: 20, int: 24, wis: 22, cha: 22 },
    resistances: 'Resistant to necrotic, psychic, fire; Immune to charmed and frightened',
    weaknesses: 'Forcing him to overextend during Demonic Ascension without nearby souls to drain ends his transformation early',
    lair: 'The War Room of the Immortal Bastion, Noxus Prime',
    quote: 'Tell me again all the crimes I’ve committed, and I’ll tell you the price of victory.',
    summary: 'The visionary, ruthless Grand General of Noxus who bent the demon of secrets, Raum, to his will—seeing every battlefield and conspiracy through flocks of six-eyed ravens.',
    backstory:
      'Born to Noxian aristocracy, Jericho Swain exposed his own parents’ ties to the Black Rose and rose through the legions by sheer strategic genius. During the brutal invasion of Ionia, Irelia severed his left arm at the Placidium of Navori, leaving him crippled and disgraced by Emperor Boram Darkwill. Yet in the shadows of the Immortal Bastion, Swain found something older than Noxus: Raum, the demon of secrets.\n\nRather than submitting, Swain outmaneuvered the demon in a pact of iron will—replacing his lost arm with a clawed demonic limb and claiming Raum’s omniscience. Returning in a lightning coup, Swain executed Darkwill, forged the three-headed Trifarix council, and reshaped Noxus into a meritocratic war machine. He knows a coming darkness threatens all of Runeterra, and he will conquer, burn, and sacrifice anyone necessary to unite the world under Noxus before it arrives.',
    motivesAndSchemes:
      'Expands Noxian imperial borders, hunts Black Rose conspirators, and gathers soul-secrets through his demon ravens to prepare for an apocalyptic threat he has foreseen.',
    alliesAndRivals:
      'Allies: Darius, Draven, Trifarian Legion. Rivals: LeBlanc (mortal enemy), Irelia, Demacia, Jarvan IV.',
    powersSummary:
      'Command of Raum’s crimson soul-lightning, global scrying via six-eyed demon ravens, soul-fragment harvesting, and a terrifying winged demonic ascension.',
    abilities: [
      {
        id: 'swain_p',
        slot: 'Passive',
        name: 'Ravenous Flock',
        type: 'Demon Ravens',
        mechanics: 'Whenever an enemy is immobilized or slain, a raven rips a Soul Fragment from them, healing Swain 20 HP and revealing one secret or tactical intent.',
        description: 'Six-eyed ravens swoop down to pluck crimson memories straight from stunned heroes.'
      },
      {
        id: 'swain_q',
        slot: 'Q',
        name: 'Death’s Hand',
        type: 'Eldritch Lightning',
        mechanics: '25 ft. cone of 5 crimson lightning bolts: DC 19 DEX save or 5d8 lightning + necrotic (extra +2d8 at point-blank range).',
        description: 'Swain’s clawed demon hand blasts piercing bolts of scarlet lightning that tear straight through frontlines.'
      },
      {
        id: 'swain_w',
        slot: 'W',
        name: 'Vision of Empire',
        type: 'Long-Range Demon Eye',
        mechanics: 'Range 300 ft. (or miles narratively): opens a 15 ft. demonic eye that detonates after 1 turn for 5d10 psychic + necrotic (DC 19 WIS), slowing and revealing all inside.',
        description: 'A colossal glowing eye of Raum tears open above the party, exposing every hidden rogue and blasting them with dread.'
      },
      {
        id: 'swain_e',
        slot: 'E',
        name: 'Nevermove',
        type: 'Returning Demon Wave',
        mechanics: '45 ft. line out-and-back: returning wave explodes in a 10 ft. burst (DC 19 DEX) rooting foes for 1 round and letting Swain yank them 15 ft. closer.',
        description: 'A surge of demonic malice rebounds back toward the Grand General, locking fleeing targets in crimson claws.'
      },
      {
        id: 'swain_r',
        slot: 'R (Ultimate)',
        name: 'Demonic Ascension & Demonflare',
        type: 'Demonic Form',
        mechanics: 'Recharge 6. Gains +80 Temp HP and drains 3d8 necrotic per turn from all foes within 25 ft. (healing Swain). Ends with Demonflare burst: 8d10 necrotic + fire (DC 20 CON).',
        description: 'Huge black-red wings erupt from Swain’s coat as Raum’s majesty engulfs the battlefield in a storm of soul-fire.'
      }
    ],
    signatureItems: ['Demon-Bound Arm of Raum', 'Trifarix Imperial Greatcoat', 'Six-Eyed Raven Familiars'],
    lootDrops: ['Trifarian War Orders', 'Feather of Raum (Divination Relic)', '2,000 Gold Gears'],
    accentColor: 'crimson'
  },
  {
    id: 'villain_lissandra',
    name: 'Lissandra',
    epithet: 'The Ice Witch',
    region: 'Freljord',
    faction: 'The Frostguard',
    archetype: 'True Ice Sorceress',
    threatTier: 'Cataclysmic',
    alignment: 'Lawful Evil',
    cr: 'CR 20',
    hp: 310,
    ac: 19,
    speed: '30 ft. (Glacial Glide)',
    stats: { str: 12, dex: 16, con: 20, int: 26, wis: 24, cha: 22 },
    resistances: 'Immune to cold, charmed, frightened; Resistant to psychic and non-magical weapons',
    weaknesses: 'True-fire / solar magic (Ornn’s forge-fire or Targonian flames) can crack her Dark Ice constructs',
    lair: 'The Frostguard Citadel & The Howling Abyss',
    quote: 'Plans within plans. Dreams within dreams.',
    summary: 'The blind, millennia-old matriarch of the Frostguard who struck a fatal bargain with the Frozen Watchers—and now commits endless atrocities to keep them asleep.',
    backstory:
      'Before recorded history, three Iceborn sisters—Avarosa, Serylda, and Lissandra—sought power to rule the frozen north. Blinded by the savage Volibear, Lissandra walked the dream-realm and made a catastrophic pact with the alien Frozen Watchers of the Void, trading the world’s future for ageless True Ice magic. When her sisters realized the horror she had invited, war erupted at the Howling Abyss.\n\nHorrified as the Watchers emerged to unmake reality, Lissandra sacrificed her own sisters and armies in a titanic cataclysm of True Ice, entombing the Watchers beneath the abyssal bridge. For nine thousand years she has rewritten Freljordian history, assassinated Iceborn leaders, slaughtered the Yeti, and hunted dreamers—feeding the sleeping Watchers with frozen minds so the True Ice never melts.',
    motivesAndSchemes:
      'Erases all true history of the Watchers, eliminates rival Freljordian tribes (Ashe and Sejuani), and harvests powerful mages to reinforce the frozen prison in the Howling Abyss.',
    alliesAndRivals:
      'Allies/Pawns: Frostguard Priests, Trundle (manipulated Troll King). Rivals: Ashe, Sejuani, Braum, Volibear, Ornn, Anivia, and the awakening Watchers beneath her citadel.',
    powersSummary:
      'Corrupted Dark Ice sorcery, telepathic dream-walking, teleporting glacial claws, necromantic Ice Thralls raised from fallen enemies, and impenetrable frozen tombs.',
    abilities: [
      {
        id: 'liss_p',
        slot: 'Passive',
        name: 'Iceborn Subjugation',
        type: 'Frost Necromancy',
        mechanics: 'Whenever an enemy falls within 40 ft., a Frozen Thrall rises from their corpse, chasing heroes for 2 rounds before shattering for 5d8 cold (DC 20 DEX).',
        description: 'Death offers no escape—fallen comrades reanimate as jagged statues of Dark Ice marching relentlessly toward the living.'
      },
      {
        id: 'liss_q',
        slot: 'Q',
        name: 'Ice Shard',
        type: 'Shattering Spear',
        mechanics: '40 ft. spear (+12 to hit): 4d8 cold damage; shatters on impact into a 15 ft. cone behind the target dealing 4d8 cold and slowing.',
        description: 'A lance of blackened True Ice explodes upon contact, spraying razor frost through everyone lined up behind the frontline.'
      },
      {
        id: 'liss_w',
        slot: 'W',
        name: 'Ring of Frost',
        type: 'Glacial Snare',
        mechanics: '15 ft. radius around Lissandra: DC 21 CON save or 4d8 cold and Restrained (frozen solid) for 1 round.',
        description: 'Jagged spires of Dark Ice erupt instantly around the Ice Witch, impaling melee attackers in place.'
      },
      {
        id: 'liss_e',
        slot: 'E',
        name: 'Glacial Path',
        type: 'Ice Claw Blink',
        mechanics: 'Sends a massive spectral ice claw 50 ft. forward (4d8 cold); Lissandra may teleport instantaneously to the claw’s location.',
        description: 'A colossal crystalline claw carves through stone walls and snowdrifts, letting Lissandra blink straight into the party’s backline.'
      },
      {
        id: 'liss_r',
        slot: 'R (Ultimate)',
        name: 'Frozen Tomb',
        type: 'Stasis / Execution',
        mechanics: 'Recharge 5–6. Either encases a hero in Dark Ice (DC 21 CON or Stunned 1 round + 7d10 cold in 20 ft. radius) OR encases herself (immune to all damage for 1 round, heals 60 HP, radiates 6d8 cold).',
        description: 'Blackened glacial spires entomb either an enemy champion or Lissandra herself, freezing the entire chamber in lethal rime.'
      }
    ],
    signatureItems: ['Crown of the Blind Matriarch', 'Dark Ice Shard-Relic'],
    lootDrops: ['Pure True Ice Crystal', 'Forbidden Frostguard Chronicle', '2,600 Gold Gears'],
    accentColor: 'cyan'
  },
  {
    id: 'villain_xerath',
    name: 'Xerath',
    epithet: 'The Magus Ascendant',
    region: 'Shurima',
    faction: 'Ascended / Rogue Magus',
    archetype: 'Arcane God-Lich',
    threatTier: 'World-Ender',
    alignment: 'Chaotic Evil',
    cr: 'CR 22',
    hp: 345,
    ac: 20,
    speed: '0 ft., Hover/Fly 40 ft.',
    stats: { str: 14, dex: 16, con: 22, int: 28, wis: 20, cha: 22 },
    resistances: 'Immune to lightning, force, poison, psychic, non-magical weapons; Resistant to fire and cold',
    weaknesses: 'His cracked arcane sarcophagus binds his volatile energy; shattering his rune-chains forces destabilizing power surges',
    lair: 'The Shattered Sun Disc & Nerimazeth Wastes, Shurima',
    quote: 'I will be free. And the world will burn for its chains.',
    summary: 'A former slave whose betrayal shattered the Shuriman Empire and transformed him into a being of pure, unchained arcane fire sealed in a cracked sarcophagus.',
    backstory:
      'Born nameless into slavery in ancient Shurima, Xerath possessed an unmatched thirst for arcane knowledge. Befriending the young prince Azir, Xerath climbed from slave to royal confidant, secretly steering Azir toward empire while waiting for the promised abolition of slavery. Convinced Azir would never truly free him, Xerath studied forbidden sun-rituals and sabotaged Azir’s Ascension ceremony at the peak of the Sun Disc.\n\nTragically, Azir’s final act before ascending was to free every slave in Shurima—including Xerath—but the betrayal was already in motion. Xerath hurled Azir aside and stole the full celestial torrent of the Sun Disc, obliterating the capital and turning himself into a creature of living lightning. Though Nasus and Renekton sealed him in an arcane sarcophagus beneath the sands for millennia, the tomb has finally cracked open—and Xerath now seeks to conquer Shurima as an arcane god.',
    motivesAndSchemes:
      'Hunts the reborn Emperor Azir and his descendant Sivir while corrupting Shuriman tribes with promises of limitless magical power.',
    alliesAndRivals:
      'Rivals: Azir, Nasus, Renekton (whom he drove mad during millennia in the tomb), Sivir, Taliyah.',
    powersSummary:
      'Long-range artillery devastation of pure celestial-arcane lightning. Unleashes mile-spanning barrages, piercing energy lances, and orbs of searing starfire.',
    abilities: [
      {
        id: 'xer_p',
        slot: 'Passive',
        name: 'Mana Surge',
        type: 'Infinite Arcane Core',
        mechanics: 'Every 2 rounds, Xerath’s attacks siphon arcane energy, recharging spent spell slots and dealing +3d8 bonus force damage.',
        description: 'Raw energy from the shattered Sun Disc crackles constantly around his floating sarcophagus shards.'
      },
      {
        id: 'xer_q',
        slot: 'Q',
        name: 'Arcanopulse',
        type: 'Piercing Energy Beam',
        mechanics: '120 ft. long, 10 ft. wide beam: DC 22 DEX save or 7d8 lightning + force damage.',
        description: 'Xerath charges crackling blue fire before lancing an incandescent beam across the entire battlefield.'
      },
      {
        id: 'xer_w',
        slot: 'W',
        name: 'Eye of Destruction',
        type: 'Orbital Arcane Strike',
        mechanics: '90 ft. range, 20 ft. radius blast: DC 21 DEX save or 6d8 force + lightning (center targets take 9d8 and speed halved).',
        description: 'A pillar of incandescent solar-arcane flame drops straight from the heavens onto huddled heroes.'
      },
      {
        id: 'xer_e',
        slot: 'E',
        name: 'Shocking Orb',
        type: 'Disrupting Sphere',
        mechanics: '80 ft. ranged spell (+14 to hit): 5d8 lightning damage and DC 21 CON save or Stunned for 1 round (longer stun at greater distance).',
        description: 'A condensed sphere of pure blue starfire slams into charging warriors, locking their nerves in agony.'
      },
      {
        id: 'xer_r',
        slot: 'R (Ultimate)',
        name: 'Rite of the Arcane',
        type: 'Siege Artillery Barrage',
        mechanics: 'Recharge 5–6. Anchors himself and fires 5 arcane meteor strikes anywhere within 500 ft. (15 ft. radius each, DC 22 DEX or 6d10 force + lightning per blast).',
        description: 'Xerath levitates into the sky as a living artillery tower, raining blue lightning comets down across whole valleys.'
      }
    ],
    signatureItems: ['Shards of the Shattered Sarcophagus', 'Stolen Sun-Disc Core'],
    lootDrops: ['Ascendant Arcane Prism', 'Shattered Shuriman Rune-Plate', '3,000 Gold Gears'],
    accentColor: 'cyan'
  },
  {
    id: 'villain_velkoz',
    name: "Vel'Koz",
    epithet: 'The Eye of the Void',
    region: 'The Void',
    faction: 'The Frozen Watchers',
    archetype: 'Void Disintegrator',
    threatTier: 'Cataclysmic',
    alignment: 'Lawful Evil',
    cr: 'CR 19',
    hp: 275,
    ac: 18,
    speed: '0 ft., Fly 40 ft.',
    stats: { str: 12, dex: 18, con: 18, int: 28, wis: 22, cha: 14 },
    resistances: 'Immune to psychic, charmed, frightened; Resistant to radiant, force, and necrotic',
    weaknesses: 'Fragile carapace if melee flankers close the distance and sever his hovering tentacles',
    lair: 'Collapsed Arcane Towers & Deep Void Fissures',
    quote: 'Knowledge through... disintegration.',
    summary: 'The cold, hyper-intelligent scout of the Frozen Watchers—a floating purple eye and writhing tentacles that dissects mortals and civilizations into pure data.',
    backstory:
      'Among the oldest Voidborn ever spun into existence by the Frozen Watchers, Vel’Koz was not built to merely devour—he was forged to learn. Floating silently across Valoran and Shurima, he analyzes Runeterra’s magic, architecture, and biology with clinical fascination, reporting every weakness back to his slumbering masters beneath the Freljord.\n\nTo Vel’Koz, comprehension requires complete deconstruction. His scorching plasma beams vaporize libraries, citadels, and entire battalions so he may measure their molecular melt-points and study the terror patterns of dying minds. Even Bel’Veth’s rise concerns him, as his loyalty belongs strictly to the ancient Watchers and the final unmaking of existence.',
    motivesAndSchemes:
      'Dissects Runeterra’s greatest magical artifacts, World Runes, and powerful heroes to map out how to break Lissandra’s prison and unleash the Watchers.',
    alliesAndRivals:
      'Masters: The Frozen Watchers. Rivals: Bel’Veth (rogue Void rival), Lissandra, Ryze, Zilean, Piltover’s Arcane Academy.',
    powersSummary:
      'Geometric plasma beams that split at 90-degree angles, ground-splitting Void rifts, and a devastating continuous disintegration ray that bypasses all armor.',
    abilities: [
      {
        id: 'vel_p',
        slot: 'Passive',
        name: 'Organic Deconstruction',
        type: 'True Damage Analysis',
        mechanics: 'Every 3rd ability hit against the same hero triggers Deconstruction: 6d8 true damage (ignores resistances and AC) and marks them Researched.',
        description: 'Once Vel’Koz maps a creature’s anatomy, his beams cut directly through shields, armor, and wards.'
      },
      {
        id: 'vel_q',
        slot: 'Q',
        name: 'Plasma Fission',
        type: 'Geometric Beam',
        mechanics: '80 ft. bolt that splits perpendicularly into two 45 ft. bolts: DC 21 DEX save or 5d8 radiant/force damage and slowed.',
        description: 'Calculated with cold mathematical precision, the bolt bifurcates around cover to strike hiding backliners.'
      },
      {
        id: 'vel_w',
        slot: 'W',
        name: 'Void Rift',
        type: 'Delayed Fissure',
        mechanics: '50 ft. line tears open reality (3d8 force), then detonates on initiative count 10 for 5d8 force + psychic (DC 20 DEX).',
        description: 'A glowing purple seam splits the ground open, spilling raw Void fire from beneath.'
      },
      {
        id: 'vel_e',
        slot: 'E',
        name: 'Tectonic Disruption',
        type: 'Blast & Knockup',
        mechanics: '45 ft. range, 15 ft. circle: DC 20 DEX save or 4d8 force damage, knocked prone, and pushed 10 ft. back.',
        description: 'A pulse of telekinetic force erupts underfoot to hurl charging knights away from Vel’Koz’s delicate eye.'
      },
      {
        id: 'vel_r',
        slot: 'R (Ultimate)',
        name: 'Life Form Disintegration Ray',
        type: 'Channeled Annihilation',
        mechanics: 'Recharge 5–6. Sweeps a 90 ft. continuous plasma beam across a 60° arc: DC 22 DEX save or 10d10 force/radiant damage (True Damage to Researched targets).',
        description: 'Vel’Koz’s central iris widens into a blinding magenta furnace, carving glowing trenches across stone and flesh.'
      }
    ],
    signatureItems: ['Ocular Void Focus', 'Deconstruction Lens'],
    lootDrops: ['Void-Touched Optical Core', 'Dissected Rune Schematic', '2,400 Gold Gears'],
    accentColor: 'violet'
  }
];
