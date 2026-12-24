import { Villain } from '../types';

export const VILLAINS_PART_2: Villain[] = [
  {
    id: 'villain_chogath',
    name: "Cho'Gath",
    epithet: 'The Terror of the Void',
    region: 'The Void',
    faction: 'Voidborn Apex',
    archetype: 'Colossal Devourer',
    threatTier: 'World-Ender',
    alignment: 'Chaotic Evil',
    cr: 'CR 21',
    hp: 450,
    ac: 20,
    speed: '35 ft.',
    stats: { str: 28, dex: 10, con: 28, int: 14, wis: 14, cha: 16 },
    resistances: 'Immune to acid, frightened, charmed; Resistant to bludgeoning, piercing, and slashing from non-magical weapons',
    weaknesses: 'Massive titanic frame makes it vulnerable to concentrated mobility, kiting, and percent-HP/armor-shredding relics',
    lair: 'Collapsed Icathian Caverns & Devoured Border Wastes',
    quote: 'Nom, nom, nom... the daylight! It burns!',
    summary: 'An endlessly growing, razor-jawed Void leviathan that converts every creature it devours into denser carapace, greater mass, and world-swallowing hunger.',
    backstory:
      'From the moment Cho’Gath tore through the rift between the Void and Runeterra, it has known only one imperative: consume everything. Unlike mindless Voidlings, Cho’Gath possesses a cruel, mocking intelligence—it delights in the panic of fleeing armies and cities as its colossal chitinous silhouette blots out the horizon.\n\nIts biology is a nightmare of Void adaptation: rather than digesting food for ordinary sustenance, Cho’Gath absorbs matter directly into its own structure, growing larger, harder, and deadlier with every beast, hero, and war-machine swallowed whole. Legends whisper that if left unchecked, Cho’Gath will grow large enough to devour Runeterra itself.',
    motivesAndSchemes:
      'Rampages through frontier garrisons, dragon lairs, and ancient ruins in search of the largest magical creatures to eat and grow ever larger.',
    alliesAndRivals:
      'Kin: Voidborn swarms (Kog’Maw, Rek’Sai, Kha’Zix). Rivals: Aurelion Sol, Jax, Kai’Sa, and every standing army of Valoran.',
    powersSummary:
      'Earth-shattering tectonic spikes, deafening screams that shatter spellcasting, razor-barbed melee cleaves, and an armor-ignoring devouring bite that permanently boosts its size and health.',
    abilities: [
      {
        id: 'cho_p',
        slot: 'Passive',
        name: 'Carnivore',
        type: 'Gluttonous Regeneration',
        mechanics: 'Whenever Cho’Gath slays any creature, it immediately regains 35 HP and refreshes 1 use of Vorpal Spikes.',
        description: 'Every fallen soldier becomes fresh fuel for the beast’s chitinous regeneration.'
      },
      {
        id: 'cho_q',
        slot: 'Q',
        name: 'Rupture',
        type: 'Tectonic Spikes',
        mechanics: '60 ft. range, 20 ft. radius: DC 20 DEX save or 6d8 piercing + bludgeoning, launched 15 ft. into the air, and knocked prone.',
        description: 'Cho’Gath stomps once and obsidian Void-spikes erupt from beneath the party’s feet.'
      },
      {
        id: 'cho_w',
        slot: 'W',
        name: 'Feral Scream',
        type: 'Silencing Roar',
        mechanics: '35 ft. cone: DC 20 CON save or 5d8 thunder + psychic damage and Silenced (cannot cast verbal spells) for 2 rounds.',
        description: 'An abyssal shriek rattles teeth and shreds concentration across the entire frontline.'
      },
      {
        id: 'cho_e',
        slot: 'E',
        name: 'Vorpal Spikes',
        type: 'Barbed Cleave',
        mechanics: 'Next 3 claw attacks launch a 25 ft. wave of bone barbs: +4d6 piercing + necrotic and reduces enemy speed by half.',
        description: 'Jagged purple quills burst from Cho’Gath’s forearms with every sweeping claw blow.'
      },
      {
        id: 'cho_r',
        slot: 'R (Ultimate)',
        name: 'Feast',
        type: 'True Damage Devour',
        mechanics: 'Recharge 5–6. Melee bite (+15 to hit): deals 10d10 true damage (ignores AC bonuses and resistances); if this kills the target, Cho’Gath permanently gains +40 Max HP and grows one size category.',
        description: 'Colossal mandibles snap shut with world-crushing power—and the monster grows visibly taller before the survivors’ eyes.'
      }
    ],
    signatureItems: ['Void-Hardened Leviathan Plates', 'Abyssal Mandibles'],
    lootDrops: ['Colossal Void Chitin (Legendary Armor Material)', 'Heart of Endless Hunger', '3,000 Gold Gears'],
    accentColor: 'violet'
  },
  {
    id: 'villain_malzahar',
    name: 'Malzahar',
    epithet: 'The Prophet of the Void',
    region: 'Shurima',
    faction: 'Cult of the Void / Bel’Veth’s Herald',
    archetype: 'Void Prophet',
    threatTier: 'High Warlord',
    alignment: 'Neutral Evil',
    cr: 'CR 16',
    hp: 235,
    ac: 17,
    speed: '0 ft., Hover 35 ft.',
    stats: { str: 10, dex: 16, con: 18, int: 22, wis: 20, cha: 24 },
    resistances: 'Immune to psychic, charmed, frightened; Void Shift negates the first spell or heavy attack each encounter',
    weaknesses: 'Breaking his concentration during Nether Grasp with ranged stun/knockback frees his immobilized victim',
    lair: 'The Sunken Temples of Icathia & Shuriman Cult Sanctums',
    quote: 'Oblivion awaits.',
    summary: 'A fanatical Shuriman seer broken by tragedy who stared into the Void in Icathia and returned as its ecstatic prophet, leading doomed pilgrims into oblivion.',
    backstory:
      'Born on the sun-scorched streets of Amakra in Shurima, Malzahar was gifted—and cursed—with prophetic sight. Unable to bear the suffering he foresaw for humanity, he wandered into the dead ruins of Icathia hoping for answers. There, peering into the yawning chasm of the Void, his grief was burned away by a terrible cosmic revelation: existence itself was a disease, and the Void was its serene cure.\n\nNow hovering inches above the desert sands with a glowing purple third eye and a curved ceremonial dagger, Malzahar preaches across Shurima, drawing desperate villages into his apocalyptic cult. With the rise of Bel’Veth, he serves as her rapturous herald, sacrificing whole caravans to birth Voidlings and spread the Lavender Sea.',
    motivesAndSchemes:
      'Recruits disillusioned Shuriman settlements into his Void cult and performs mass sacrifices to widen rifts for Bel’Veth’s expansion.',
    alliesAndRivals:
      'Master: Bel’Veth. Minions: Fanatical Void Cultists and Voidling swarms. Rivals: Kassadin (whose family Malzahar’s cult destroyed), Kai’Sa, Taliyah.',
    powersSummary:
      'Mind-melting psychic visions that jump from corpse to living ally, spatial silence portals, relentless Voidling summons, and an inescapable psychic beam that locks down a single hero.',
    abilities: [
      {
        id: 'malz_p',
        slot: 'Passive',
        name: 'Void Shift',
        type: 'Phase Barrier',
        mechanics: 'When untouched for 2 rounds, Malzahar gains a Void Shield that reduces the next hit by 90% and renders him immune to crowd control for 1 turn.',
        description: 'A shimmering purple haze bends reality around the Prophet, shrugging off opening ambush strikes.'
      },
      {
        id: 'malz_q',
        slot: 'Q',
        name: 'Call of the Void',
        type: 'Twin Silence Portals',
        mechanics: '60 ft. range, 25 ft. wide line: DC 19 INT save or 5d8 psychic damage and Silenced for 1 round.',
        description: 'Two tearing violet portals slam beams of madness together from opposite sides, severing arcane speech.'
      },
      {
        id: 'malz_w',
        slot: 'W',
        name: 'Void Swarm',
        type: 'Voidling Summoning',
        mechanics: 'Bonus action: summons 3 ravenous Voidlings (AC 14, HP 28, speed 40 ft., bite 2d6 + 4 piercing) that prioritize targets afflicted with Malefic Visions.',
        description: 'Reality splits at Malzahar’s boots as skittering, hungry Voidlings pour out onto the battlefield.'
      },
      {
        id: 'malz_e',
        slot: 'E',
        name: 'Malefic Visions',
        type: 'Contagious Madness',
        mechanics: '50 ft. range, DC 19 WIS save or 3d8 psychic per turn for 3 rounds; if target dies while afflicted, the curse leaps to the nearest ally and resets duration.',
        description: 'Nightmarish prophecies of annihilation fill the victim’s skull—and leap into their companions the instant they fall.'
      },
      {
        id: 'malz_r',
        slot: 'R (Ultimate)',
        name: 'Nether Grasp',
        type: 'Suppression Beam',
        mechanics: 'Recharge 5–6. Locks a hero within 45 ft. (DC 20 CHA save or Paralyzed/Suppressed for 2 rounds) taking 6d10 psychic/necrotic each round while a 15 ft. Null Zone burns nearby foes for 3d8 necrotic.',
        description: 'Malzahar’s eyes blaze violet, freezing a chosen hero in midair as pure Void gravity crushes their soul.'
      }
    ],
    signatureItems: ['Ceremonial Icathian Kris', 'Prophet’s Shroud of the Void'],
    lootDrops: ['Void-Touched Prophecy Scroll', 'Null-Zone Focus Crystal', '1,500 Gold Gears'],
    accentColor: 'violet'
  },
  {
    id: 'villain_hecarim',
    name: 'Hecarim',
    epithet: 'The Shadow of War',
    region: 'Shadow Isles',
    faction: 'The Iron Order / Black Mist',
    archetype: 'Spectral Cavalry Warlord',
    threatTier: 'High Warlord',
    alignment: 'Lawful Evil',
    cr: 'CR 16',
    hp: 310,
    ac: 19,
    speed: '60 ft. (Spectral Gallop)',
    stats: { str: 24, dex: 16, con: 22, int: 14, wis: 14, cha: 18 },
    resistances: 'Immune to necrotic, poison, frightened, exhausted; Resistant to cold and non-magical weapons',
    weaknesses: 'Difficult terrain wards, pike walls of radiant/relic-stone, and roots break his lethal Warpath charge momentum',
    lair: 'The Shattered Fields of Helia & Coastal Harrowing Raids',
    quote: 'Behold the might of the Shadow Isles.',
    summary: 'A treacherous Camavoran knight-commander fused eternally to his armored warhorse during the Ruination, leading a spectral cavalry charge that tramples the living.',
    backstory:
      'In life, Hecarim was an ambitious, glory-hungry captain of Camavor’s Iron Order who despised weakness and schemed for command. When King Viego sailed to the Blessed Isles seeking a cure for Queen Isolde, it was Hecarim who urged slaughter—personally betraying and impaling his noble superior, Kalista, in the back when she tried to stop the massacre of Helia’s unarmed scholars.\n\nWhen the Ruination exploded outward, the Black Mist punished Hecarim’s brutality by fusing man and steed into a towering spectral centaur of blackened iron and emerald soul-fire. Reveling in his monstrous power, Hecarim rides at the vanguard of every Harrowing, trampling coastal towns in Demacia, Noxus, and Bilgewater under iron hooves.',
    motivesAndSchemes:
      'Leads Black Mist raiding legions across coastal Runeterra, slaughtering garrisons purely for the sadistic thrill of the charge.',
    alliesAndRivals:
      'Master: Viego. Minions: The Spectral Iron Order Cavalry. Sworn Enemy: Kalista (the Spear of Vengeance hunting him across eternity).',
    powersSummary:
      'Blistering cavalry charge momentum converted directly into glaive damage, soul-draining spectral auras, and a terrifying phalanx of ghostly riders that scatters formations.',
    abilities: [
      {
        id: 'hec_p',
        slot: 'Passive',
        name: 'Warpath',
        type: 'Momentum Scaling',
        mechanics: 'Ignores enemy space when moving; gains +1d8 bonus slashing damage on attacks for every 20 ft. moved before striking.',
        description: 'The faster Hecarim gallops, the heavier his blackened glaive cleaves through steel and bone.'
      },
      {
        id: 'hec_q',
        slot: 'Q',
        name: 'Rampage',
        type: 'Whirling Glaive',
        mechanics: '10 ft. radius sweep around Hecarim: 4d8 + 7 slashing + necrotic (no save, attack roll vs. all nearby); consecutive turns increase damage by +1d8.',
        description: 'Hecarim spins his enormous polearm effortlessly without breaking stride.'
      },
      {
        id: 'hec_w',
        slot: 'W',
        name: 'Spirit of Dread',
        type: 'Soul Drain Aura',
        mechanics: '20 ft. aura for 2 rounds: deals 3d8 necrotic per turn to nearby foes and heals Hecarim for 30% of all damage those enemies suffer from any source.',
        description: 'Wailing emerald fire coils around his barding, mending his armor with every wound inflicted nearby.'
      },
      {
        id: 'hec_e',
        slot: 'E',
        name: 'Devastating Charge',
        type: 'Unstoppable Trample',
        mechanics: 'Speed doubles to 120 ft. for 1 turn; next hit deals 6d10 + 7 bludgeoning + necrotic and knocks target back 25 ft. (DC 20 STR save or prone).',
        description: 'Hooves ignite with blazing ghost-flames as Hecarim crashes through shield walls like a battering ram.'
      },
      {
        id: 'hec_r',
        slot: 'R (Ultimate)',
        name: 'Onslaught of Shadows',
        type: 'Spectral Cavalry Charge',
        mechanics: 'Recharge 5–6. Charges 60 ft. flanked by phantom horsemen: all in 20 ft. wide path take 6d10 necrotic (DC 19 DEX) and must pass DC 19 WIS save or flee in Fear for 2 rounds.',
        description: 'A thunderous phalanx of undead knights materializes out of the fog, shattering hero lines in screaming panic.'
      }
    ],
    signatureItems: ['Spectral Halberd of the Iron Order', 'Blackened War-Barding'],
    lootDrops: ['Iron Order Spectral Horseshoe', 'Cursed Camavoran Halberd', '1,700 Gold Gears'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_karthus',
    name: 'Karthus',
    epithet: 'The Deathsinger',
    region: 'Shadow Isles',
    faction: 'Shadow Isles / Kindred’s Apostate',
    archetype: 'Undead Arch-Lich',
    threatTier: 'Cataclysmic',
    alignment: 'Lawful Evil',
    cr: 'CR 18',
    hp: 255,
    ac: 17,
    speed: '0 ft., Hover 35 ft.',
    stats: { str: 10, dex: 14, con: 18, int: 24, wis: 22, cha: 24 },
    resistances: 'Immune to necrotic, poison, charmed, frightened, exhaustion; Death Defied allows him to keep casting even after reaching 0 HP',
    weaknesses: 'Silence effects, counterspells, and mobile formations that dodge his targeted Lay Waste blasts',
    lair: 'The Choir Vaults of Ruined Helia',
    quote: 'Agony, ecstasy, peace. Every passing has a beauty all its own.',
    summary: 'A fanatical former Noxian death-priest who willingly sailed into the Black Mist to become an immortal lich—preaching undeath as glorious liberation through lethal hymns.',
    backstory:
      'Growing up in Noxus’s bleakest slums, Karthus developed a chilling obsession with the moment life crosses into death. Serving in the Kindred’s temples as a death-clerk, he grew convinced that mortal life was merely painful noise—and that undeath was eternal harmony. Hearing tales of the Shadow Isles, Karthus spent his fortune on passage to the cursed shore and marched straight into the Black Mist with open arms.\n\nThe Mist remade him into the Deathsinger: a skeletal, floating cantor wrapped in tattered velvet and glowing soul-chains. Unlike bitter wraiths who hate their curse, Karthus worships it, singing haunting requiems across the sea that can snuff out the heartbeats of mortals miles away.',
    motivesAndSchemes:
      'Seeks to spread the Black Mist across all of Valoran so every living soul may join his silent, immortal choir.',
    alliesAndRivals:
      'Allies: Shadow Isles undead choirs. Rivals: Kindred (who despise his mockery of true death), Yorick, Lucian, Senna.',
    powersSummary:
      'Relentless arcane-necrotic bombardment, magic-shredding spectral walls, a continuous aura of agonizing wails, and a global song of doom that strikes every hero simultaneously.',
    abilities: [
      {
        id: 'kar_p',
        slot: 'Passive',
        name: 'Death Defied',
        type: 'Post-Mortem Lichdom',
        mechanics: 'Upon reaching 0 HP, Karthus remains active as an untargetable spectral choir-master for 2 full turns, freely casting spells (including Requiem) before dissolving.',
        description: 'Slaying his physical shell only frees the Deathsinger to finish his final, devastating verse.'
      },
      {
        id: 'kar_q',
        slot: 'Q',
        name: 'Lay Waste',
        type: 'Delayed Soul Blast',
        mechanics: '2 blasts per turn within 60 ft. (5 ft. radius): DC 20 DEX save or 4d8 necrotic (doubles to 8d8 if only one creature is inside the blast).',
        description: 'Glowing runes of emerald fire bloom underfoot and erupt in razor-focused necrotic detonations.'
      },
      {
        id: 'kar_w',
        slot: 'W',
        name: 'Wall of Pain',
        type: 'Spectral Barrier',
        mechanics: '45 ft. wide ghostly screen for 2 rounds: any hero crossing it has speed reduced by 60% and loses all magic/necrotic resistances (-3 AC vs spells) for 2 rounds.',
        description: 'Screaming spirit-pillars stretch across the room, stripping wards and chilling heroic resolve.'
      },
      {
        id: 'kar_e',
        slot: 'E',
        name: 'Defile',
        type: 'Aura of Agony',
        mechanics: 'Toggleable 20 ft. radius vortex of souls: deals 4d8 necrotic damage to every enemy who enters or starts their turn inside.',
        description: 'A maelstrom of lamenting spirits whirls violently around Karthus’s floating robes.'
      },
      {
        id: 'kar_r',
        slot: 'R (Ultimate)',
        name: 'Requiem',
        type: 'Global Death Hymn',
        mechanics: 'Recharge 6. Channels for 1 full turn (sky beams lock onto EVERY hero regardless of distance): on resolution, every hero takes 9d10 necrotic damage (DC 21 CON for half).',
        description: 'A haunting baritone choir echoes across the sky as pillars of pale turquoise light descend over every hero simultaneously.'
      }
    ],
    signatureItems: ['Crook of the Deathsinger', 'Ledger of Departed Names'],
    lootDrops: ['Sheet Music of the Final Requiem', 'Soul-Resonance Staff', '2,100 Gold Gears'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_evelynn',
    name: 'Evelynn',
    epithet: "Agony's Embrace",
    region: 'Demacia',
    faction: 'Independent Demon',
    archetype: 'Shadow Demon Assassin',
    threatTier: 'High Warlord',
    alignment: 'Chaotic Evil',
    cr: 'CR 15',
    hp: 225,
    ac: 18,
    speed: '40 ft. (Shadow Stalker)',
    stats: { str: 14, dex: 24, con: 16, int: 18, wis: 16, cha: 26 },
    resistances: 'Immune to charmed, frightened, psychic; Invisible in dim light or darkness via Demon Shade',
    weaknesses: 'True Sight, radiant reveal wards, and staying grouped tightly deny her lone-victim ambush kills',
    lair: 'Velvet Back-Alleys & Aristocratic Estates Across Valoran',
    quote: 'Once again, a woman is left unsatisfied.',
    summary: 'A shapeshifting shadow demon born from the mass suffering of the Rune Wars who lures mortals with irresistible beauty solely to feast on their purest agony.',
    backstory:
      'During the catastrophic Rune Wars, when nations burned and millions screamed in torment, a formless wisp of dark shadow drank deep of humanity’s anguish and awoke into sentience. Once the wars ended and suffering grew scarce, Evelynn nearly starved—until she discovered how to craft a breathtaking mortal guise from living shadows.\n\nShe learned that the sweetest pain belongs to those who feel bliss right before the knife twists. Slipping into noble masquerades, dockside inns, and Demacian manors (where she infamously butchered Vayne’s parents), Evelynn seduces the vain, the powerful, and the lonely—only to unravel into spiked shadow-lashers and flay their bodies and souls in rapturous cruelty.',
    motivesAndSchemes:
      'Hunts high-profile nobles, heroes, and joyful celebrations across Runeterra to harvest peak emotional agony—and dreams of sparking a new Rune War to feast forever.',
    alliesAndRivals:
      'Rivals: Vayne (sworn monster-hunter hunting Evelynn for murdering her parents), Sentinels of Light. Fears: Fiddlesticks.',
    powersSummary:
      'Permanent shadow camouflage, hypnotic Allure curses that strip armor and charm victims into walking toward her, twin razor-sharp shadow lashers, and an untargetable crescent execution blink.',
    abilities: [
      {
        id: 'eve_p',
        slot: 'Passive',
        name: 'Demon Shade',
        type: 'Shadow Camouflage',
        mechanics: 'After 1 round without attacking, becomes Invisible outside 15 ft. and regenerates 20 HP per turn up to half max HP.',
        description: 'Evelynn melts effortlessly into evening shadows, slipping past guards and torches unseen.'
      },
      {
        id: 'eve_q',
        slot: 'Q',
        name: 'Hate Spike',
        type: 'Shadow Darts',
        mechanics: '35 ft. dart followed by 3 rapid shadow-spike lines: +12 to hit, 3d8 + 7 piercing + psychic per spike.',
        description: 'Jagged ribbons of violet darkness burst upward through cobblestones along her target’s path.'
      },
      {
        id: 'eve_w',
        slot: 'W',
        name: 'Allure',
        type: 'Seduction Curse',
        mechanics: '60 ft. range: curses a hero for 1 round. When Evelynn hits them next, DC 20 WIS save or Charmed for 1 round (walks helplessly toward her) and suffers -4 AC/magic resistance.',
        description: 'A seductive whispered sigh blooms into a glowing magenta heart above the prey’s head—snapping shut into paralyzed agony.'
      },
      {
        id: 'eve_e',
        slot: 'E',
        name: 'Whiplash',
        type: 'Shadow Lasher Lunge',
        mechanics: 'Lunges 20 ft. to target with both spiked lashers: 5d8 + 7 slashing + psychic (extra +4d8 when breaking Demon Shade stealth).',
        description: 'Two glowing violet tails spear straight through steel breastplates in a single blinding flash.'
      },
      {
        id: 'eve_r',
        slot: 'R (Ultimate)',
        name: 'Last Caress',
        type: 'Execution Blink',
        mechanics: 'Recharge 5–6. Sweeps a massive 25 ft. crescent ahead (6d10 psychic + necrotic, doubled to 12d10 vs targets below 35% HP, DC 20 DEX) and blinks 35 ft. backward untargetable.',
        description: 'Evelynn unveils her true demonic silhouette, carving a lethal violet arc before vanishing cleanly back into the dark.'
      }
    ],
    signatureItems: ['Living Shadow Lashers', 'Velvet Masquerade Veil'],
    lootDrops: ['Shard of Condensed Agony', 'Shadow-Silk Cloak', '1,600 Gold Gears'],
    accentColor: 'rose'
  },
  {
    id: 'villain_nocturne',
    name: 'Nocturne',
    epithet: 'The Eternal Nightmare',
    region: 'Demacia',
    faction: 'Shadow Magic Demon',
    archetype: 'Nightmare Stalker',
    threatTier: 'High Warlord',
    alignment: 'Chaotic Evil',
    cr: 'CR 16',
    hp: 250,
    ac: 18,
    speed: '0 ft., Hover 45 ft.',
    stats: { str: 20, dex: 22, con: 18, int: 16, wis: 18, cha: 22 },
    resistances: 'Immune to psychic, frightened, charmed, necrotic; Shroud of Darkness absorbs 1 spell per round as a reaction',
    weaknesses: 'Bright daylight, dream-ward charms, and sticking back-to-back during Paranoia prevent isolated picks',
    lair: 'The Spirit Dream-Realm & Sleepless Towns of Fossbarrow',
    quote: 'Darkness...',
    summary: 'A primordial shadow-demon born from forbidden Rune War shadow-magic who stalks the dream realm, plunging entire towns into waking darkness before slaughtering sleepers.',
    backstory:
      'When desperate shadow mages during the Rune Wars tore into the spirit realm to assassinate rivals in their sleep, they accidentally spawned a predator of pure dread. Cut off from the physical world until an unwary mage’s nightmares pull him through, Nocturne manifests as a floating silhouette of living obsidian smoke with glowing pale eyes and twin curved arm-blades.\n\nHe haunts settlements like Fossbarrow on the Demacian border, trapping entire villages in a shared waking nightmare where torches fail and every shadow whispers death. Only Lux’s blinding light magic drove him back into the dark—temporarily.',
    motivesAndSchemes:
      'Stalks mages and traumatized heroes in their sleep, feeding on nightmare terror to tear permanently into the waking world.',
    alliesAndRivals:
      'Rivals: Lux, Garen, Shadow Order mystics, Fiddlesticks (greater primordial demon).',
    powersSummary:
      'Blacks out all vision across a battlefield simultaneously, launches across vast distances onto isolated targets, blocks spells with a living shadow veil, and binds victims in psychic terror tethers.',
    abilities: [
      {
        id: 'noc_p',
        slot: 'Passive',
        name: 'Umbra Blades',
        type: 'Shadow Cleave',
        mechanics: 'Every 2nd round, Nocturne’s melee strike sweeps all enemies within 10 ft. for +3d8 psychic/slashing and heals 15 HP per foe hit.',
        description: 'His jagged forearm-blades flare with cold violet shadow, scything through surrounding defenders.'
      },
      {
        id: 'noc_q',
        slot: 'Q',
        name: 'Duskbringer',
        type: 'Shadow Trail',
        mechanics: '60 ft. shadow blade line (4d8 slashing + necrotic, DC 19 DEX): leaves a trail of living dusk that grants Nocturne +20 ft. speed and +4 weapon damage while standing on it.',
        description: 'A ribbon of black ink splits the floor, guiding Nocturne directly to his bleeding quarry.'
      },
      {
        id: 'noc_w',
        slot: 'W',
        name: 'Shroud of Darkness',
        type: 'Spell Shield',
        mechanics: 'Reaction (1/round): negates one hostile spell targeting Nocturne completely and grants him 1 bonus melee attack on his next turn.',
        description: 'Nocturne wraps himself in nightmare mist, drinking an incoming fireball and striking twice as fast.'
      },
      {
        id: 'noc_e',
        slot: 'E',
        name: 'Unspeakable Horror',
        type: 'Nightmare Tether',
        mechanics: '25 ft. range: plants nightmares into a hero’s mind (3d8 psychic); if target stays within 30 ft. at start of Nocturne’s next turn, DC 20 WIS save or Frightened & Paralyzed for 1 round.',
        description: 'Wriggling black tendrils lock onto the hero’s temples as their deepest childhood terrors crawl into the room.'
      },
      {
        id: 'noc_r',
        slot: 'R (Ultimate)',
        name: 'Paranoia',
        type: 'Global Blackout & Ambush',
        mechanics: 'Recharge 5–6. Plunges a 300 ft. area into magical darkness (heroes cannot see beyond 10 ft. or communicate sightlines) for 1 round, then Nocturne rockets up to 150 ft. straight onto any visible hero for 7d10 slashing + psychic.',
        description: 'Every torch dies at once, a chilling voice whispers "Darkness..." in every ear, and twin shadow blades strike from nowhere.'
      }
    ],
    signatureItems: ['Twin Nightmare Forearm Blades', 'Dusk-Ink Cloak'],
    lootDrops: ['Essence of Waking Nightmares', 'Shroud-Iron Bracers', '1,550 Gold Gears'],
    accentColor: 'violet'
  },
  {
    id: 'villain_singed',
    name: 'Singed',
    epithet: 'The Mad Chemist',
    region: 'Zaun',
    faction: 'Independent Zaunite Alchemist (Noxus Contractor)',
    archetype: 'Mad Alchemist',
    threatTier: 'Regional Menace',
    alignment: 'Neutral Evil',
    cr: 'CR 13',
    hp: 245,
    ac: 18,
    speed: '40 ft. (55 ft. with Insanity Potion)',
    stats: { str: 18, dex: 16, con: 22, int: 26, wis: 16, cha: 10 },
    resistances: 'Immune to poison, acid, disease; Advantage on saves against alchemical/chemtech effects',
    weaknesses: 'Never chase Singed through his Poison Trail; ranged containment and wind magic disperse his toxic clouds',
    lair: 'Subterranean Bio-Alchemical Laboratories of Zaun Sump',
    quote: 'Mix, swirl, mix... how about a drink?',
    summary: 'The brilliant, utterly amoral Zaunite alchemist behind Shimmer, Warwick’s monstrous creation, and the chemical weapons that devastated Ionia—pursuing immortality at any human cost.',
    backstory:
      'Once a respected Piltover scholar, Dr. Corin Reveck—now known only as Singed—abandoned academic ethics when he realized morality stood in the way of conquering death itself. Descending into the toxic Sump of Zaun, he pioneered unstable bio-alchemy: mutating human test subjects, engineering the addictive purple mutagen Shimmer, and stitching together the tortured wolf-beast Warwick.\n\nWhen Noxus invaded Ionia, Singed happily sold them alchemical firebombs that turned sacred Ionian groves into blackened wastelands—scarring champions like Master Yi and Riven for life. Wrapped in chemical-stained bandages with a massive pressurized vat strapped to his back, Singed views morality as an evolutionary flaw and treats heroes as intriguing lab specimens.',
    motivesAndSchemes:
      'Conducts grotesque biological experiments to conquer mortality and save his daughter, funding his labs by selling illegal chemical weapons to Chem-Barons and Noxian generals.',
    alliesAndRivals:
      'Past Clients: Silco, Noxian High Command. Victims/Rivals: Warwick, Master Yi, Riven, Vi, Caitlyn, Ekko.',
    powersSummary:
      'Area-denial chemtech warfare: endless clouds of lethal corrosive vapor, super-adhesive alchemical glue, brutal over-the-shoulder throws, and hyper-mutagenic combat elixirs.',
    abilities: [
      {
        id: 'sing_p',
        slot: 'Passive',
        name: 'Noxious Slipstream',
        type: 'Alchemical Reflexes',
        mechanics: 'Whenever Singed passes within 10 ft. of any creature, he gains +15 ft. movement speed until end of turn without provoking opportunity attacks.',
        description: 'Singed drafts effortlessly past lunging swordsmen, laughing behind his respirator.'
      },
      {
        id: 'sing_q',
        slot: 'Q',
        name: 'Poison Trail',
        type: 'Chemtech Hazard',
        mechanics: 'Leaves a 10 ft. wide toxic cloud everywhere he moves (lasts 2 rounds): any enemy entering or starting a turn inside makes DC 18 CON save or takes 4d8 poison + acid damage.',
        description: 'Hissing emerald fumes billow from his back-tank, turning every corridor into a choking death trap.'
      },
      {
        id: 'sing_w',
        slot: 'W',
        name: 'Mega Adhesive',
        type: 'Grounding Sludge',
        mechanics: '45 ft. range, 15 ft. pool: difficult terrain, speed halved, and creatures inside are Grounded (cannot dash, blink, or teleport).',
        description: 'A splashing flask of bubbling alchemical resin glues boots to cobblestones and halts magical escapes.'
      },
      {
        id: 'sing_e',
        slot: 'E',
        name: 'Fling',
        type: 'Chemical Toss',
        mechanics: 'Melee +10 to hit: hurls a hero 20 ft. backward over Singed’s shoulder for 4d10 bludgeoning + acid; if they land in Mega Adhesive, they are Restrained for 1 round (DC 18 STR).',
        description: 'With deceptive mutated strength, Singed hoists armored knights clean over his shield straight into his poison clouds.'
      },
      {
        id: 'sing_r',
        slot: 'R (Ultimate)',
        name: 'Insanity Potion',
        type: 'Chem-Overdrive',
        mechanics: 'Recharge 5–6. Drinks a volatile mutagen for 3 rounds: +3 AC, +15 ft. speed, regenerates 25 HP/turn, +2 spell DC, and Poison Trail inflicts Grievous Wounds (halves enemy healing).',
        description: 'Veins bulge with luminescent green-violet fire as Singed shrugs off fatal wounds and sprints maniacally through the melee.'
      }
    ],
    signatureItems: ['Pressurized Chem-Tank & Respirator', 'Reinforced Alchemical Riot Shield', 'Pure Shimmer Vials'],
    lootDrops: ['Experimental Shimmer Formula', 'Chem-Resistant Mask', '1,200 Gold Gears'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_urgot',
    name: 'Urgot',
    epithet: 'The Dreadnought',
    region: 'Zaun',
    faction: 'Sons of Ur (Zaunite Cult)',
    archetype: 'Chem-Augmented Juggernaut',
    threatTier: 'High Warlord',
    alignment: 'Chaotic Evil',
    cr: 'CR 15',
    hp: 320,
    ac: 20,
    speed: '30 ft. (Spider-Walker Climb)',
    stats: { str: 24, dex: 12, con: 24, int: 16, wis: 16, cha: 18 },
    resistances: 'Immune to poison, frightened, disease; Resistant to fire and non-magical piercing/slashing',
    weaknesses: 'Attacking from angles whose shotgun-knee charges are already spent dramatically lowers his burst output',
    lair: 'The Dredge Sump-Prisons & Collapsed Zaun Chem-Foundries',
    quote: 'You cannot know strength... until you are broken.',
    summary: 'A betrayed former Noxian headsman rebuilt into a six-legged chemtech spider-tank in Zaun’s hellish Dredge prison—preaching violent anarchy where only the strong survive.',
    backstory:
      'Once the most feared executioner of the Noxian Empire, Urgot served Swain’s predecessor with brutal devotion until Swain betrayed him, shipping him in chains to Zaun’s deepest chem-mine prison: the Dredge. Left to rot and suffer under the sadistic Chem-Baroness Voss, Urgot refused to break. Instead, he realized strength was not granted by empires—it was forged through agony.\n\nSparking a bloody prison riot, Urgot forced prison cyber-surgeons to bolt six pneumatic chemtech shotgun-legs and a roaring abdominal grinder directly onto his torso. Now he stalks Zaun’s underbelly at the head of a fanatical cult, hunting Chem-Barons and Piltover elites alike to put every citizen through a lethal "trial of worthiness."',
    motivesAndSchemes:
      'Topples Zaun’s Chem-Barons and Piltover’s enforcers to plunge the Twin Cities into ruthless Darwinian chaos where only the unbroken survive.',
    alliesAndRivals:
      'Followers: The Sons of Ur (chem-scarred zealots). Rivals: Swain, Vi, Caitlyn, Renata Glasc, Piltover Wardens.',
    powersSummary:
      'Six directional shotgun-knees that blast concussive fire, a rapid-fire arm autocannon, a bruising dash-flip, and a horrifying chest-mounted drill-harpoon that reels injured targets straight into his grinder.',
    abilities: [
      {
        id: 'urg_p',
        slot: 'Passive',
        name: 'Echoing Flames',
        type: 'Directional Shotgun-Knees',
        mechanics: '6 directional arcs around Urgot each hold a loaded blast: attacking in a loaded arc triggers a 15 ft. cone for +4d8 fire + piercing (reloads after 2 rounds).',
        description: 'Each of Urgot’s six mechanical spider-legs packs a pressurized chem-shotgun that erupts as he pivots around his quarry.'
      },
      {
        id: 'urg_q',
        slot: 'Q',
        name: 'Corrosive Charge',
        type: 'Chem-Mortar',
        mechanics: '50 ft. range, 10 ft. blast: DC 18 DEX save or 4d8 acid + piercing and speed halved for 1 round.',
        description: 'A pressurized canister of burning Sump-acid detonates to pin fleeing targets in place.'
      },
      {
        id: 'urg_w',
        slot: 'W',
        name: 'Purge',
        type: 'Rotary Autocannon',
        mechanics: 'Fires 4 rapid shots per turn (+11 to hit, 2d8 + 5 piercing each) while walking freely and triggering Echoing Flames on each angle.',
        description: 'His right arm spins into a roaring chem-powered Gatling barrel, chewing through cover and armor.'
      },
      {
        id: 'urg_e',
        slot: 'E',
        name: 'Disdain',
        type: 'Shielded Charge & Throw',
        mechanics: 'Gains 45 Temp HP and charges 25 ft.: collides with a hero (DC 19 STR or 4d10 bludgeoning, thrown behind Urgot, and Stunned 1 round).',
        description: 'Pneumatic pistons hiss as the Dreadnought barrels through spells and slams a hero face-first behind him.'
      },
      {
        id: 'urg_r',
        slot: 'R (Ultimate)',
        name: 'Fear Beyond Death',
        type: 'Chem-Drill Execution',
        mechanics: 'Recharge 5–6. 70 ft. harpoon (+12 to hit, 5d10 piercing): if target falls below 25% HP within 2 rounds, iron chains reel them straight into Urgot’s chest grinder (instant death / DC 22 CON save to survive at 1 HP) and all allies within 30 ft. must save DC 19 WIS or flee in Fear.',
        description: 'A roaring steel harpoon buries itself in the victim’s chest—if their strength falters, the chains reel them shrieking into the grinder.'
      }
    ],
    signatureItems: ['Six-Legged Dredge Exo-Rig', 'Chem-Grinder Core', 'Rotary Autocannon'],
    lootDrops: ['Dredge Pneumatic Piston Core', 'Chem-Baron Bounty Writ', '1,450 Gold Gears'],
    accentColor: 'emerald'
  },
  {
    id: 'villain_renata',
    name: 'Renata Glasc',
    epithet: 'The Chem-Baroness',
    region: 'Zaun',
    faction: 'Glasc Industries (Zaun Chem-Barons)',
    archetype: 'Corporate Crime Lord',
    threatTier: 'Regional Menace',
    alignment: 'Lawful Evil',
    cr: 'CR 12',
    hp: 190,
    ac: 17,
    speed: '30 ft.',
    stats: { str: 10, dex: 16, con: 14, int: 22, wis: 20, cha: 26 },
    resistances: 'Resistant to poison and psychic; Immune to charmed',
    weaknesses: 'Low personal durability if stripped of her bodyguards and Bailout serum; wind/dispel clears Hostile Takeover fumes',
    lair: 'Glasc Industries Tower (Zaun Promenade & Piltover Sun Gates)',
    quote: 'Everyone works for me. Some just don’t know it yet.',
    summary: 'A ruthless, impeccably dressed Zaunite industrialist who turned her murdered parents’ alchemical legacy into a weaponized empire—forcing enemies to slaughter their own allies.',
    backstory:
      'Born to altruistic Zaunite alchemists who healed the poor for free, Renata watched Piltover’s elite merchant clans murder her parents and burn their clinic to protect pharmaceutical profits. Left scarred and missing an arm, Renata swore never to be weak or charitable again.\n\nBuilding Glasc Industries from the ashes, she manufactured luxury chemtech perfumes, prosthetics, and respirators—secretly lacing every product shipped into Piltover with a dormant berserker mutagen awaiting a single radio-chemical trigger. Now one of Zaun’s richest Chem-Barons, she smiles in gold-trimmed velvet while holding the entire upper city hostage by its very lungs.',
    motivesAndSchemes:
      'Acquires total economic ownership over Zaun and Piltover by indebting desperate citizens, blackmailing councilors, and threatening to trigger her hidden chem-mist across Piltover.',
    alliesAndRivals:
      'Resources: Glasc Security Mercenaries, indebted Chem-Barons, compromised Piltover merchants. Rivals: Camille (Clan Ferros), Ekko, Vi, Caitlyn, Urgot.',
    powersSummary:
      'Weaponized luxury chemtech, a hovering decanter drone, a serum that keeps dying allies fighting past death, and a sweeping berserker fog that turns party members violently against one another.',
    abilities: [
      {
        id: 'ren_p',
        slot: 'Passive',
        name: 'Leverage',
        type: 'Corporate Mark',
        mechanics: 'Renata’s pistol marks targets; the next ally who hits a marked hero deals +3d8 bonus poison/psychic damage.',
        description: 'Every shot tags a debtor for collection by her heavily armed security detail.'
      },
      {
        id: 'ren_q',
        slot: 'Q',
        name: 'Handshake',
        type: 'Chem-Grip Gauntlet',
        mechanics: '40 ft. prosthetic beam (+10 to hit): Restrained for 1 round (3d8 force); Renata can hurl the target 15 ft. into another hero, stunning both (DC 18 STR).',
        description: 'Her golden chemtech prosthetic fires a glowing tether that slams rival heroes straight into each other.'
      },
      {
        id: 'ren_w',
        slot: 'W',
        name: 'Bailout',
        type: 'Undying Serum',
        mechanics: 'Injects an ally (or herself) for 2 rounds: +15 ft. speed, +1 extra attack, and if reduced to 0 HP they stay alive fighting for 1 extra round—if they score a takedown, they revive at 35% HP.',
        description: 'Death is no excuse to default on a Glasc Industries contract.'
      },
      {
        id: 'ren_e',
        slot: 'E',
        name: 'Loyalty Program',
        type: 'Chem-Rockets',
        mechanics: '50 ft. twin rockets: allies passed through gain 35 Temp HP; enemies hit take 4d8 poison damage and are slowed.',
        description: 'Her floating filigree decanter launches twin golden-violet canisters of invigorating—or corrosive—perfume.'
      },
      {
        id: 'ren_r',
        slot: 'R (Ultimate)',
        name: 'Hostile Takeover',
        type: 'Berserker Mutagen Cloud',
        mechanics: 'Recharge 5–6. 60 ft. wide sweeping wave of pink-gold mist: DC 19 WIS save or Berserk for 1 full round—affected heroes must immediately attack their nearest ally at double attack speed.',
        description: 'Renata unleashes her signature aerosol, watching calmly as lifelong companions draw steel against one another.'
      }
    ],
    signatureItems: ['Glasc Decanter Drone', 'Gold-Inlaid Chemtech Prosthetic', 'Master Debt Ledger'],
    lootDrops: ['Glasc Industries Prototype Respirator', 'Antidote Cipher to Piltover Mist', '2,500 Gold Gears'],
    accentColor: 'amber'
  },
  {
    id: 'villain_jhin',
    name: 'Jhin',
    epithet: 'The Virtuoso',
    region: 'Ionia',
    faction: 'Independent Assassin (Formerly Ionian Cabal)',
    archetype: 'Theatrical Sniper-Killer',
    threatTier: 'Regional Menace',
    alignment: 'Chaotic Evil',
    cr: 'CR 14',
    hp: 195,
    ac: 18,
    speed: '35 ft.',
    stats: { str: 12, dex: 26, con: 14, int: 22, wis: 18, cha: 24 },
    resistances: 'Advantage on Stealth, Performance, and Initiative rolls; immune to charmed',
    weaknesses: 'Must reload Whisper after every 4th shot; closing into tight melee disrupts his theatrical staging',
    lair: 'Abandoned Ionian Opera Houses & Piltover Grand Theaters',
    quote: 'In carnage, I bloom, like a flower in the dawn.',
    summary: 'A chilling, masked Ionian psychopath who believes murder is high art—obsessed with the number four and wielding a Hextech-modified hand-cannon that turns victims into macabre sculptures.',
    backstory:
      'Known in whispered Ionian legends as the Golden Demon, Khada Jhin terrorized the southern provinces for years, leaving victims arranged in grotesque, blooming tableaux until Master Kusho, Zed, and Shen finally captured him. Locked away in Tuula Prison, Jhin was secretly released by shadowy Ionian nationalists during the Noxian war and outfitted with Kashuri armory technology—including his modular gun, Whisper.\n\nEscaping his handlers’ leash, Jhin now treats all of Ionia, Piltover, and Zaun as his personal stage. Wearing a smiling ivory mask, he composes murder like a four-act opera, setting lotus traps, leaving mocking clues for investigators like Camille and Shen, and ensuring every finale ends on the fourth, perfect shot.',
    motivesAndSchemes:
      'Orchestrates elaborate four-part assassinations of beloved heroes, diplomats, and artists to craft what he considers his ultimate masterpiece.',
    alliesAndRivals:
      'Rivals: Zed, Shen (traumatized from hunting him), Camille (in Piltover), Akali.',
    powersSummary:
      'Pinpoint long-range sniper precision, bouncing shrapnel grenades, invisible blooming lotus mines, and a four-shot theatrical sniper curtain call that executes wounded targets.',
    abilities: [
      {
        id: 'jhin_p',
        slot: 'Passive',
        name: 'Whisper (Fourth Shot)',
        type: 'Guaranteed Execution Crit',
        mechanics: 'Fires 4 rounds before reloading. Every 4th shot is an automatic Critical Hit dealing 6d10 + missing-HP bonus piercing damage and granting Jhin +20 ft. speed.',
        description: 'One... two... three... FOUR. The final chamber of Whisper sings with lethal crimson perfection.'
      },
      {
        id: 'jhin_q',
        slot: 'Q',
        name: 'Dancing Grenade',
        type: 'Bouncing Canister',
        mechanics: '45 ft. range: bounces across up to 4 targets (3d8 piercing/fire); each kill along the bounce increases subsequent damage by +2d8.',
        description: 'A gilded brass canister pirouettes from soldier to soldier, growing deadlier with every body it drops.'
      },
      {
        id: 'jhin_w',
        slot: 'W',
        name: 'Deadly Flourish',
        type: 'Long-Range Root Shot',
        mechanics: '150 ft. line (+12 to hit): 4d10 piercing; if target took damage from Jhin or a Lotus Trap within the last round, DC 19 DEX save or Rooted/Restrained for 1 round.',
        description: 'Jhin snaps his cane-rifle across the theater, pinning a fleeing actor dead in the spotlight.'
      },
      {
        id: 'jhin_e',
        slot: 'E',
        name: 'Captive Audience',
        type: 'Lotus Trap',
        mechanics: 'Places invisible mechanical lotus traps (DC 20 Perception). Triggering slows by half for 1 round before exploding in a 15 ft. crimson blossom for 6d8 force + fire (DC 19 DEX).',
        description: 'Delicate brass petals unfurl beneath an unsuspecting foot—and detonate in a dazzling burst of dark magic.'
      },
      {
        id: 'jhin_r',
        slot: 'R (Ultimate)',
        name: 'Curtain Call',
        type: 'Four-Shot Sniper Finale',
        mechanics: 'Recharge 5–6. Assembles Whisper into a 250 ft. shoulder-mounted cannon and fires 4 massive piercing rounds (1 per turn or 2 per turn in boss mode): 5d10 piercing + slow each; the 4th shot deals double critical damage.',
        description: 'Violin strings swell in the rafters as Jhin frames the entire battlefield in his gilded sniper sights.'
      }
    ],
    signatureItems: ['Whisper (Kashuri Modular Sniper-Pistol)', 'Mask of the Golden Demon', 'Lotus Trap Canisters'],
    lootDrops: ['Kashuri Precision Barrel', 'Signed Playbill of the Fourth Act', '1,650 Gold Gears'],
    accentColor: 'crimson'
  }
];
