import { SoloNpcDocument, SoloRegionId, SoloStoryProgress } from '../types';
import { SOLO_REGIONS } from './soloStoryData';

export const ALLY_RECRUIT_MIN_TRUST = 5;

export interface SoloBondQuestionOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface SoloNpcBondQuestion {
  id: string;
  npcId: string;
  topicTag: string;
  prompt: string;
  options: SoloBondQuestionOption[];
  correctReply: string;
  wrongReply: string;
  trustReward: number; // e.g., +2
  trustPenalty: number; // e.g., -2 (stored as positive magnitude)
}

export interface SoloBanterReplyChoice {
  id: string;
  label: string;
  tone: 'warm' | 'witty' | 'guarded';
  npcResponse: string;
  trustDelta: number;
  healHp?: number;
  restoreMana?: number;
  xpBonus?: number;
}

export interface SoloCompanionBanter {
  id: string;
  npcId?: string; // Specific companion, or undefined for universal companion banter
  topic: 'Weather' | 'Family' | 'Hometown' | 'Campfire' | 'Old Scars' | 'Food & Road' | 'Philosophy';
  title: string;
  openingLine: string;
  replies: SoloBanterReplyChoice[];
}

// =============================================================================
// SMART NPC MEMORY / BOND QUESTIONS (PLAYERS MUST READ & KNOW THEIR ALLIES!)
// =============================================================================

export const SOLO_NPC_BOND_QUESTIONS: SoloNpcBondQuestion[] = [
  // --- HIGH ARCHIVIST SEREN VALEN (PILTOVER) ---
  {
    id: 'bq_seren_home_script',
    npcId: 'archivist_seren',
    topicTag: 'Origins & Craft',
    prompt:
      'Seren sets down her brass quill and studies your eyes. "Before I link Piltover’s relays to your life, tell me honestly—do you even remember where I hail from, and which forbidden script I deciphered?"',
    options: [
      { id: 'a', label: 'Piltover Academy — the ancient Ochnun death-script', isCorrect: true },
      { id: 'b', label: 'Demacia’s Great Library — old Petricite hymns', isCorrect: false },
      { id: 'c', label: 'Shurima’s Sun Archive — Ascended sand-glyphs', isCorrect: false },
      { id: 'd', label: 'Bilgewater’s Dock Guild — sunken Buhru carvings', isCorrect: false },
    ],
    correctReply:
      'Seren’s guarded posture softens into a genuine smile. "You actually listen, champion. Most mercenaries glaze over the moment I mention Ochnun grammar. Perhaps I can trust you with my relays after all."',
    wrongReply:
      'Seren’s expression cools as she snaps her folio shut. "No. Piltover Academy—and Ochnun script. If you can’t remember the basics of the war I’m risking my life to stop, why should I hand you my life’s work?"',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_seren_astrolabe',
    npcId: 'archivist_seren',
    topicTag: 'Personal Stakes',
    prompt:
      'Seren traces a golden gear on her desk. "You’ve heard me talk about Sub-Vault 4 beneath the Academy. Do you remember who sealed the Whispering Astrolabe before disappearing?"',
    options: [
      { id: 'a', label: 'Your vanished mentor, five years ago', isCorrect: true },
      { id: 'b', label: 'Captain Maren during a Bilgewater raid', isCorrect: false },
      { id: 'c', label: 'Commander Aldric’s grandfather', isCorrect: false },
      { id: 'd', label: 'The Piltover Enforcer Sheriff last winter', isCorrect: false },
    ],
    correctReply:
      'Her eyes brighten with quiet gratitude. "Yes… five long years of silence. Knowing someone else carries his memory with respect means more to me than you realize."',
    wrongReply:
      'Seren looks away, hurt flickering across her face. "It was my mentor—five years ago. Forget I mentioned anything personal; let’s stick to business."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_seren_anchors',
    npcId: 'archivist_seren',
    topicTag: 'Shared Mission',
    prompt:
      'Seren taps her Runeterra chart. "Quick test of how closely you’ve followed my research: how many corrupted Soul Anchors form the Iron Cult’s ritual, and what stronghold lies at its center?"',
    options: [
      { id: 'a', label: 'Five Soul Anchors centered on Noxus’s Immortal Bastion', isCorrect: true },
      { id: 'b', label: 'Three Soul Anchors centered on the Howling Abyss', isCorrect: false },
      { id: 'c', label: 'Seven Soul Anchors centered on Mount Targon', isCorrect: false },
      { id: 'd', label: 'Four Soul Anchors centered on Zaun’s Sump', isCorrect: false },
    ],
    correctReply:
      '"Spot on," Seren nods proudly. "Five anchors pulling Mitna Rachnun straight toward the Immortal Bastion. With a mind that sharp leading us, we might actually beat the Revenant."',
    wrongReply:
      'Seren rubs her temples with a sigh. "Five Anchors—centered on the Immortal Bastion in Noxus. Please pay attention, or we’ll both end up as bricks in Mordekaiser’s walls."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- NYX "SPARKS" KRELL (ZAUN) ---
  {
    id: 'bq_nyx_origin',
    npcId: 'courier_nyx',
    topicTag: 'Home Turf',
    prompt:
      'Nyx leans back on her hoverboard, squinting through her green goggles. "Alright, shiny—before I bleed for you in Noxus, tell me straight: do you even remember where I’m from and what crew I ride with?"',
    options: [
      { id: 'a', label: 'Zaun’s Sump 9 — the Firelight Runners', isCorrect: true },
      { id: 'b', label: 'Piltover’s Clockwork Ward — the Brass Couriers', isCorrect: false },
      { id: 'c', label: 'Bilgewater’s Rat Town — the Bilge Rats', isCorrect: false },
      { id: 'd', label: 'Noxus’s Basilich — the Street Blades', isCorrect: false },
    ],
    correctReply:
      'Nyx breaks into a wide, lopsided grin and taps her knuckles against yours. "Hah! Look at you, actually paying attention to the Undercity! Sump 9 Firelights, born and raised. You’re alright, champion."',
    wrongReply:
      'Nyx’s grin vanishes instantly and she kicks her board upright. "Seriously?! Zaun—Sump 9—Firelights! Figures. Just another tourist who treats us like background noise."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_nyx_brother',
    npcId: 'courier_nyx',
    topicTag: 'Family',
    prompt:
      'Nyx’s voice drops low, losing its usual swagger. "I trusted you with something I don’t tell topsiders. Do you remember my little brother’s name—and the fixer who snatched him?"',
    options: [
      { id: 'a', label: 'Pip — taken by the chem-fixer Rust-Jaw', isCorrect: true },
      { id: 'b', label: 'Toby — taken by Captain Dread-Hull', isCorrect: false },
      { id: 'c', label: 'Milo — taken by Piltover Enforcers', isCorrect: false },
      { id: 'd', label: 'Vex — taken by Dread-General Kaelor', isCorrect: false },
    ],
    correctReply:
      'Nyx blinks quickly and swallows hard, smiling softly. "Yeah… Pip. And Rust-Jaw’s gonna regret ever touching him. Thanks for actually remembering his name. That means everything."',
    wrongReply:
      'Nyx’s jaw tightens and she steps back into the smog. "His name is Pip, and Rust-Jaw grabbed him. If my brother’s just another quest checkbox to you, don’t call yourself my friend."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_nyx_nickname',
    npcId: 'courier_nyx',
    topicTag: 'Personal Bond',
    prompt:
      'Nyx flips a glowing hex-wrench in the air. "Easy one if you’ve been listening—what do the Sump runners call me, and how do we move through the fissures?"',
    options: [
      { id: 'a', label: '“Sparks” — carving arcs on Firelight hoverboards', isCorrect: true },
      { id: 'b', label: '“Viper” — riding armored chem-skiffs', isCorrect: false },
      { id: 'c', label: '“Cinder” — gliding on Piltover steam-wings', isCorrect: false },
      { id: 'd', label: '“Echo” — tunneling on clockwork drills', isCorrect: false },
    ],
    correctReply:
      '"Boom! Nyx ‘Sparks’ Krell, fastest board in the fissures!" She laughs brightly. "Keep remembering the little things like that and I’ll have your back straight through the gates of hell."',
    wrongReply:
      'Nyx scoffs, shoving her wrench into her belt. "It’s ‘Sparks,’ and we ride hoverboards. Guess I shouldn’t be surprised you tuned me out."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- CAPTAIN MAREN BLACKTIDE (BILGEWATER) ---
  {
    id: 'bq_maren_ship',
    npcId: 'captain_maren',
    topicTag: 'Ship & Home',
    prompt:
      'Captain Maren props a salted boot on a coiled hawser and fixes you with a fierce glare. "Every land-rat claims to know a sailor. Tell me—do ye remember where I sail out of, and the name of my brigantine?"',
    options: [
      { id: 'a', label: 'Bilgewater’s Slaughter Docks — the harpoon brigantine Iron Wake', isCorrect: true },
      { id: 'b', label: 'Piltover Harbor — the flagship Brass Leviathan', isCorrect: false },
      { id: 'c', label: 'Shadow Isles Reef — the frigate Black Lantern', isCorrect: false },
      { id: 'd', label: 'Noxian Coast — the dreadnought Crimson Tide', isCorrect: false },
    ],
    correctReply:
      'Maren lets out a booming laugh and claps your shoulder hard enough to rattle your armor. "Aye! The Iron Wake out o’ Slaughter Docks! Ye’ve got salt in yer ears after all, mate!"',
    wrongReply:
      'Maren spits over the railing, scowling darkly. "Wrong! The Iron Wake, berthed at Slaughter Docks in Bilgewater. Never insult a captain by forgettin’ her ship’s name!"',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_maren_mutiny',
    npcId: 'captain_maren',
    topicTag: 'Betrayal',
    prompt:
      'Maren’s hand rests on her cutlass hilt as fog curls across the pier. "When the Iron Cult poisoned my fleet with promises of unsinkable hulls, who led the cursed mutiny against me?"',
    options: [
      { id: 'a', label: 'First Mate Briggs “Iron-Hook”', isCorrect: true },
      { id: 'b', label: 'Quartermaster Grimm “One-Eye”', isCorrect: false },
      { id: 'c', label: 'Chem-Baron Fixer “Rust-Jaw”', isCorrect: false },
      { id: 'd', label: 'Captain Dread-Hull’s twin brother', isCorrect: false },
    ],
    correctReply:
      '"Briggs… aye." Maren nods grimly, respect warming her weathered eyes. "Toughest betrayal I ever chewed through. Glad to know ye remember who stabbed my crew in the back."',
    wrongReply:
      'Maren’s eyes narrow coldly. "It was my own First Mate, Briggs ‘Iron-Hook.’ If ye can’t tell my enemies from my tavern-keepers, stay off my quarterdeck."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_maren_prey',
    npcId: 'captain_maren',
    topicTag: 'Trade & Pride',
    prompt:
      'Maren tosses a gleaming Silver Serpent between her knuckles. "Before we share rum, tell me—what trade made my name in Bilgewater before this necromancer mess started?"',
    options: [
      { id: 'a', label: 'Serpent-Hunter of the Slaughter Docks', isCorrect: true },
      { id: 'b', label: 'Royal Demacian Naval Admiral', isCorrect: false },
      { id: 'c', label: 'Zaunite Chem-Barge Smuggler', isCorrect: false },
      { id: 'd', label: 'Ionian Pearl-Diver & Merchant', isCorrect: false },
    ],
    correctReply:
      '"Harpoon-tested and sea-monster approved!" Maren grins proudly. "You actually pay attention when folk talk. Pull up a barrel—you’ve earned a proper seat with my crew."',
    wrongReply:
      'Maren shakes her head in disgust. "Serpent-Hunter of the Slaughter Docks! Next time, clean the wax out of your ears before asking for my cannons."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- COMMANDER ALDRIC CROWNGUARD (DEMACIA) ---
  {
    id: 'bq_aldric_origin',
    npcId: 'commander_aldric',
    topicTag: 'Oath & Homeland',
    prompt:
      'Commander Aldric plants his greatsword into the flagstones. "Before I pledge my soldiers’ lives to your banner, prove you know who stands beside you: where do I hail from, and what order do I command?"',
    options: [
      { id: 'a', label: 'Demacia’s Silvermere Keep — the Petricite Vanguard', isCorrect: true },
      { id: 'b', label: 'Noxus’s Immortal Bastion — the Trifarian Legion', isCorrect: false },
      { id: 'c', label: 'Mount Targon — the Solari Iron Guard', isCorrect: false },
      { id: 'd', label: 'Piltover — the Hextech Wardens', isCorrect: false },
    ],
    correctReply:
      'Aldric strikes his chestplate in a crisp Demacian salute. "Silvermere Keep and the Petricite Vanguard—spoken with honor. You respect those who march beside you, and that earns my shield."',
    wrongReply:
      'Aldric’s brow furrows sharply. "Demacia—Silvermere Keep—the Petricite Vanguard. A commander who doesn’t learn his allies’ banners leads soldiers to their graves."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_aldric_stone',
    npcId: 'commander_aldric',
    topicTag: 'Heritage',
    prompt:
      'Aldric raps his gauntlet against the pale masonry of the cloister. "Do you remember the name of the white magic-absorbing stone that guards Demacia’s vaults and shields?"',
    options: [
      { id: 'a', label: 'Petricite — white stone forged from ancient magic-nullifying wood', isCorrect: true },
      { id: 'b', label: 'True Ice — glacial crystal mined from the Freljord', isCorrect: false },
      { id: 'c', label: 'Sun-Glass — radiant sandstone tempered in Shurima', isCorrect: false },
      { id: 'd', label: 'Ochnun Iron — forged in the Death Realm', isCorrect: false },
    ],
    correctReply:
      '"Petricite, indeed," Aldric says warmly. "And against Mordekaiser’s death-magic, our shield-wall will be your strongest refuge. Well remembered."',
    wrongReply:
      'Aldric sighs heavily, his tone turning stiff. "It is Petricite—the very foundation of my homeland. Take time to know your allies before demanding their blood."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_aldric_shrine',
    npcId: 'commander_aldric',
    topicTag: 'Duty',
    prompt:
      'Aldric glances toward the forested ridge beyond Silvermere. "What sacred place did the Iron Cult taint here in Demacia that weighs heaviest on my conscience?"',
    options: [
      { id: 'a', label: 'The Whispering Petricite Shrine', isCorrect: true },
      { id: 'b', label: 'The Frost-Wolf Ancestor Cairn', isCorrect: false },
      { id: 'c', label: 'The Sunken Sun Disc Plaza', isCorrect: false },
      { id: 'd', label: 'The Watchers’ Howling Bridge', isCorrect: false },
    ],
    correctReply:
      'Aldric nods slowly, gratitude softening his stern gaze. "The Whispering Shrine… yes. Knowing you remember what is sacred to my people gives me faith in your cause."',
    wrongReply:
      'Aldric lowers his visor slightly. "The Whispering Petricite Shrine. It pains me to see how lightly you treat our watch."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- HEARTH-SEER TORVALD (FRELJORD) ---
  {
    id: 'bq_torvald_tribe',
    npcId: 'shaman_torvald',
    topicTag: 'Tribe & Roots',
    prompt:
      'Hearth-Seer Torvald stirs the glowing mammoth-bone embers. "Sit, little wolf. Snow blinds those who rush. Do you remember which Freljordian tribe I speak for, and where our camp stands?"',
    options: [
      { id: 'a', label: 'The Avarosan Tribe — at Rime-Hearth Camp in the Freljord', isCorrect: true },
      { id: 'b', label: 'The Winter’s Claw — at the Blood-Ice Fortress', isCorrect: false },
      { id: 'c', label: 'The Frostguard — inside Lissandra’s Citadel', isCorrect: false },
      { id: 'd', label: 'The Kinkou — in the Northern Blossom Glade', isCorrect: false },
    ],
    correctReply:
      'Torvald chuckles warmly, frost melting from his braided beard. "Good ears, little wolf. Avarosan, beside the Rime-Hearth fire. You remember your friends even when the blizzard howls."',
    wrongReply:
      'Torvald’s eyes turn as cold as glacial ice. "I am Avarosan—keeper of Rime-Hearth Camp. Confusing us with raiders or Frostguard shows you haven’t truly listened."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_torvald_god',
    npcId: 'shaman_torvald',
    topicTag: 'Faith & Fire',
    prompt:
      'Torvald holds an ember-etched rune stone above the hearth. "When I bless warriors with living mountain fire against the cold iron, which ancient Freljordian demigod’s warmth do I call upon?"',
    options: [
      { id: 'a', label: 'Ornn, the Hearth-Ram of the Mountain Forge', isCorrect: true },
      { id: 'b', label: 'Aurelion Sol, the Star Forger', isCorrect: false },
      { id: 'c', label: 'Nagakabouros, the Bearded Lady of the Deep', isCorrect: false },
      { id: 'd', label: 'Mordekaiser, Lord of the Iron Citadel', isCorrect: false },
    ],
    correctReply:
      'Sparks dance upward as Torvald beams. "Aye—Ornn’s living flame! No dead iron can withstand the Hearth-Ram’s fire. You have an old soul, friend."',
    wrongReply:
      'Torvald closes his fist over the rune, extinguishing its glow. "Ornn—the Hearth-Ram. Do not ask for the mountain’s fire if you cannot even remember its maker."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_torvald_cairn',
    npcId: 'shaman_torvald',
    topicTag: 'Ancestors',
    prompt:
      'Torvald gazes out across the frozen ridge. "What ancestral landmark here in the Wastes did I ask you to help restore and defend?"',
    options: [
      { id: 'a', label: 'The Frost-Wolf Ancestor Cairn', isCorrect: true },
      { id: 'b', label: 'The Whispering Astrolabe Vault', isCorrect: false },
      { id: 'c', label: 'The Severed Spirit Lanterns', isCorrect: false },
      { id: 'd', label: 'The Helian Sentinel Beacon', isCorrect: false },
    ],
    correctReply:
      'Torvald presses a warm ember mark onto your gauntlet. "The Frost-Wolf Ancestor Cairn. Our dead sleep easier knowing a warrior like you honors their stones."',
    wrongReply:
      'Torvald shakes his head sadly. "The Frost-Wolf Ancestor Cairn. The wind carries away words when a listener’s heart is elsewhere."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- SPIRIT-WEAVER SHIORI (IONIA) ---
  {
    id: 'bq_shiori_origin',
    npcId: 'elder_shiori',
    topicTag: 'Homeland & Path',
    prompt:
      'Spirit-Weaver Shiori catches a falling pink blossom on her sleeve. "A rushing traveler sees only roads, never souls. Do you remember where my Tea Pavilion stands, and which Ionian keepers I walk with?"',
    options: [
      { id: 'a', label: 'Ionia’s Navori Spirit Glade — the Kinkou & Spirit Keepers', isCorrect: true },
      { id: 'b', label: 'Ixtal’s Jade Terrace — the Yun Tal Elementalists', isCorrect: false },
      { id: 'c', label: 'Bandle City — the Spirit-Glade Scouts', isCorrect: false },
      { id: 'd', label: 'Demacia — the Petricite Cloister Mages', isCorrect: false },
    ],
    correctReply:
      'Shiori bows deeply, lantern-light shimmering across her serene smile. "Navori Spirit Glade, walking in harmony with the Kinkou. Your spirit is attentive and calm—I am honored to call you friend."',
    wrongReply:
      'The blossom withers gently in Shiori’s palm. "Navori Spirit Glade in Ionia, with the Kinkou & Spirit Keepers. Harmony cannot be shared with one who does not listen."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_shiori_lanterns',
    npcId: 'elder_shiori',
    topicTag: 'Spirit Balance',
    prompt:
      'Shiori gestures toward the softly pulsing veil between realms. "What sacred Ionian guide-lights did the Iron Cult sever to trap wandering spirits here?"',
    options: [
      { id: 'a', label: 'The Spirit Lanterns of the Blossom Veil', isCorrect: true },
      { id: 'b', label: 'The True-Ice Signal Braziers', isCorrect: false },
      { id: 'c', label: 'The Piltover Hextech Sun-Gates', isCorrect: false },
      { id: 'd', label: 'The Shuriman Solar Prisms', isCorrect: false },
    ],
    correctReply:
      '"Yes—the Spirit Lanterns," Shiori whispers warmly. "Because you remember what was broken, you understand why we fight—not for glory, but for peace."',
    wrongReply:
      'Shiori lowers her eyes quietly. "The Spirit Lanterns. Until you truly see Ionia’s wound, our paths remain distant."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_shiori_anchor',
    npcId: 'elder_shiori',
    topicTag: 'The Wound',
    prompt:
      'Shiori folds her hands calmly. "Do you remember which of Mordekaiser’s five anchors was driven into our sacred Blossom root?"',
    options: [
      { id: 'a', label: 'The Spirit-Torn Anchor', isCorrect: true },
      { id: 'b', label: 'The Chem-Soul Anchor', isCorrect: false },
      { id: 'c', label: 'The Drowned Iron Anchor', isCorrect: false },
      { id: 'd', label: 'The Frost-Forged Anchor', isCorrect: false },
    ],
    correctReply:
      '"The Spirit-Torn Anchor." Shiori smiles softly. "Your memory is clear as mountain water. When the final battle dawns, the First Lands will stand beside you."',
    wrongReply:
      'Shiori exhales a quiet sigh. "It was the Spirit-Torn Anchor. Slow down, traveler, and truly hear the world around you."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- SENTINEL KAELEN (SHADOW ISLES) ---
  {
    id: 'bq_kaelen_origin',
    npcId: 'sentinel_kaelen',
    topicTag: 'Watch & Order',
    prompt:
      'Sentinel Kaelen checks the charge on his glowing relic-rifle. "In the Black Mist, trusting the wrong partner gets you turned into a wraith. Tell me—do you remember what ruined city I patrol, and what order I serve?"',
    options: [
      { id: 'a', label: 'Helia’s Ruins in the Shadow Isles — the Sentinels of Light', isCorrect: true },
      { id: 'b', label: 'Icathia’s Wastes — the Horizon Watch', isCorrect: false },
      { id: 'c', label: 'Piltover — the Academy Wardens', isCorrect: false },
      { id: 'd', label: 'Bilgewater — the Free Fleet Harpooners', isCorrect: false },
    ],
    correctReply:
      'Kaelen nods sharply, a rare grin breaking his weary face. "Helia Harbor, Sentinels of Light. Good—you’ve got your head on straight. Maybe we really will make it out of Noxus alive."',
    wrongReply:
      'Kaelen slings his rifle coldly. "Helia in the Shadow Isles—Sentinels of Light. If you can’t keep track of who’s guarding your flank, don’t expect me to take a bullet for you."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_kaelen_weapon',
    npcId: 'sentinel_kaelen',
    topicTag: 'Relic Craft',
    prompt:
      'Kaelen taps the pale glowing barrel of his marksman weapon. "What ancient stone powers Sentinel weapons so they can actually burn through the Black Mist and spectral armor?"',
    options: [
      { id: 'a', label: 'Helian Relic-Stone', isCorrect: true },
      { id: 'b', label: 'Zaunite Shimmer-Glass', isCorrect: false },
      { id: 'c', label: 'Freljordian Mammoth Bone', isCorrect: false },
      { id: 'd', label: 'Noxian Black Steel', isCorrect: false },
    ],
    correctReply:
      '"Helian Relic-Stone—brightest thing left on these cursed shores," Kaelen says approvingly. "Keep thinking like a marksman and we’ll drop Vornak together."',
    wrongReply:
      'Kaelen frowns darkly. "Helian Relic-Stone. Ordinary metal passes straight through wraiths. Read up before you drag me into a suicide charge."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_kaelen_past',
    npcId: 'sentinel_kaelen',
    topicTag: 'Scars of the Mist',
    prompt:
      'Kaelen looks out over the emerald fog without blinking. "Do you remember the cataclysm I survived—and the lost patrol I’m still trying to avenge?"',
    options: [
      { id: 'a', label: 'The Ruination — and the Lost Sentinel Watch', isCorrect: true },
      { id: 'b', label: 'The Rune Wars — and the Piltover Vault Collapse', isCorrect: false },
      { id: 'c', label: 'The Void Breach — and the Icathian Fall', isCorrect: false },
      { id: 'd', label: 'The Noxian Invasion — and the Navori Burning', isCorrect: false },
    ],
    correctReply:
      'Kaelen’s shoulders relax a fraction. "Yeah… the Ruination took everything, and the Lost Watch was my family. Remembering them… thank you, champion."',
    wrongReply:
      'Kaelen turns back toward the beacon light, shutting down. "The Ruination. And the Lost Sentinel Watch. Forget it—just stay behind the lantern."',
    trustReward: 2,
    trustPenalty: 2,
  },

  // --- PALE ENVOY VELIA (NOXUS) ---
  {
    id: 'bq_velia_cabal',
    npcId: 'envoy_velia',
    topicTag: 'Allegiance',
    prompt:
      'Pale Envoy Velia swirls a crimson ribbon between gloved fingers, her smile razor-sharp. "How delightful—you wish to bargain with shadows. Tell me, darling: where do I operate, and which secretive Noxian cabal do I whisper for?"',
    options: [
      { id: 'a', label: 'Noxus’s Immortal Bastion — the Black Rose', isCorrect: true },
      { id: 'b', label: 'Piltover’s High Council — the Grey Syndicate', isCorrect: false },
      { id: 'c', label: 'Ionia’s Shadow Order — the Crimson Lotus', isCorrect: false },
      { id: 'd', label: 'Demacia’s Mageseekers — the Pale Veil', isCorrect: false },
    ],
    correctReply:
      'Velia laughs like clinking crystal glasses. "Noxus and the Black Rose. Oh, you really are paying attention! Intelligence is far rarer—and far sexier—than brute strength, darling."',
    wrongReply:
      'Velia’s smile turns frosty as thorns. "Noxus—the Black Rose. Honestly, if you’re that oblivious to who holds the knife behind your back, Mordekaiser will chew you up in seconds."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_velia_patron',
    npcId: 'envoy_velia',
    topicTag: 'Hidden Masters',
    prompt:
      'Velia lowers her voice to a velvet whisper. "If you truly understand why the Black Rose fears Mordekaiser’s return, tell me—whose ancient name pulls the Rose’s strings?"',
    options: [
      { id: 'a', label: 'LeBlanc, the Pale Sorceress of the Black Rose', isCorrect: true },
      { id: 'b', label: 'High Archivist Seren Valen', isCorrect: false },
      { id: 'c', label: 'Dread-General Kaelor of the Iron Vanguard', isCorrect: false },
      { id: 'd', label: 'Captain Maren of the Free Fleet', isCorrect: false },
    ],
    correctReply:
      '"Hush now—walls have ears," Velia purrs with genuine amusement. "Yes, Lady LeBlanc has spent centuries keeping Mordekaiser chained. You’re clever enough to survive my company."',
    wrongReply:
      'Velia arches an eyebrow in cold disappointment. "LeBlanc. Really, champion—do your homework before stepping onto Noxian soil."',
    trustReward: 2,
    trustPenalty: 2,
  },
  {
    id: 'bq_velia_foe',
    npcId: 'envoy_velia',
    topicTag: 'The Siege Road',
    prompt:
      'Velia glances toward the burning iron ramparts ahead. "Who commands Mordekaiser’s vanguard blocking the Siege Road to the Bastion?"',
    options: [
      { id: 'a', label: 'Dread-General Kaelor', isCorrect: true },
      { id: 'b', label: 'Kragor the Iron-Bound', isCorrect: false },
      { id: 'c', label: 'Chem-Baron Rust-Jaw', isCorrect: false },
      { id: 'd', label: 'Captain Dread-Hull', isCorrect: false },
    ],
    correctReply:
      '"Dread-General Kaelor—brutal, loud, and deliciously predictable," Velia smiles. "Knowing your enemy’s name is half the kill. Perhaps our pact will be worthwhile after all."',
    wrongReply:
      'Velia sighs delicately. "Dread-General Kaelor guards the Siege Road. Carelessness in Noxus is a very short career."',
    trustReward: 2,
    trustPenalty: 2,
  },
];

/**
 * Returns the smart memory/bond questions for any NPC (hand-crafted for the 8 coalition allies,
 * or dynamically generated from the NPC's region, faction, and title for other/custom NPCs!).
 */
export function getBondQuestionsForNpc(
  npcId: string,
  npcDoc?: SoloNpcDocument
): SoloNpcBondQuestion[] {
  const curated = SOLO_NPC_BOND_QUESTIONS.filter((q) => q.npcId === npcId);
  if (curated.length > 0) return curated;
  if (!npcDoc || npcDoc.role === 'villain') return [];

  const homeRegion = SOLO_REGIONS[npcDoc.regionId]?.name || 'Piltover';
  const allRegionNames = Object.values(SOLO_REGIONS)
    .map((r) => r.name)
    .filter((n) => n !== homeRegion);
  const wrongRegions = allRegionNames.slice(0, 3);

  return [
    {
      id: `bq_dyn_${npcId}_home`,
      npcId,
      topicTag: 'Origins',
      prompt: `${npcDoc.name} tilts their head thoughtfully. "We’ve crossed paths before—tell me honestly, do you remember where I am from?"`,
      options: [
        { id: 'a', label: homeRegion, isCorrect: true },
        { id: 'b', label: wrongRegions[0] || 'Noxus', isCorrect: false },
        { id: 'c', label: wrongRegions[1] || 'Bilgewater', isCorrect: false },
        { id: 'd', label: wrongRegions[2] || 'Demacia', isCorrect: false },
      ],
      correctReply: `${npcDoc.name} smiles warmly. "Yes—${homeRegion}! It’s rare to meet a traveler who actually remembers where folk come from."`,
      wrongReply: `${npcDoc.name} frowns in disappointment. "No… I’m from ${homeRegion}. I thought you were actually listening to me."`,
      trustReward: 2,
      trustPenalty: 2,
    },
    {
      id: `bq_dyn_${npcId}_faction`,
      npcId,
      topicTag: 'Allegiance',
      prompt: `${npcDoc.name} crosses their arms with a testing look. "Before we trust each other in battle—do you remember which order or faction I stand with?"`,
      options: [
        { id: 'a', label: npcDoc.faction || 'Runeterra Wayfarers', isCorrect: true },
        { id: 'b', label: 'Order of Mitna Rachnun', isCorrect: false },
        { id: 'c', label: 'Zaun Chem-Baron Syndicate', isCorrect: false },
        { id: 'd', label: 'Bilgewater Ghost-Hulk Mutineers', isCorrect: false },
      ],
      correctReply: `${npcDoc.name} nods with genuine respect. "Exactly—${npcDoc.faction}. You’ve earned my trust, champion."`,
      wrongReply: `${npcDoc.name} shakes their head coldly. "I stand with ${npcDoc.faction}. Come back when you actually care to know who fights beside you."`,
      trustReward: 2,
      trustPenalty: 2,
    },
  ];
}

// =============================================================================
// COMPANION TRAVEL BANTER (20% CHANCE ON OVERWORLD TRAVELS!)
// Weather, family, hometowns, campfire jokes, and real human conversations.
// =============================================================================

export const SOLO_COMPANION_BANTER: SoloCompanionBanter[] = [
  // --- NYX "SPARKS" KRELL ---
  {
    id: 'banter_nyx_weather',
    npcId: 'courier_nyx',
    topic: 'Weather',
    title: 'Fresh Air & Cloud-Watching',
    openingLine:
      'Nyx glides alongside you on her hoverboard, tilting her goggles up toward the open sky. "Weird question, shiny—does the wind always smell this clean outside Zaun? Back home, if rain hits your face you check to see if your eyebrows are still there."',
    replies: [
      {
        id: 'r1',
        label: '“Wait till we beat Mordekaiser—I’ll show you a real sunrise over the mountains.”',
        tone: 'warm',
        npcResponse: 'Nyx goes quiet for half a beat, then grins softly. "Deal. And I’m bringing Pip so he sees it too."',
        trustDelta: 1,
        healHp: 6,
      },
      {
        id: 'r2',
        label: '“Careful—too much fresh air and you’ll lose your Sump immunity!”',
        tone: 'witty',
        npcResponse: 'Nyx snorts with laughter and spins a full circle on her board. "Hah! True—better inhale some campfire smoke tonight just to stay sharp!"',
        trustDelta: 1,
        restoreMana: 4,
      },
      {
        id: 'r3',
        label: '“Stay sharp and save the chatter for camp.”',
        tone: 'guarded',
        npcResponse: 'Nyx rolls her eyes and zooms ten paces ahead. "Ugh, alright, Captain Serious. My bad for trying to breathe."',
        trustDelta: 0,
      },
    ],
  },
  {
    id: 'banter_nyx_family',
    npcId: 'courier_nyx',
    topic: 'Family',
    title: 'Noodle Stalls & Little Brothers',
    openingLine:
      'While pausing at a milestone, Nyx pulls a battered brass toy gear from her jacket pocket. "Pip tried to build a mini hover-skiff out of our landlord’s wash-tub when he was eight. Blew out half the alley’s steam-pipes. You got anyone waiting back home for you?"',
    replies: [
      {
        id: 'r1',
        label: 'Share a quiet story about the people and home you’re fighting to protect.',
        tone: 'warm',
        npcResponse: 'Nyx listens without interrupting for once, tucking the gear away gently. "Then we’re both coming back in one piece. No excuses."',
        trustDelta: 1,
        healHp: 8,
      },
      {
        id: 'r2',
        label: '“Sounds like Pip’s going to put Piltover’s Academy out of business one day.”',
        tone: 'witty',
        npcResponse: 'Nyx beams with pride. "Oh, totally! Give him five years and he’ll be running rings around those brass-coat professors!"',
        trustDelta: 1,
        xpBonus: 20,
      },
      {
        id: 'r3',
        label: '“Attachments make you sloppy on the road.”',
        tone: 'guarded',
        npcResponse: 'Nyx frowns, her shoulders stiffening. "Funny—attachments are the only reason I haven’t walked away from this mess."',
        trustDelta: -1,
      },
    ],
  },

  // --- HIGH ARCHIVIST SEREN VALEN ---
  {
    id: 'banter_seren_weather',
    npcId: 'archivist_seren',
    topic: 'Weather',
    title: 'Ink, Rain & Field-Work',
    openingLine:
      'Seren hastily tucks her leather field-journal under her coat as clouds gather overhead. "Seven years inside climate-controlled Academy vaults and I completely forgot how aggressively Runeterra’s weather hates parchment. Tell me—how do adventurers keep their boots dry?"',
    replies: [
      {
        id: 'r1',
        label: 'Hand her your spare oilskin cloak and show her how to wax boot-seams.',
        tone: 'warm',
        npcResponse: 'Seren blinks in surprise and pulls the cloak tight. "Oh—thank you! Clearly I have much to learn from you outside the archives."',
        trustDelta: 1,
        restoreMana: 5,
      },
      {
        id: 'r2',
        label: '“Secret veteran trick: we don’t. We just pretend wet socks build character.”',
        tone: 'witty',
        npcResponse: 'Seren bursts into an uncharacteristically loud laugh. "Horrifying—and yet somehow I believe you completely!"',
        trustDelta: 1,
        healHp: 5,
      },
      {
        id: 'r3',
        label: '“Maybe scholars belong back at their desks.”',
        tone: 'guarded',
        npcResponse: 'Seren lifts her chin coolly. "And yet it was a scholar who found the five anchors before your blade ever left its sheath."',
        trustDelta: -1,
      },
    ],
  },
  {
    id: 'banter_seren_family',
    npcId: 'archivist_seren',
    topic: 'Family',
    title: 'Clockmakers’ Daughter',
    openingLine:
      'As the road winds past a quiet bridge, Seren adjusts her spectacles. "My mother wanted me to inherit the family clock-shop on Piltover’s North Promenade. She still mails me pressed lavender and asks when I’ll stop ‘chasing dusty ghosts.’ Sometimes I wonder if she was right."',
    replies: [
      {
        id: 'r1',
        label: '“She’d be proud knowing you’re keeping the whole world ticking, Seren.”',
        tone: 'warm',
        npcResponse: 'Seren’s cheeks warm slightly and she smiles down at her astrolabe. "That… might be the kindest thing anyone has said to me all year."',
        trustDelta: 1,
        restoreMana: 6,
      },
      {
        id: 'r2',
        label: '“Tell her you upgraded from pocket-watches to stopping ancient iron tyrants.”',
        tone: 'witty',
        npcResponse: 'Seren chuckles softly. "Oh, she’d lecture me about my posture first, then ask if the Iron Lord’s armor uses Piltover rivets."',
        trustDelta: 1,
        xpBonus: 20,
      },
      {
        id: 'r3',
        label: '“Doubt slows us down. Focus on the route.”',
        tone: 'guarded',
        npcResponse: 'Seren nods stiffly and falls back a step. "Of course. Back to the maps."',
        trustDelta: 0,
      },
    ],
  },

  // --- CAPTAIN MAREN BLACKTIDE ---
  {
    id: 'banter_maren_weather',
    npcId: 'captain_maren',
    topic: 'Weather',
    title: 'Reading the Wind',
    openingLine:
      'Captain Maren licks a thumb, holds it to the breeze, and grins. "Smell that shift in the air? Barometer’s dropping fast—gale blowing in from the east. Back on the Iron Wake, I’d be shouting at the cabin boys to reef the mainsail and bolt down the rum!"',
    replies: [
      {
        id: 'r1',
        label: '“Good catch, Captain—let’s shelter under the ridge and share rations till it passes.”',
        tone: 'warm',
        npcResponse: 'Maren nods approvingly and uncorks a spiced flask. "Smart head on ye! Nothing beats warm salted jerky when the sky growls."',
        trustDelta: 1,
        healHp: 8,
      },
      {
        id: 'r2',
        label: '“Notice how you said bolt down the rum before the cannons!”',
        tone: 'witty',
        npcResponse: 'Maren roars with laughter. "Priorities, mate! Wet powder dries by morning, but spilled rum’s a tragedy!"',
        trustDelta: 1,
        restoreMana: 4,
      },
      {
        id: 'r3',
        label: '“A little rain won’t stop us. Keep marching.”',
        tone: 'guarded',
        npcResponse: 'Maren shrugs and pulls her oilskin coat snug. "Suit yerself, iron-boots. Just don’t blame me when lightning likes yer shiny gear."',
        trustDelta: 0,
      },
    ],
  },
  {
    id: 'banter_maren_family',
    npcId: 'captain_maren',
    topic: 'Family',
    title: 'Old Sea-Dogs & Daughters',
    openingLine:
      'Maren polishes a carved whale-bone compass as you walk. "My old man gave me this before his ship went down off the Serpent Isles. Told me, ‘Maren, never let the sea decide where you end up—make the tide carry you there.’ Stubborn old bastard."',
    replies: [
      {
        id: 'r1',
        label: '“Sounds like he raised one hell of a captain.”',
        tone: 'warm',
        npcResponse: 'Maren’s gruff voice softens just a hair. "Aye… he’d have liked ye, champion. Probably tried to cheat ye at dice, too."',
        trustDelta: 1,
        healHp: 7,
      },
      {
        id: 'r2',
        label: '“Then let’s make sure Mordekaiser’s tide carries us straight through his gate.”',
        tone: 'witty',
        npcResponse: 'Maren flashes a fierce grin and slaps her cutlass. "Now THAT’S the kind of talk that warms my bilge!"',
        trustDelta: 1,
        xpBonus: 20,
      },
      {
        id: 'r3',
        label: '“The past is dead water. Eyes forward.”',
        tone: 'guarded',
        npcResponse: 'Maren snaps the compass shut and scowls. "Cold as a drowned reef, aren’t ye? Fine."',
        trustDelta: -1,
      },
    ],
  },

  // --- COMMANDER ALDRIC CROWNGUARD ---
  {
    id: 'banter_aldric_food',
    npcId: 'commander_aldric',
    topic: 'Food & Road',
    title: 'Vanguard Field Rations',
    openingLine:
      'Aldric breaks a hard Demacian oat-biscuit in half and offers you a piece with a faint, sheepish smile. "I apologize—after twenty years on garrison rations, I’ve lost all sense of fine cuisine. My younger sister swears I could eat tree bark and call it ‘nutritious.’"',
    replies: [
      {
        id: 'r1',
        label: 'Take the biscuit gratefully and spice it with dried herbs from your pack.',
        tone: 'warm',
        npcResponse: 'Aldric takes a bite and his eyes widen. "By the Winged Protectors—that’s actually delicious! Remind me to let you handle camp cooking."',
        trustDelta: 1,
        healHp: 8,
      },
      {
        id: 'r2',
        label: '“I think you could hammer dents out of your shield with this biscuit, Commander.”',
        tone: 'witty',
        npcResponse: 'Aldric lets out a rare, hearty chuckle. "Fair point! In a pinch, it doubles as emergency petricite!"',
        trustDelta: 1,
        restoreMana: 4,
      },
      {
        id: 'r3',
        label: '“Keep it. We’re not stopping to picnic.”',
        tone: 'guarded',
        npcResponse: 'Aldric tucks the biscuit away stiffly. "A soldier marches on his stomach, friend, not stubbornness."',
        trustDelta: 0,
      },
    ],
  },

  // --- HEARTH-SEER TORVALD ---
  {
    id: 'banter_torvald_weather',
    npcId: 'shaman_torvald',
    topic: 'Weather',
    title: 'Warm Skies & Soft Bones',
    openingLine:
      'Torvald wipes sweat from his brow and shakes his heavy fur mantle. "Ha! You southern folk call this a chilly morning? In the Freljord, our tea freezes before it hits the cup! Still… my old knees don’t complain about a bit of sunshine."',
    replies: [
      {
        id: 'r1',
        label: '“You’ve carried the winter long enough, Torvald. Enjoy the sun while we have it.”',
        tone: 'warm',
        npcResponse: 'Torvald hums a low, rumbling hearth-song that warms your chest. "Wise words, little wolf. Warmth shared is warmth doubled."',
        trustDelta: 1,
        healHp: 9,
      },
      {
        id: 'r2',
        label: '“Careful, Seer—if you take off that fur cloak, the Avarosans might disown you!”',
        tone: 'witty',
        npcResponse: 'Torvald laughs until the frost charms on his staff jingle. "Truth! They’d think a desert fox stole my beard!"',
        trustDelta: 1,
        restoreMana: 5,
      },
      {
        id: 'r3',
        label: '“Save your breath for the climb ahead.”',
        tone: 'guarded',
        npcResponse: 'Torvald nods quietly, leaning on his rune-staff. "A hurried wolf misses the scent on the wind."',
        trustDelta: 0,
      },
    ],
  },

  // --- SPIRIT-WEAVER SHIORI ---
  {
    id: 'banter_shiori_philosophy',
    npcId: 'elder_shiori',
    topic: 'Philosophy',
    title: 'Tea & Quiet Moments',
    openingLine:
      'Shiori pauses beside a roadside stream where wildflowers bend in the breeze. "Do you notice how the river never fights the boulders? It sings around them, and over centuries, wears them smooth. Tell me, champion—what brings your heart stillness when war grows loud?"',
    replies: [
      {
        id: 'r1',
        label: '“Moments like this—knowing the people walking beside me are worth protecting.”',
        tone: 'warm',
        npcResponse: 'Shiori smiles radiantly, a soft violet glow mending your weariness. "Then your center is stronger than iron, friend."',
        trustDelta: 1,
        healHp: 7,
        restoreMana: 5,
      },
      {
        id: 'r2',
        label: '“A hot meal, a dry bed, and not getting ambushed by cultists for five minutes.”',
        tone: 'witty',
        npcResponse: 'Shiori covers a gentle laugh behind her sleeve. "Simple truths are often the wisest sutras of all!"',
        trustDelta: 1,
        restoreMana: 6,
      },
      {
        id: 'r3',
        label: '“There’s no time for stillness until Vornak is shattered.”',
        tone: 'guarded',
        npcResponse: 'Shiori inclines her head thoughtfully. "A bowstring kept taut forever will snap before the final arrow, traveler."',
        trustDelta: 0,
      },
    ],
  },

  // --- SENTINEL KAELEN ---
  {
    id: 'banter_kaelen_scars',
    npcId: 'sentinel_kaelen',
    topic: 'Old Scars',
    title: 'Sunlight After the Mist',
    openingLine:
      'Kaelen shields his eyes against a break in the clouds, staring at the golden rays for a long second. "Been three years on the Isles. Forgot what birdsong sounds like when it isn’t a wraith mimicking a voice. Funny what you miss."',
    replies: [
      {
        id: 'r1',
        label: 'Walk quietly beside him for a minute so he can simply listen to the sky.',
        tone: 'warm',
        npcResponse: 'Kaelen exhales a long breath he seemed to have held for years. "Thanks, partner. Really… I needed that."',
        trustDelta: 1,
        healHp: 7,
      },
      {
        id: 'r2',
        label: '“When this is over, first round at One-Eyed Grimm’s tavern is on me.”',
        tone: 'witty',
        npcResponse: 'Kaelen smirks and checks his relic sights. "Make it two rounds and a plate of peppered crab, and you’ve got yourself a deal."',
        trustDelta: 1,
        xpBonus: 20,
      },
      {
        id: 'r3',
        label: '“Don’t get nostalgic—stay alert for cult scouts.”',
        tone: 'guarded',
        npcResponse: 'Kaelen’s expression hardens back into steel. "Right. Back on watch."',
        trustDelta: 0,
      },
    ],
  },

  // --- PALE ENVOY VELIA ---
  {
    id: 'banter_velia_campfire',
    npcId: 'envoy_velia',
    topic: 'Campfire',
    title: 'Noxian Wine & Secrets',
    openingLine:
      'Velia strolls effortlessly over rough gravel without speckling her hem. "Tell me honestly, darling—when all this unpleasant business with Mordekaiser is done, what will you do? Retire to a quaint Demacian farm, or claim a throne of your own?"',
    replies: [
      {
        id: 'r1',
        label: '“Keep traveling Runeterra with friends who stood by me when it mattered.”',
        tone: 'warm',
        npcResponse: 'Velia tilts her head, almost charmed despite herself. "Sentimentality… how dangerously unfashionable. And yet, on you, it’s strangely endearing."',
        trustDelta: 1,
        restoreMana: 5,
      },
      {
        id: 'r2',
        label: '“Depends—does the Black Rose offer dental and a lakeside villa?”',
        tone: 'witty',
        npcResponse: 'Velia laughs brightly, tossing you a crimson petal that tingles with arcane vigor. "Oh, careful—keep making me laugh and I might actually sponsor your membership!"',
        trustDelta: 1,
        restoreMana: 6,
      },
      {
        id: 'r3',
        label: '“Make sure the Black Rose doesn’t become the next threat.”',
        tone: 'guarded',
        npcResponse: 'Velia’s eyes glint with cold amusement. "Spoken like a true idealist. Enjoy the view while you’re still useful, darling."',
        trustDelta: -1,
      },
    ],
  },

  // --- UNIVERSAL COMPANION BANTER (ADAPTS TO ANY ACTIVE COMPANION!) ---
  {
    id: 'banter_univ_rainstorm',
    topic: 'Weather',
    title: 'Sudden Roadside Shower',
    openingLine:
      'A sudden cool drizzle patters across the road, filling the air with the scent of wet pine and stone. Your companion glances over with a wry smile. "Of all the days to forget an umbrella—at least the rain washes the road dust off our boots. Do you like storms, or would you rather be by a tavern hearth right now?"',
    replies: [
      {
        id: 'r1',
        label: '“Honestly? Walking through the rain isn’t bad when you’ve got good company.”',
        tone: 'warm',
        npcResponse: 'Your companion grins warmly and falls into step right beside you. "Couldn’t agree more. Let’s keep moving before we turn into river-trolls!"',
        trustDelta: 1,
        healHp: 6,
      },
      {
        id: 'r2',
        label: '“Tavern hearth, hands down—with hot spiced cider and someone else paying!”',
        tone: 'witty',
        npcResponse: 'They laugh out loud, shaking rain off their shoulders. "Ha! Win our next fight and I’ll buy the cider myself!"',
        trustDelta: 1,
        restoreMana: 4,
      },
      {
        id: 'r3',
        label: '“Weather doesn’t matter. Keep your eyes on the treeline.”',
        tone: 'guarded',
        npcResponse: 'They nod quietly, pulling their hood up. "Always on duty, huh? Fair enough."',
        trustDelta: 0,
      },
    ],
  },
  {
    id: 'banter_univ_hometown',
    topic: 'Hometown',
    title: 'Stories of Home',
    openingLine:
      'Crossing a windswept crest overlooking Runeterra’s horizon, your companion slows down to catch their breath. "You know, we’ve seen half the continent already, and I still catch myself thinking about the smell of fresh bread back in my home district. What’s the one thing you miss most when you’re far from home?"',
    replies: [
      {
        id: 'r1',
        label: '“Quiet mornings with family and friends—before the sky started humming with iron.”',
        tone: 'warm',
        npcResponse: 'They nod softly, looking out across the valley. "We’re going to win those quiet mornings back. I promise you that."',
        trustDelta: 1,
        healHp: 6,
      },
      {
        id: 'r2',
        label: '“Sleeping in a bed that doesn’t have tree roots jabbing me in the ribs!”',
        tone: 'witty',
        npcResponse: 'Your companion laughs hard, nearly stumbling over a pebble. "By the stars, yes! A feather pillow sounds like pure magic right now!"',
        trustDelta: 1,
        xpBonus: 18,
      },
      {
        id: 'r3',
        label: '“I don’t look back. Only ahead.”',
        tone: 'guarded',
        npcResponse: 'They study you quietly for a moment before marching on. "Tough shell you wear, champion. Just don’t forget who you’re fighting for."',
        trustDelta: 0,
      },
    ],
  },
  {
    id: 'banter_univ_campfire',
    topic: 'Campfire',
    title: 'Roadside Rest & Laughter',
    openingLine:
      'You pause for a ten-minute breather beside an old waystone. Your companion stretches their arms with an exaggerated groan. "Be honest—have we been walking in circles, or does every signpost in Runeterra get spun around by bored Yordles? My feet are starting to file a formal complaint."',
    replies: [
      {
        id: 'r1',
        label: 'Share water and check the compass together while catching your breath.',
        tone: 'warm',
        npcResponse: 'They take a grateful sip and smile. "Much better. Thanks for pacing the march—ready when you are!"',
        trustDelta: 1,
        healHp: 7,
        restoreMana: 3,
      },
      {
        id: 'r2',
        label: '“Definitely Yordles. Keep an eye on your pockets or your boots will vanish next.”',
        tone: 'witty',
        npcResponse: 'They chuckle and immediately pat their belt pouches just in case. "Hah! Good call—not losing my rations to a Bandle prank!"',
        trustDelta: 1,
        xpBonus: 15,
      },
      {
        id: 'r3',
        label: '“Break’s over. We have miles left to cover.”',
        tone: 'guarded',
        npcResponse: 'They sigh and heave their pack back up. "Alright, alright—marching orders received."',
        trustDelta: 0,
      },
    ],
  },
];

export interface PickedTravelBanter {
  banter: SoloCompanionBanter;
  speakerNpcId: string;
  isRecruitedCompanion: boolean;
}

/**
 * Picks a contextual Companion Travel Banter event for overworld travel (20% chance).
 * Prioritizes recruited allies, then highest-trust acquainted NPCs, falling back to High Archivist Seren's field relay.
 */
export function pickTravelCompanionBanter(
  progress: SoloStoryProgress,
  recruitedNpcIds: string[]
): PickedTravelBanter {
  const seenSet = new Set((progress.seenBanterIds || []).slice(0, 8));

  // Determine active traveling companion pool
  let speakerPool = [...recruitedNpcIds];
  let isRecruitedCompanion = speakerPool.length > 0;

  if (speakerPool.length === 0) {
    // Pick any NPC the player has at least met / bonded slightly with (trust >= 1), else Seren (starter guide)
    const metNpcs = Object.entries(progress.npcTrust || {})
      .filter(([, score]) => Number(score) >= 1)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .map(([id]) => id);
    speakerPool = metNpcs.length > 0 ? metNpcs : ['archivist_seren'];
  }

  const chosenSpeaker = speakerPool[Math.floor(Math.random() * speakerPool.length)];

  // Gather matching specific + universal banters for this speaker
  const specific = SOLO_COMPANION_BANTER.filter((b) => b.npcId === chosenSpeaker);
  const universal = SOLO_COMPANION_BANTER.filter((b) => !b.npcId);
  const combined = [...specific, ...specific, ...universal]; // Weight character-specific banter higher!
  const unseen = combined.filter((b) => !seenSet.has(b.id));
  const pool = unseen.length > 0 ? unseen : combined;
  const picked = pool[Math.floor(Math.random() * pool.length)] || SOLO_COMPANION_BANTER[0];

  return {
    banter: picked,
    speakerNpcId: picked.npcId || chosenSpeaker,
    isRecruitedCompanion,
  };
}
