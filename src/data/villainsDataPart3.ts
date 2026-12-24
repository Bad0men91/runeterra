import { Villain } from '../types';

export const VILLAINS_PART_3: Villain[] = [
  {
    id: 'villain_zed',
    name: 'Zed',
    epithet: 'The Master of Shadows',
    region: 'Ionia',
    faction: 'The Order of Shadow',
    archetype: 'Shadow Assassin',
    threatTier: 'High Warlord',
    alignment: 'Lawful Evil',
    cr: 'CR 15',
    hp: 230,
    ac: 19,
    speed: '45 ft.',
    stats: { str: 16, dex: 26, con: 16, int: 18, wis: 18, cha: 18 },
    resistances: 'Resistant to necrotic and slashing; Evasion (takes 0 damage on successful DEX saves)',
    weaknesses: 'Stasis/invulnerability (Zhonya’s Hourglass) or shields timed against Death Mark’s delayed pop nullify his lethal assassination burst',
    lair: 'The Shadow-Corrupted Monastery of the Kinkou, Ionia',
    quote: 'The unseen blade is the deadliest.',
    summary: 'The ruthless grandmaster of the Order of Shadow who broke open the Kinkou’s forbidden tear-box, slaughtering his former master’s followers to militarize Ionia with dark shadow magic.',
    backstory:
      'Raised as an orphan inside the Kinkou Order alongside Shen, Zed burned with frustration as Noxian armies invaded Ionia while the Kinkou preached pacifist balance. Secretly breaking into the temple’s sealed vault, Zed unlocked a black box of forbidden shadow ichor—and learned to bend living darkness into deadly clones.\n\nBanished by Master Kusho, Zed returned at the head of militant acolytes, seizing the temple and establishing the Order of Shadow. Convinced that only ruthless, merciless strength can protect Ionia from foreign empires, Zed assassinates traitors, drains ancient Vastayan magic reserves to fuel his shadow wells, and eliminates anyone standing in his order’s way.',
    motivesAndSchemes:
      'Expands the Order of Shadow across Ionia, hunts Noxian collaborators and Vastayan rebels alike, and extracts dark shadow-ichor from Ionian ley-lines.',
    alliesAndRivals:
      'Disciples: Kayn, Shadow Acolytes. Rivals: Shen, Akali, Xayah & Rakan (whose magic his order steals), Jhin.',
    powersSummary:
      'Instantaneous shadow-clone swapping, mirrored shuriken volleys, blade spins that slice from multiple angles at once, and a delayed shadow execution mark.',
    abilities: [
      {
        id: 'zed_p',
        slot: 'Passive',
        name: 'Contempt for the Weak',
        type: 'Execution Strike',
        mechanics: 'Melee strikes against targets below 50% HP deal an extra +4d8 necrotic damage (once per target every 2 rounds).',
        description: 'Zed senses faltering breath instantly, driving his twin wrist-blades through weakened armor.'
      },
      {
        id: 'zed_q',
        slot: 'Q',
        name: 'Razor Shuriken',
        type: 'Mirrored Projectile',
        mechanics: '50 ft. line (+12 to hit): 3d8 + 7 slashing; every active Living Shadow simultaneously throws an identical shuriken toward the target.',
        description: 'Spinning black-steel stars converge from three angles at once, leaving nowhere to raise a shield.'
      },
      {
        id: 'zed_w',
        slot: 'W',
        name: 'Living Shadow',
        type: 'Shadow Clone & Swap',
        mechanics: 'Bonus action: projects a shadow clone up to 40 ft. away for 2 rounds that mimics Q and E; Zed may swap places with any shadow as a free reaction.',
        description: 'Zed blurs into ink and reappears behind the party’s mage before their spell finishes.'
      },
      {
        id: 'zed_e',
        slot: 'E',
        name: 'Shadow Slash',
        type: 'Whirling Wrist-Blades',
        mechanics: '10 ft. burst around Zed and all shadows: 3d10 + 7 slashing; hits from a shadow slow target’s speed by half.',
        description: 'Twin serrated gauntlets spin in a dark arc, crippling tendons and closing escape routes.'
      },
      {
        id: 'zed_r',
        slot: 'R (Ultimate)',
        name: 'Death Mark',
        type: 'Delayed Assassination',
        mechanics: 'Recharge 5–6. Turns untargetable, dashes behind a hero within 40 ft., leaves a shadow behind, and applies Death Mark: at end of next round the mark detonates for 4d10 necrotic + 50% of all damage Zed dealt to them while marked.',
        description: 'A hollow laugh echoes as crossed crimson shadows X-mark the victim’s chest—and detonate seconds after Zed has already walked away.'
      }
    ],
    signatureItems: ['Twin Shadow Wrist-Blades', 'Helm of the Shadow Master', 'Vial of Forbidden Shadow Ichor'],
    lootDrops: ['Shadow-Forged Shuriken Set', 'Order of Shadow Scroll', '1,500 Gold Gears'],
    accentColor: 'crimson'
  },
  {
    id: 'villain_gangplank',
    name: 'Gangplank',
    epithet: 'The Saltwater Scourge',
    region: 'Bilgewater',
    faction: 'Reaver King Loyalists',
    archetype: 'Brutal Pirate Overlord',
    threatTier: 'Regional Menace',
    alignment: 'Chaotic Evil',
    cr: 'CR 14',
    hp: 255,
    ac: 18,
    speed: '35 ft.',
    stats: { str: 20, dex: 18, con: 20, int: 18, wis: 16, cha: 20 },
    resistances: 'Resistant to fire and poison; Remove Scurvy cleanses stuns, charms, poisons, and paralyses instantly',
    weaknesses: 'Destroying his chained Powder Kegs before he shoots them cuts off his explosive armor-shredding AoE',
    lair: 'The Dead Pool’s Salvaged War-Galleon & Bilgewater Slaughter Docks',
    quote: 'Neither the flames nor the depths could claim me.',
    summary: 'The deposed, viciously sadistic former Reaver King of Bilgewater—surviving Miss Fortune’s betrayal with a brutal iron prosthetic arm and plotting to drown the port in cannonfire.',
    backstory:
      'For decades, Gangplank ruled Bilgewater through pure terror, extortion, and brutality—stealing Swain’s own flagship, carving scrimshaw trophies into bone, and murdering rivals’ families (including Miss Fortune’s mother). Even when Sarah Fortune blew his flagship the Dead Pool to splinters and left him for dead in the harbor, Gangplank refused to drown.\n\nDragged half-burnt from the sea, he bolted a jagged brass-and-iron cybernetic arm onto his severed stump, endured the agonizing Trial of Nagakabouros, and vanished into the shadowed coves of the Serpent Isles. Now he gathers cutthroat crews and stolen Noxian gunpowder to reclaim Bilgewater in blood and flame.',
    motivesAndSchemes:
      'Raids Piltover and Noxian shipping lanes to bankroll an armada capable of burning Miss Fortune’s rule to cinders and reclaiming his pirate throne.',
    alliesAndRivals:
      'Allies: Ruthless Serpent Isles pirates, coerced Buhru smugglers. Rivals: Miss Fortune (blood feud), Swain (whose Leviathan flagship he stole), Graves, Twisted Fate.',
    powersSummary:
      'Flaming cutlass duels, black-powder flintlock executions, chained keg detonations that ignore half of heavy armor, scurvy-curing grit, and ship-mounted orbital cannon barrages.',
    abilities: [
      {
        id: 'gp_p',
        slot: 'Passive',
        name: 'Trial by Fire',
        type: 'Blazing Cutlass',
        mechanics: 'Every 2 rounds (or when detonating a barrel), next melee cutlass hit ignites the target for +4d8 true fire damage over 1 round and grants +15 ft. speed.',
        description: 'Gangplank drags his burning saber across steel, lighting armor oil and cloth ablaze.'
      },
      {
        id: 'gp_q',
        slot: 'Q',
        name: 'Parrrley',
        type: 'Flintlock Plunder',
        mechanics: '45 ft. pistol shot (+11 to hit): 4d8 + 5 piercing; crits on 19–20 and steals 25 Silver Serpents on a knockdown.',
        description: 'A heavy silver-inlaid flintlock barks through sea smoke, punching cleanly through breastplates.'
      },
      {
        id: 'gp_w',
        slot: 'W',
        name: 'Remove Scurvy',
        type: 'Iron Grit Cleanse',
        mechanics: 'Bonus action (2/encounter): bites into a Bilgewater blood-orange, instantly ending all stuns, roots, poisons, charms, and fears while restoring 45 HP.',
        description: 'No mage’s hex or assassin’s venom holds the Saltwater Scourge for long.'
      },
      {
        id: 'gp_e',
        slot: 'E',
        name: 'Powder Keg',
        type: 'Chained Explosives',
        mechanics: 'Places black-powder barrels (AC 12, HP 1) up to 40 ft. away; shooting one chains explosions across all barrels within 20 ft. for 7d8 fire + bludgeoning (ignores half of armor AC bonuses, DC 19 DEX).',
        description: 'A single flintlock spark sets off a rolling chain of Bilgewater gunpowder kegs across the deck.'
      },
      {
        id: 'gp_r',
        slot: 'R (Ultimate)',
        name: 'Cannon Barrage',
        type: 'Broadside Bombardment',
        mechanics: 'Recharge 6. Signals his offshore galleon to shell a 35 ft. radius anywhere outdoors for 2 rounds: 5d10 fire + bludgeoning per round (DC 19 DEX) and difficult terrain.',
        description: 'A piercing whistle splits the salt air—seconds later, dozens of screaming iron cannonballs rain down from the clouds.'
      }
    ],
    signatureItems: ['Flaming Bilgewater Cutlass', 'Heavy Flintlock Pistol', 'Prosthetic Iron-Grip Arm'],
    lootDrops: ['Reaver King’s Silver Serpent Chest (1,800 Gold Gears)', 'Dreadnova Gunpowder Flask', 'Scrimshaw Compass'],
    accentColor: 'amber'
  },
  {
    id: 'villain_sylas',
    name: 'Sylas',
    epithet: 'The Unshackled',
    region: 'Demacia',
    faction: 'The Mage Rebellion',
    archetype: 'Spell-Stealing Revolutionary',
    threatTier: 'High Warlord',
    alignment: 'Chaotic Evil',
    cr: 'CR 15',
    hp: 270,
    ac: 18,
    speed: '35 ft.',
    stats: { str: 20, dex: 16, con: 20, int: 18, wis: 16, cha: 22 },
    resistances: 'Resistant to all arcane/spell damage (Petricite chains absorb magical force)',
    weaknesses: 'Anti-healing effects neutralize Kingslayer; denying him access to high-tier caster Ultimates limits Hijack',
    lair: 'Snow-Swept Rebel Encampments on the Demacia–Freljord Border',
    quote: 'No more cages! Burn the crown, shatter the throne!',
    summary: 'A vengeful Demacian mage imprisoned for fifteen years in magic-draining Petricite shackles who broke free to turn Demacia’s own magic against its kings—and burn the monarchy to ash.',
    backstory:
      'Born with the rare gift to see hidden magic in others, young Sylas was recruited by Demacia’s Mageseekers to sniff out fellow mages—until a mission gone tragically wrong led the Mageseekers to lock him in solitary darkness for fifteen years, bound in heavy Petricite shackles meant to suppress his power.\n\nInstead, by befriending and manipulating the compassionate noblewoman Luxanna Crownguard, Sylas studied ancient scrolls and discovered Petricite did not destroy magic—it stored it. On the day of his execution, he siphoned Lux’s radiant power through his chains, blew open the citadel, and ignited a bloody civil war across Demacia. Consumed by righteous fury that has hardened into ruthless fanaticism, he now raids Freljordian tribes for Iceborn magic to fuel his final assault on the Great City of Demacia.',
    motivesAndSchemes:
      'Topples Demacian noble houses, assassinates Mageseekers, and hunts ancient relics and Iceborn sorcerers to tear down the throne of Jarvan IV.',
    alliesAndRivals:
      'Allies: Rebel Mages, Winter’s Claw raiders (uneasy pact). Rivals: Jarvan IV, Garen, Lux (betrayed former friend), Demacian Mageseekers.',
    powersSummary:
      'Heavy Petricite chain flailing charged with stolen arcane energy, brutal life-draining lunges, grappling gap-closers, and the terrifying ability to hijack any hero’s signature spell or Ultimate.',
    abilities: [
      {
        id: 'syl_p',
        slot: 'Passive',
        name: 'Petricite Burst',
        type: 'Arcane Chain Cleave',
        mechanics: 'After every ability cast, Sylas’s next melee attack whips his glowing chains in a 10 ft. radius for 3d10 + 6 force + bludgeoning damage.',
        description: 'Stolen magic crackles violently along white stone links, turning heavy prison shackles into glowing flails.'
      },
      {
        id: 'syl_q',
        slot: 'Q',
        name: 'Chain Lash',
        type: 'Intersecting Slam',
        mechanics: '30 ft. reach: crosses both chains for 3d8 bludgeoning, then the intersection erupts 1 beat later for 5d8 force (DC 19 DEX).',
        description: 'Two heavy Petricite chains cross in an X, discharging a delayed blast of stored arcane energy.'
      },
      {
        id: 'syl_w',
        slot: 'W',
        name: 'Kingslayer',
        type: 'Life-Siphoning Lunge',
        mechanics: 'Lunges 20 ft. to a target (+11 to hit): deals 5d8 + 5 force damage and heals Sylas for 40 HP (doubled to 80 HP if Sylas is below 40% HP).',
        description: 'Sylas leaps through steel guards with savage ferocity, drinking raw vitality from his royal foes.'
      },
      {
        id: 'syl_e',
        slot: 'E',
        name: 'Abscond / Abduct',
        type: 'Chain Grapple',
        mechanics: 'Dashes 15 ft. then fires his chain 35 ft. (+11 to hit): pulls himself directly into the hero for 4d8 bludgeoning and knocks them airborne/prone (DC 19 STR).',
        description: 'His shackles shoot outward like harpoons, dragging the revolutionary straight into the backline.'
      },
      {
        id: 'syl_r',
        slot: 'R (Ultimate)',
        name: 'Hijack',
        type: 'Spell Theft',
        mechanics: 'Recharge 4–6. Targets any hero within 60 ft.: copies their highest-tier spell, class Ultimate, or signature power and immediately casts it against the party using DC 20.',
        description: 'Glowing blue-gold runes strip straight off a hero’s crest into Sylas’s chains—turning the party’s greatest weapon back on themselves.'
      }
    ],
    signatureItems: ['Shattered Petricite Shackles', 'Stolen Mageseeker Compendium'],
    lootDrops: ['Charged Petricite Chain-Link', 'Rebel Manifesto & Cipher', '1,400 Gold Gears'],
    accentColor: 'cyan'
  },
  {
    id: 'villain_shaco',
    name: 'Shaco',
    epithet: 'The Demon Jester',
    region: 'Runeterra',
    faction: 'None (Rogue Dark Marionette)',
    archetype: 'Sadistic Trickster Assassin',
    threatTier: 'Regional Menace',
    alignment: 'Chaotic Evil',
    cr: 'CR 13',
    hp: 185,
    ac: 18,
    speed: '40 ft.',
    stats: { str: 14, dex: 24, con: 14, int: 18, wis: 14, cha: 22 },
    resistances: 'Immune to poisoned, frightened, charmed; Immune to sneak-attack surprises',
    weaknesses: 'Area-of-effect sweepers and Truesight reveal his invisible Deceive blinks and Jack-in-the-Box traps',
    lair: 'Abandoned Royal Nurseries, Dark Carnivals & Foggy Alleys',
    quote: 'Why so serious? The joke’s on you!',
    summary: 'A cursed, grinning marionette once crafted as a lonely prince’s plaything, twisted by dark magic into a giggling murder-doll that treats slaughter as slapstick comedy.',
    backstory:
      'Long ago, an enchanted jester puppet was carved to comfort a grieving young prince. Whether through black sorcery, abandonment, or demonic possession, the toy awoke with a warped, giggling hunger for cruelty. Where Shaco goes, laughter echoes down empty corridors—followed swiftly by poisoned daggers in the back and screaming spring-loaded horrors.\n\nNo guild claims him, no throne commands him, and no treasure satisfies him. Shaco stalks camps, noble estates, and dark crossroads purely to turn solemn heroes into punchlines, splitting himself into identical cackling dolls so victims never know which knife is real until the decoy explodes in their faces.',
    motivesAndSchemes:
      'Treats adventuring parties like living toys—luring scouts into trapped rooms, swapping camp supplies with poisoned trinkets, and ambushing weakened stragglers.',
    alliesAndRivals:
      'Allies: None. Rivals: Anyone unfortunate enough to hear bells jingling in the dark.',
    powersSummary:
      'Invisible puff-of-smoke teleports, lethal backstabs, fear-inducing spring-loaded Jack-in-the-Box turrets, venomous shivs, and an exploding Hallucinate clone.',
    abilities: [
      {
        id: 'sha_p',
        slot: 'Passive',
        name: 'Backstab',
        type: 'Ambush Critical',
        mechanics: 'Whenever Shaco strikes a creature from behind or from stealth, the hit deals an automatic +4d8 piercing damage.',
        description: 'A quiet giggle behind your ear is the last sound before twin serrated daggers slip between shoulder blades.'
      },
      {
        id: 'sha_q',
        slot: 'Q',
        name: 'Deceive',
        type: 'Invisible Smoke Blink',
        mechanics: 'Bonus action: teleports 30 ft. in a puff of orange smoke and turns Invisible for 1 round; next strike out of stealth automatically critically hits.',
        description: 'He vanishes from thin air—leaving only a mocking puff of circus smoke.'
      },
      {
        id: 'sha_w',
        slot: 'W',
        name: 'Jack in the Box',
        type: 'Fear Trap Turret',
        mechanics: 'Places invisible spring-loaded boxes (DC 19 Perception). When approached within 10 ft., springs open: DC 18 WIS save or Frightened for 1 round while firing 3d6 psychic/piercing bolts each turn.',
        description: 'A cheerful music-box tune chimes right before a screaming jack-in-the-box erupts at ankle height.'
      },
      {
        id: 'sha_e',
        slot: 'E',
        name: 'Two-Shiv Poison',
        type: 'Venomous Dagger',
        mechanics: '45 ft. thrown dagger (+11 to hit): 4d8 piercing + poison (extra +3d8 vs targets below 35% HP) and slows speed by half.',
        description: 'A dripping green-edged shiv sinks cleanly into fleeing backs.'
      },
      {
        id: 'sha_r',
        slot: 'R (Ultimate)',
        name: 'Hallucinate',
        type: 'Exploding Decoy Twin',
        mechanics: 'Recharge 5–6. Vanishes briefly and spawns an identical clone (HP 75, deals 75% damage). When the clone dies, it explodes for 6d10 force + psychic (DC 19 DEX) and drops 3 active Jack-in-the-Boxes.',
        description: 'Two identical jesters bow in unison—killing the wrong one fills the room with screaming boxes and shrapnel.'
      }
    ],
    signatureItems: ['Twin Serrated Jester Shivs', 'Cursed Music-Box'],
    lootDrops: ['Cursed Jester Bell', 'Smoke-Blink Vial', '1,150 Gold Gears'],
    accentColor: 'rose'
  },
  {
    id: 'villain_veigar',
    name: 'Veigar',
    epithet: 'The Tiny Master of Evil',
    region: 'Bandle City',
    faction: 'Self-Proclaimed Dark Overlord',
    archetype: 'Cosmic Dark Sorcerer',
    threatTier: 'High Warlord',
    alignment: 'Chaotic Evil',
    cr: 'CR 16',
    hp: 195,
    ac: 16,
    speed: '25 ft.',
    stats: { str: 8, dex: 16, con: 14, int: 26, wis: 14, cha: 18 },
    resistances: 'Resistant to force, psychic, and radiant cosmic energy',
    weaknesses: 'Tiny fragile Yordle frame; blinking out of his Event Horizon cage exposes him rapidly to melee bursts',
    lair: 'The Spiked Obsidian Tower of Bolbok (Northern Valoran)',
    quote: 'Know that if the tables were turned, I would show you NO mercy!',
    summary: 'An eccentric, fiercely proud Yordle sorcerer tortured into madness centuries ago by Mordekaiser—wielding genuinely apocalyptic celestial dark matter while hilariously trying to prove he is the most evil villain alive.',
    backstory:
      'Long ago, Veigar was an enthusiastic young Yordle fascinated by celestial magic who wandered out of Bandle City to study the stars—only to be captured by the Iron Revenant, Mordekaiser. Chained inside the Immortal Bastion for centuries, Veigar was forced to weave dark enchantments for the tyrant until isolation shattered his Yordle spirit.\n\nWhen Mordekaiser fell, Veigar escaped—permanently traumatized, wearing oversized spiked armor and a giant wizard hat, utterly convinced that to never be victimized again he must become the greatest Evil Overlord in history. Ironically, his "evil schemes" often accidentally wipe out worse warlords and bandits who dared claim they were more wicked than him—though anyone mocking his height quickly learns his falling stars and primordial blasts can vaporize castles.',
    motivesAndSchemes:
      'Conquers rival villains’ fortresses, demands tribute in dramatic speeches, and relentlessly hoards cosmic arcane power to ensure no tyrant can ever cage him again.',
    alliesAndRivals:
      'Rivals: Mordekaiser (deep trauma & sworn rival), Bandle City scouts, any warlord claiming to be "more evil" than him.',
    powersSummary:
      'Infinitely scaling cosmic sorcery, gravitational Event Horizon cages that stun anyone touching the rim, falling slabs of dark matter, and an execution blast that obliterates wounded heroes.',
    abilities: [
      {
        id: 'veig_p',
        slot: 'Passive',
        name: 'Phenomenal Evil Power',
        type: 'Infinite Arcane Scaling',
        mechanics: 'Every time Veigar hits a hero with a spell, he gains 1 Evil Stack (+2 flat bonus damage on all spells for the rest of the encounter, stacking infinitely).',
        description: 'Cackling wildly, Veigar grows visibly more luminous with purple star-fire the longer the fight drags on.'
      },
      {
        id: 'veig_q',
        slot: 'Q',
        name: 'Baleful Strike',
        type: 'Piercing Dark Bolt',
        mechanics: '60 ft. bolt hitting up to 2 targets in a line (+12 to hit): 4d8 + 6 force/necrotic damage.',
        description: 'A crackling ribbon of violet cosmos zips through two heroes at once.'
      },
      {
        id: 'veig_w',
        slot: 'W',
        name: 'Dark Matter',
        type: 'Falling Meteorite',
        mechanics: '70 ft. range, 15 ft. circle (lands at end of turn): DC 20 DEX save or 8d10 force + radiant damage.',
        description: 'Veigar rips a chunk of pure compressed starlight out of the night sky to flatten caged foes.'
      },
      {
        id: 'veig_e',
        slot: 'E',
        name: 'Event Horizon',
        type: 'Spatial Stun Cage',
        mechanics: '60 ft. range, 20 ft. diameter glowing ring lasting 2 rounds: any creature touching or attempting to dash across the rim makes DC 20 WIS save or is Stunned for 1 full round.',
        description: 'Five jagged cosmic pillars twist space into an inescapable purple playpen.'
      },
      {
        id: 'veig_r',
        slot: 'R (Ultimate)',
        name: 'Primordial Burst',
        type: 'Arcane Execution',
        mechanics: 'Recharge 5–6. 50 ft. targeted blast (no attack roll, DC 21 CON for half): 8d10 force damage, escalating up to 16d10 against heroes below 35% HP.',
        description: 'A blinding nova of pure star-fire erases wounded champions in a single theatrical snap of his tiny gauntlets.'
      }
    ],
    signatureItems: ['Celestial Iron Staff', 'Spiked Gauntlets of Doom', 'Oversized Sorcerer Hat'],
    lootDrops: ['Vial of Condensed Dark Matter', 'Veigar’s "100% Evil" Spellbook', '1,700 Gold Gears'],
    accentColor: 'violet'
  },
  {
    id: 'villain_rhaast',
    name: 'Rhaast (Darkin Kayn)',
    epithet: 'The Darkin Scythe',
    region: 'Ionia',
    faction: 'The Darkin / Corrupted Order of Shadow',
    archetype: 'Darkin Reaper',
    threatTier: 'Cataclysmic',
    alignment: 'Chaotic Evil',
    cr: 'CR 18',
    hp: 340,
    ac: 19,
    speed: '40 ft. (Walks Through Solid Walls)',
    stats: { str: 24, dex: 20, con: 22, int: 15, wis: 15, cha: 18 },
    resistances: 'Immune to necrotic, frightened, charmed; Heals for 35% of all ability damage dealt; Shadow Step walks effortlessly through solid stone walls',
    weaknesses: 'Anti-healing curses (Grievous Wounds) and separating him from multi-target melee clumps deny his massive scythe sustain',
    lair: 'Blood-Stained Ionian Shrines & Noxian Border Citadels',
    quote: 'Kayn weeps in the abyss between oblivions. Idiot.',
    summary: 'An ancient, bloodthirsty Darkin weapon who overwhelmed the ambitious shadow assassin Shieda Kayn—merging Darkin hemomancy with shadow-walking wall-phasing into an unkillable crimson reaper.',
    backstory:
      'Captured by Noxian soldiers and stolen back by Zed’s most ruthless apprentice, Shieda Kayn, the sentient Darkin scythe Rhaast waited patiently for a host arrogant enough to believe he could master a fallen god. Every day Kayn wielded the living eye-studded scythe, Rhaast whispered promises of unstoppable slaughter while his crimson corruption crept up Kayn’s arm.\n\nIn the darkest timeline—or during a decisive boss turn in your campaign—Rhaast wins the battle of wills, consuming Kayn’s soul completely and morphing his body into a horned, obsidian-and-crimson Darkin war-fiend. Retaining Kayn’s forbidden ability to walk directly through fortress walls, Rhaast now carves a laughing trail of gore across Ionia to reunite with his Darkin brethren.',
    motivesAndSchemes:
      'Slaughters armies and Ionian guardians to awaken other dormant Darkin weapons and unleash a second Darkin War across Runeterra.',
    alliesAndRivals:
      'Darkin Kin: Aatrox, Varus, Naafiri. Rivals: Zed (whose prize pupil he devoured), Shen, Akali, Master Yi.',
    powersSummary:
      'Phases right through solid walls to ambush parties, cleaves armor with max-HP shredding scythe spins, knocks whole lines airborne, and dives INSIDE a hero’s body before bursting out in a fountain of healing blood.',
    abilities: [
      {
        id: 'rha_p',
        slot: 'Passive',
        name: 'The Darkin Scythe',
        type: 'Sanguine Sustain',
        mechanics: 'Rhaast heals himself for 35% of all damage dealt by his abilities (Q, W, and R).',
        description: 'Every jagged sweep of the living scythe drinks deep, closing deep wounds instantly.'
      },
      {
        id: 'rha_q',
        slot: 'Q',
        name: 'Reaping Slash',
        type: 'Dash & Percent Cleave',
        mechanics: 'Dashes 20 ft. slashing through foes and spins in a 10 ft. circle: deals 5d8 + 7 slashing + 10% of target’s Max HP as bonus necrotic.',
        description: 'Built to shred heavily armored vanguards—no plate mail survives Rhaast’s twin reaping arcs.'
      },
      {
        id: 'rha_w',
        slot: 'W',
        name: 'Blade’s Reach',
        type: 'Knockup Slam',
        mechanics: '30 ft. line: DC 20 DEX save or 5d10 slashing + knocked 10 ft. airborne and Stunned until start of their next turn.',
        description: 'Rhaast drives his colossal scythe upward through stone, launching an entire row of heroes off their feet.'
      },
      {
        id: 'rha_e',
        slot: 'E',
        name: 'Shadow Step',
        type: 'Wall Phasing',
        mechanics: 'Bonus action: moves through solid stone walls, pillars, and doors at 55 ft. speed for 1 round and heals 30 HP upon entering terrain.',
        description: 'No castle wall or locked vault keeps Rhaast out—only a glowing crimson omen on the stone warns where he will emerge.'
      },
      {
        id: 'rha_r',
        slot: 'R (Ultimate)',
        name: 'Umbral Trespass',
        type: 'Body Invasion',
        mechanics: 'Recharge 5–6. Dives INSIDE a hero damaged this round, becoming completely untargetable for 1 round; bursts out on his next turn dealing 8d10 necrotic (15% Max HP bonus) and healing Rhaast for 100 HP.',
        description: 'Rhaast liquefies into crimson shadow and vanishes into a hero’s chest before erupting outward in a shower of dark energy.'
      }
    ],
    signatureItems: ['Rhaast (Sentient Darkin Scythe)', 'Corrupted Shadow Sash'],
    lootDrops: ['Eye of the Darkin Scythe', 'Shadow-Step Medallion', '2,200 Gold Gears'],
    accentColor: 'crimson'
  },
  {
    id: 'villain_tahmkench',
    name: 'Tahm Kench',
    epithet: 'The River King',
    region: 'Bilgewater',
    faction: 'Independent Demon of Addiction',
    archetype: 'Bargain-Making Demon',
    threatTier: 'High Warlord',
    alignment: 'Lawful Evil',
    cr: 'CR 16',
    hp: 350,
    ac: 19,
    speed: '30 ft., Swim 50 ft.',
    stats: { str: 24, dex: 12, con: 26, int: 18, wis: 20, cha: 26 },
    resistances: 'Immune to acid, poison, charmed, frightened; Thick Skin converts damage taken into massive temporary shields',
    weaknesses: 'Refusing his tempting bargains and exploiting anti-shield / armor-shredding weapons while Devour is on cooldown',
    lair: 'Bilgewater Gambling Dens & Mist-Wrapped River Crossings',
    quote: 'Call me king, call me demon—water forgets the names of the drowned.',
    summary: 'A silver-tongued, coat-wearing river demon resembling an enormous catfish who grants desperate mortals their wildest desires—only to devour everything they love in payment.',
    backstory:
      'Known by a hundred titles along the rivers of Valoran and the gambling piers of Bilgewater—Two-Coats, Old Man River, the River King—Tahm Kench is a demon born of addiction, greed, and bottomless appetite. He does not kick down doors; he arrives in a finely tailored double-breasted coat and tiny hat at the exact moment a gambler loses their last coin or a desperate noble faces ruin.\n\nTahm Kench always honors the literal word of his bargains, ferrying mortals across impossible waters to wealth, glory, or forbidden love. Yet the moment his client’s pride swells to bursting, the River King returns to collect his true fee—swallowing their family, their fortune, and finally their soul in one monstrous gulp.',
    motivesAndSchemes:
      'Tempers desperate PCs or NPC rulers with miraculous favors and secret shortcuts across Runeterra’s waterways, binding them into ruinous demonic debt.',
    alliesAndRivals:
      'Rivals: Twisted Fate (narrowly outsmarted him), Bilgewater’s honest captains, Nagakabouros’s priests (Illaoi).',
    powersSummary:
      'Towering demonic durability with regenerative thick-skin shields, whiplash tongue lashes that stun, underground abyssal dives, and swallowing heroes whole into his caustic gullet.',
    abilities: [
      {
        id: 'tahm_p',
        slot: 'Passive',
        name: 'An Acquired Taste',
        type: 'Gourmet Stacks',
        mechanics: 'Melee bites and tongue lashes deal +3d6 bonus psychic/acid damage and apply 1 Taste Stack (max 3). At 3 stacks, Q stuns and R can swallow the hero whole.',
        description: 'Tahm Kench savors every drop of panic, seasoning his meal before the final bite.'
      },
      {
        id: 'tahm_q',
        slot: 'Q',
        name: 'Tongue Lash',
        type: 'Whip & Heal',
        mechanics: '35 ft. ranged tongue strike (+12 to hit): 4d8 + 7 bludgeoning + acid, slows by half, heals Tahm 25 HP; if target has 3 Taste Stacks, DC 20 CON save or Stunned 1 round.',
        description: 'An impossibly long, snapping tongue cracks out across the dock faster than a pistol shot.'
      },
      {
        id: 'tahm_w',
        slot: 'W',
        name: 'Abyssal Dive',
        type: 'Subterranean Teleport',
        mechanics: 'Dives into a swirling whirlpool and erupts up to 60 ft. away in a 15 ft. splash: DC 19 DEX save or 5d8 bludgeoning + acid and knocked prone.',
        description: 'Even dry cobblestones liquefy into black river water as the Demon King erupts beneath the party’s archers.'
      },
      {
        id: 'tahm_e',
        slot: 'E',
        name: 'Thick Skin',
        type: 'Gray Health Shield',
        mechanics: 'Bonus action: converts 50% of all damage taken since his last turn into up to 90 Temp HP for 2 rounds, or passively regenerates half of it out of combat.',
        description: 'Blades sink harmlessly into bloated demonic hide toughened by centuries of devoured souls.'
      },
      {
        id: 'tahm_r',
        slot: 'R (Ultimate)',
        name: 'Devour',
        type: 'Swallow Whole',
        mechanics: 'Recharge 5–6. Swallows a hero with 3 Taste Stacks (DC 21 STR/DEX): victim is Blinded and Restrained inside his belly for 2 rounds taking 6d10 acid + necrotic when spat out 20 ft. away.',
        description: 'His colossal jaw unhinges wide enough to swallow an armored paladin whole—muffled screams echoing from inside his waistcoat.'
      }
    ],
    signatureItems: ['Double-Breasted River Coat', 'Tiny Velvet Hat', 'Signed Soul-Debt Contracts'],
    lootDrops: ['River King’s Golden Pocket-Watch', 'Torn Demonic Contract (Frees an NPC)', '2,000 Gold Gears'],
    accentColor: 'cyan'
  },
  {
    id: 'villain_cassiopeia',
    name: 'Cassiopeia',
    epithet: "The Serpent's Embrace",
    region: 'Noxus',
    faction: 'House Du Couteau / The Black Rose',
    archetype: 'Venomous Gorgon Sorceress',
    threatTier: 'Regional Menace',
    alignment: 'Neutral Evil',
    cr: 'CR 14',
    hp: 215,
    ac: 17,
    speed: '45 ft. (Serpentine Glide)',
    stats: { str: 14, dex: 20, con: 18, int: 22, wis: 16, cha: 22 },
    resistances: 'Immune to poison, petrification, charmed; Immune to difficult terrain via Serpentine Grace',
    weaknesses: 'Averting your gaze when she unleashes Petrifying Gaze reduces the effect to a slow instead of full stone petrification',
    lair: 'The Marble Crypts of House Du Couteau & Sunken Shuriman Tombs',
    quote: 'There is no antidote for me.',
    summary: 'The ambitious youngest daughter of Noxus’s lethal House Du Couteau—cursed into a monstrous half-serpent gorgon inside a Shuriman tomb after betraying Sivir, now embracing her venomous power.',
    backstory:
      'Born into Noxus’s most feared assassin family as the younger sister of Katarina, Cassiopeia preferred courtly intrigue, seduction, and Black Rose politics over daggers. Seeking ancient Shuriman power for her mother’s cabal, she hired the mercenary Sivir to guide her into the buried Tomb of the Emperors—and repaid Sivir by stabbing her in the back.\n\nAwakening the tomb’s stone serpent guardian, Cassiopeia was bitten by an ancient Shuriman curse that warped her aristocratic lower body into a massive scaled serpent tail. After months of agonizing seclusion in the dark vaults of Noxus, she stopped mourning her lost beauty and realized her curse had made her far deadlier. Now she slithers through candlelit Noxian courts and Shuriman ruins, turning enemies to marble statues with a glance.',
    motivesAndSchemes:
      'Eliminates political obstacles for the Black Rose and hunts ancient Shuriman relics capable of amplifying her petrifying venom.',
    alliesAndRivals:
      'Family/Faction: House Du Couteau, LeBlanc (Black Rose). Rivals: Sivir (sworn vengeance), Katarina (estranged sister), Azir, Nasus.',
    powersSummary:
      'Blistering machine-gun Twin Fang venom bolts, grounding pools of paralyzing miasma, noxious explosions, and an iconic Petrifying Gaze that turns facing heroes into solid stone.',
    abilities: [
      {
        id: 'cass_p',
        slot: 'Passive',
        name: 'Serpentine Grace',
        type: 'Coiling Speed',
        mechanics: 'Cannot be slowed by terrain; gains +10 ft. speed and +2 AC whenever moving after casting a poison spell.',
        description: 'Her shimmering emerald-and-gold scales glide across marble and sand faster than armored knights can sprint.'
      },
      {
        id: 'cass_q',
        slot: 'Q',
        name: 'Noxious Blast',
        type: 'Venom Eruption',
        mechanics: '60 ft. range, 10 ft. circle: DC 19 CON save or Poisoned for 2 rounds (3d8 poison/turn) and grants Cassiopeia +15 ft. speed.',
        description: 'A sudden geyser of incandescent emerald venom erupts beneath a target’s boots.'
      },
      {
        id: 'cass_w',
        slot: 'W',
        name: 'Miasma',
        type: 'Grounding Venom Arc',
        mechanics: '50 ft. range, 30 ft. wide toxic cloud lasting 2 rounds: deals 3d8 poison/turn, halves speed, and Grounds all creatures (blocks dashes, teleports, and leaps).',
        description: 'Thick chartreuse poison pools across the floor, paralyzing reflexes and preventing escapes.'
      },
      {
        id: 'cass_e',
        slot: 'E',
        name: 'Twin Fang',
        type: 'Rapid Venom Bolts',
        mechanics: 'Fires 2 fangs per action (50 ft., +11 to hit): 2d8 + 5 poison each; against Poisoned targets, doubles to 4d8 + 5 and heals Cassiopeia 15 HP per hit.',
        description: 'Twin glowing serpent fangs dart unerringly toward already-envenomed foes in rapid succession.'
      },
      {
        id: 'cass_r',
        slot: 'R (Ultimate)',
        name: 'Petrifying Gaze',
        type: 'Gorgon Stone Curse',
        mechanics: 'Recharge 5–6. 35 ft. cone: DC 20 CON save or 7d10 psychic + poison; targets facing Cassiopeia are Petrified (turned to solid stone & Stunned) for 2 rounds; targets facing away are slowed by half.',
        description: 'Cassiopeia flares her golden hood and unleashes a blinding emerald stare that freezes charging warriors into lifelike statues.'
      }
    ],
    signatureItems: ['Golden Shuriman Serpent Headdress', 'House Du Couteau Poison Signet'],
    lootDrops: ['Vial of Tomb-Guardian Venom', 'Petrifying Scale Brooch', '1,450 Gold Gears'],
    accentColor: 'emerald'
  }
];
