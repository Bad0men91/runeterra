import { SoloRegionId, StatScores } from '../types';

export interface CoopRegionShopItem {
  id: string;
  name: string;
  kind: 'weapon' | 'armor' | 'elixir' | 'relic';
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
  priceGold: number;
  statSummary: string;
  description: string;
  damageDice?: string;
  damageType?: string;
  keyAbility?: keyof StatScores;
  acBonus?: number;
  healHp?: number;
  restoreMana?: number;
}

export interface CoopNpcDialogueOption {
  id: string;
  label: string;
  tone: 'heroic' | 'pragmatic' | 'ruthless' | 'lore';
  responseText: string;
  trustDelta: number;
  alignmentDelta: number; // +Champion / -Villain
  goldReward?: number;
  xpReward?: number;
  itemReward?: string;
  triggerEnemyId?: string;
}

export interface CoopNpcTrustQuest {
  id: string;
  title: string;
  summary: string;
  skillLabel: string;
  ability: keyof StatScores;
  dc: number;
  enemyId: string;
  rewardXp: number;
  rewardBpXp: number;
  rewardGold: number;
  rewardItem: string;
  alignmentDeltaOnComplete: number;
}

export interface CoopRegionNpc {
  npcId: string; // Matches mergedNpcs key so all custom uploaded portraits render intact
  role: string;
  greeting: string;
  fullTrustGreeting: string;
  dialogueOptions: CoopNpcDialogueOption[];
  trustQuest: CoopNpcTrustQuest;
}

export interface CoopDynamicEncounter {
  id: string;
  type: 'ambush' | 'boss' | 'rescue' | 'event';
  title: string;
  summary: string;
  enemyId?: string;
  skillLabel?: string;
  ability?: keyof StatScores;
  dc?: number;
  heroicChoice?: {
    label: string;
    outcomeText: string;
    alignmentDelta: number;
    trustDelta?: number;
    rewardXp: number;
    rewardGold: number;
    rewardItem?: string;
  };
  villainChoice?: {
    label: string;
    outcomeText: string;
    alignmentDelta: number;
    trustDelta?: number;
    rewardXp: number;
    rewardGold: number;
    rewardItem?: string;
  };
}

export interface CoopLivingRegion {
  regionId: SoloRegionId;
  shopName: string;
  shopkeeperName: string;
  shopkeeperQuote: string;
  shopItems: CoopRegionShopItem[];
  npc: CoopRegionNpc;
  encounters: CoopDynamicEncounter[];
}

export const COOP_FULL_TRUST_THRESHOLD = 10;

export function getCoopNpcTrustTier(score: number): {
  label: string;
  pct: number;
  isFullTrust: boolean;
  colorClass: string;
} {
  const clamped = Math.max(-4, Math.min(COOP_FULL_TRUST_THRESHOLD, score || 0));
  if (clamped >= COOP_FULL_TRUST_THRESHOLD) {
    return { label: 'Full Trust · Master Bond', pct: 100, isFullTrust: true, colorClass: 'text-[#facc15]' };
  }
  if (clamped >= 7) {
    return { label: 'Sworn Confidant', pct: Math.round((clamped / 10) * 100), isFullTrust: false, colorClass: 'text-[#0ac8b9]' };
  }
  if (clamped >= 4) {
    return { label: 'Trusted Ally', pct: Math.round((clamped / 10) * 100), isFullTrust: false, colorClass: 'text-emerald-300' };
  }
  if (clamped >= 1) {
    return { label: 'Acquaintance', pct: Math.round((clamped / 10) * 100), isFullTrust: false, colorClass: 'text-sky-300' };
  }
  if (clamped < 0) {
    return { label: 'Hostile / Distrustful', pct: 5, isFullTrust: false, colorClass: 'text-rose-400' };
  }
  return { label: 'Stranger', pct: 8, isFullTrust: false, colorClass: 'text-[#94a3b8]' };
}

export const COOP_LIVING_REGIONS: Record<SoloRegionId, CoopLivingRegion> = {
  piltover: {
    regionId: 'piltover',
    shopName: 'Ferros & Brass Progress Exchange',
    shopkeeperName: 'Artificer Corin Vane',
    shopkeeperQuote: '"Calibrated brass, licensed optics, and Council-approved clockwork—every gear guaranteed!"',
    shopItems: [
      { id: 'sh_pilt_1', name: 'Warden Precision Carbine', kind: 'weapon', rarity: 'Rare', priceGold: 130, statSummary: '1d10 Piercing (DEX)', description: 'Rifled Piltover Enforcer carbine with brass sightline.', damageDice: '1d10', damageType: 'piercing', keyAbility: 'dex' },
      { id: 'sh_pilt_2', name: 'Clockwork Enforcer Pauldrons', kind: 'armor', rarity: 'Uncommon', priceGold: 95, statSummary: '+2 AC · Light Brass-Weave', description: 'Tailored Piltover patrol armor reinforced with spring-steel plates.', acBonus: 2 },
      { id: 'sh_pilt_3', name: 'Academy Distilled Focus Tonic', kind: 'elixir', rarity: 'Common', priceGold: 40, statSummary: '+18 HP · +10 Mana', description: 'Crisp blue-spark tonic brewed by Piltover scholars.', healHp: 18, restoreMana: 10 },
      { id: 'sh_pilt_4', name: 'Sun-Gate Chrono Compass', kind: 'relic', rarity: 'Epic', priceGold: 220, statSummary: '+2 Initiative · Relic', description: 'Gilded pocket astrolabe attuned to Piltover sky-lanes.' },
    ],
    npc: {
      npcId: 'archivist_seren',
      role: 'Chief Runestone Archivist',
      greeting: '"The Academy bells chime three times before a Runestone tremor. Speak quickly—are you here to safeguard Piltover’s archives or exploit them?"',
      fullTrustGreeting: '"You have proven yourself beyond any Council oath. My sealed inner vault is open to you—and my deepest investigation awaits."',
      dialogueOptions: [
        { id: 'pilt_d1', label: 'Swear to protect the Academy scholars and share your field notes.', tone: 'heroic', responseText: 'Seren exhales with genuine relief. "A rare promise in these gilded halls. Take this research stipend."', trustDelta: 3, alignmentDelta: 15, goldReward: 35, xpReward: 40 },
        { id: 'pilt_d2', label: 'Ask about the history of the Five Runestones beneath the Sun Gates.', tone: 'lore', responseText: '"Each stone anchors a shard of Mordekaiser’s Bastion. Break all five, or Noxus wakes an iron god."', trustDelta: 2, alignmentDelta: 5, xpReward: 30 },
        { id: 'pilt_d3', label: 'Demand a bribe from the Council treasury or leak her research to rivals.', tone: 'ruthless', responseText: 'Seren’s eyes narrow like cut glass. "Take your blood-coin and stay out of my archive, extortionist."', trustDelta: -3, alignmentDelta: -20, goldReward: 90 },
      ],
      trustQuest: {
        id: 'tq_piltover_cipher',
        title: 'The Sealed Vault of the First Artificer',
        summary: 'At Full Trust, Seren unlocks the forbidden sub-vault beneath the Academy where an Iron Cult infiltrator is rewriting the Sun-Gate ley-matrix.',
        skillLabel: 'Arcane Ley-Calibration',
        ability: 'int',
        dc: 15,
        enemyId: 'boss_zaun_inquisitor',
        rewardXp: 320,
        rewardBpXp: 165,
        rewardGold: 360,
        rewardItem: 'Archivist’s Masterwork Astrolabe Blade',
        alignmentDeltaOnComplete: 15,
      },
    },
    encounters: [
      { id: 'enc_pilt_ambush', type: 'ambush', title: 'Sky-Bridge Enforcer Impostors', summary: 'Iron Cult saboteurs disguised as Piltover Wardens block the upper bridge with stun-batons!', enemyId: 'skirmish_cult_scout' },
      { id: 'enc_pilt_rescue', type: 'rescue', title: 'Trapped Apprentice in the Turbine Shaft', summary: 'A young Academy apprentice hangs above a surging pressure valve while a chest of uncut gems slides toward the chute.',
        heroicChoice: { label: 'Pull the apprentice to safety (let the gem chest fall)', outcomeText: 'You haul the terrified student up just in time. The grateful Academy rewards your valor!', alignmentDelta: 22, trustDelta: 2, rewardXp: 90, rewardGold: 60 },
        villainChoice: { label: 'Grab the gem chest and let the apprentice drop into the sump-chute', outcomeText: 'Coldly seizing the gilded coffer, you vanish into the steam as shouts echo below.', alignmentDelta: -25, trustDelta: -2, rewardXp: 70, rewardGold: 210, rewardItem: 'Stolen Council Ruby' } },
      { id: 'enc_pilt_boss', type: 'boss', title: 'Rogue Clockwork Behemoth', summary: 'An overclocked Ferros freight-walker goes berserk in the Progress Plaza!', enemyId: 'boss_zaun_inquisitor' },
    ],
  },

  zaun: {
    regionId: 'zaun',
    shopName: 'Sump-9 Chem-Tinker’s Black Stall',
    shopkeeperName: 'Vex the Pipe-Witch',
    shopkeeperQuote: '"No Council taxes down in the Gray! Buy a breather before the fumes eat your lungs."',
    shopItems: [
      { id: 'sh_zaun_1', name: 'Sump-Saw Chem-Cleaver', kind: 'weapon', rarity: 'Rare', priceGold: 125, statSummary: '1d10 Acid/Slashing (STR)', description: 'Serrated Zaunite salvage blade dripping pressurized caustic oil.', damageDice: '1d10', damageType: 'acid', keyAbility: 'str' },
      { id: 'sh_zaun_2', name: 'Firelight Respirator Cloak', kind: 'armor', rarity: 'Uncommon', priceGold: 90, statSummary: '+2 AC · Toxic Filter', description: 'Stitched green-glass mask and sump-proof leather coat.', acBonus: 2 },
      { id: 'sh_zaun_3', name: 'Stabilized Shimmer Vial', kind: 'elixir', rarity: 'Rare', priceGold: 65, statSummary: '+28 HP · +12 Mana', description: 'Refined micro-dose violet serum that knits wounds in seconds.', healHp: 28, restoreMana: 12 },
      { id: 'sh_zaun_4', name: 'Hover-Board Kinetic Capacitor', kind: 'relic', rarity: 'Epic', priceGold: 210, statSummary: '+15ft Speed · Relic', description: 'Salvaged Firelight thruster core humming with green sparks.' },
    ],
    npc: {
      npcId: 'courier_nyx',
      role: 'Firelight Hover-Runner',
      greeting: '"Keep your boots moving, topsider! Chem-Barons have eyes on every pipe in the Entresol. What’s your angle?"',
      fullTrustGreeting: '"You’re family to the Firelights now. I found where the Barons stashed our missing kids—ready to tear their factory apart?"',
      dialogueOptions: [
        { id: 'zaun_d1', label: 'Offer medicine and clean water filters for the Sump shelter.', tone: 'heroic', responseText: 'Nyx grins wide beneath her goggles. "Whoa—actual clean filters! The kids are gonna love you."', trustDelta: 3, alignmentDelta: 16, xpReward: 45 },
        { id: 'zaun_d2', label: 'Trade street rumors about Iron Cult shipments in the fissures.', tone: 'lore', responseText: '"They haul soul-iron down the Promenade Lift at midnight. Stick with me and we’ll intercept ’em."', trustDelta: 2, alignmentDelta: 4, xpReward: 30, goldReward: 25 },
        { id: 'zaun_d3', label: 'Threaten to sell the Firelight hideout location to a Chem-Baron.', tone: 'ruthless', responseText: 'Nyx draws a sparking wrench. "You rotten topside snake! Try it and see what happens!"', trustDelta: -4, alignmentDelta: -22, triggerEnemyId: 'skirmish_zaun_thug' },
      ],
      trustQuest: {
        id: 'tq_zaun_factory',
        title: 'Break the Chem-Baron’s Shimmer Forge',
        summary: 'At Full Trust, Nyx leads your squad deep into Sump-12 to liberate captive workers and crush Baron Vexel’s armored enforcer.',
        skillLabel: 'Sump Sabotage',
        ability: 'dex',
        dc: 15,
        enemyId: 'sq_zaun_smuggler_boss',
        rewardXp: 340,
        rewardBpXp: 175,
        rewardGold: 390,
        rewardItem: 'Firelight Sovereign Hover-Gauntlets',
        alignmentDeltaOnComplete: 18,
      },
    },
    encounters: [
      { id: 'enc_zaun_ambush', type: 'ambush', title: 'Sump-Alley Chem-Thugs', summary: 'Three augmented street toughs leap from the rusted catwalks demanding your Gold Gears!', enemyId: 'skirmish_zaun_thug' },
      { id: 'enc_zaun_rescue', type: 'rescue', title: 'Gas Leak in the Orphanage Cellar', summary: 'A ruptured chem-pipe floods a basement shelter while a Baron’s armored courier drops his cashbox nearby.',
        heroicChoice: { label: 'Seal the toxic pipe and evacuate every child', outcomeText: 'Your lungs burn, but every child escapes safely. Zaun’s streets whisper your name with pride.', alignmentDelta: 24, trustDelta: 3, rewardXp: 100, rewardGold: 50 },
        villainChoice: { label: 'Lock the shelter door to contain the gas and loot the Baron’s cashbox', outcomeText: 'You walk away heavier with stolen gears while coughing cries fade behind rusted steel.', alignmentDelta: -28, trustDelta: -3, rewardXp: 75, rewardGold: 240 } },
      { id: 'enc_zaun_boss', type: 'boss', title: 'Chem-Tank Juggernaut', summary: 'A mutated Baron enforcer vents green fire across the Zaun Promenade!', enemyId: 'sq_zaun_smuggler_boss' },
    ],
  },

  bilgewater: {
    regionId: 'bilgewater',
    shopName: 'Slaughter Docks Harpoon & Rum Locker',
    shopkeeperName: 'One-Thumb Barnaby',
    shopkeeperQuote: '"Fresh sea-monster bone, dry powder, and lucky charms—no refunds if a kraken eats ya!"',
    shopItems: [
      { id: 'sh_bilge_1', name: 'Kraken-Tooth Boarding Cutlass', kind: 'weapon', rarity: 'Rare', priceGold: 135, statSummary: '1d10 Slashing (DEX/STR)', description: 'Curved serrated saber carved from a Jaull-fish fang.', damageDice: '1d10', damageType: 'slashing', keyAbility: 'dex' },
      { id: 'sh_bilge_2', name: 'Barnacle-Plated Corsair Coat', kind: 'armor', rarity: 'Uncommon', priceGold: 100, statSummary: '+2 AC · Salt-Hardened', description: 'Heavy sea-leather greatcoat lined with brass chain.', acBonus: 2 },
      { id: 'sh_bilge_3', name: 'Buhru Kraken-Spiced Grog', kind: 'elixir', rarity: 'Common', priceGold: 45, statSummary: '+22 HP · +8 Mana', description: 'Fiery Bilgewater rum blessed against Black Mist chills.', healHp: 22, restoreMana: 8 },
      { id: 'sh_bilge_4', name: 'Silver Serpent Lucky Coin', kind: 'relic', rarity: 'Epic', priceGold: 230, statSummary: '+1 Crit Range · Relic', description: 'Ancient Nagakabouros tidal medallion prized by captains.' },
    ],
    npc: {
      npcId: 'captain_maren',
      role: 'Free Fleet Corsair Captain',
      greeting: '"Watch yer step on the wet planks, mate! Half these docks belong to cutthroats, and the other half belong to the Mist."',
      fullTrustGreeting: '"By the Bearded Lady, I’d sail into the Harrowing itself with you at the helm! Ready for the sunken Dread-Galleon?"',
      dialogueOptions: [
        { id: 'bilge_d1', label: 'Split your salvaged booty fairly with Maren’s injured deckhands.', tone: 'heroic', responseText: 'Maren slams her mug down roaring with laughter. "Now THAT is a true captain’s honor!"', trustDelta: 3, alignmentDelta: 15, xpReward: 45 },
        { id: 'bilge_d2', label: 'Ask about the Drowned Iron Anchor pulling ships beneath the bay.', tone: 'lore', responseText: '"Cold iron chains drag entire sloops straight down. Break that anchor or Bilgewater starves."', trustDelta: 2, alignmentDelta: 4, xpReward: 35 },
        { id: 'bilge_d3', label: 'Double-cross her crew and pocket the harbor bounty for yourself.', tone: 'ruthless', responseText: 'Maren’s flintlock clicks. "Double-cross a Blacktide? Ye just bought yerself a swim with the ripper-sharks!"', trustDelta: -4, alignmentDelta: -22, goldReward: 110 },
      ],
      trustQuest: {
        id: 'tq_bilgewater_dreadhull',
        title: 'Plunder of the Ghost-Hulk Leviathan',
        summary: 'At Full Trust, Captain Maren sails you into the cursed shoals to board the Harrowing flagship and slay Dreadhull’s phantom crew.',
        skillLabel: 'Storm-Deck Seamanship',
        ability: 'str',
        dc: 16,
        enemyId: 'boss_bilgewater_reaver',
        rewardXp: 360,
        rewardBpXp: 185,
        rewardGold: 430,
        rewardItem: 'Blacktide’s Twin Storm-Flintlocks',
        alignmentDeltaOnComplete: 15,
      },
    },
    encounters: [
      { id: 'enc_bilge_ambush', type: 'ambush', title: 'Wharf-Rat Boarding Ambush', summary: 'Cutlass-wielding dockside raiders drop from the crane hooks!', enemyId: 'sq_bilgewater_mutineer' },
      { id: 'enc_bilge_rescue', type: 'rescue', title: 'Sinking Merchant Skiff in Ripper Waters', summary: 'A merchant family clings to a splintered hull while unguarded crates of Silver Serpents bob toward your pier.',
        heroicChoice: { label: 'Dive in and haul the family aboard before the sharks close in', outcomeText: 'Every soul makes it ashore alive! Dockside sailors raise a toast to your courage.', alignmentDelta: 22, trustDelta: 2, rewardXp: 95, rewardGold: 70 },
        villainChoice: { label: 'Hook the floating treasure crates and leave the skiff to the sea', outcomeText: 'You drag dripping coin chests onto the pier as the dark tide claims the wreck.', alignmentDelta: -26, trustDelta: -3, rewardXp: 75, rewardGold: 250 } },
      { id: 'enc_bilge_boss', type: 'boss', title: 'The Barnacle Reaver Captain', summary: 'A drowned Bilgewater warlord rises from the tide-stairs with a glowing anchor!', enemyId: 'boss_bilgewater_reaver' },
    ],
  },

  demacia: {
    regionId: 'demacia',
    shopName: 'Silverwing Petricite Armory',
    shopkeeperName: 'Quartermaster Garenth',
    shopkeeperQuote: '"White stone forged against dark sorcery. Stand tall and carry Demacia’s light."',
    shopItems: [
      { id: 'sh_dem_1', name: 'Petricite Vanguard Broadsword', kind: 'weapon', rarity: 'Rare', priceGold: 145, statSummary: '1d10 Radiant/Slashing (STR)', description: 'Gilded silver-white blade that drinks hostile magic.', damageDice: '1d10', damageType: 'slashing', keyAbility: 'str' },
      { id: 'sh_dem_2', name: 'Crownguard White-Stone Buckler', kind: 'armor', rarity: 'Rare', priceGold: 120, statSummary: '+3 AC · Anti-Magic Ward', description: 'Carved Petricite shield inlaid with Demacian wings.', acBonus: 3 },
      { id: 'sh_dem_3', name: 'Dawn-Blessed Petricite Draught', kind: 'elixir', rarity: 'Uncommon', priceGold: 55, statSummary: '+26 HP · Purges Hexes', description: 'Chalk-white restorative tonic used by Silverwing knights.', healHp: 26, restoreMana: 10 },
      { id: 'sh_dem_4', name: 'Crest of the Dauntless', kind: 'relic', rarity: 'Epic', priceGold: 240, statSummary: '+2 Saving Throws · Relic', description: 'Banneret emblem radiating unwavering resolve.' },
    ],
    npc: {
      npcId: 'commander_aldric',
      role: 'Dauntless Vanguard Commander',
      greeting: '"State your oath, traveler. Demacia’s walls have stood for centuries because we do not bend to shadow or tyrants."',
      fullTrustGreeting: '"My blade and my entire garrison stand at your command. Join me at the High Reliquary—the enemy marches."',
      dialogueOptions: [
        { id: 'dem_d1', label: 'Pledge to defend innocent villagers—mage and non-mage alike.', tone: 'heroic', responseText: 'Aldric bows his crested helm. "True justice protects the weak above all politics. You honor us."', trustDelta: 3, alignmentDelta: 18, xpReward: 50 },
        { id: 'dem_d2', label: 'Discuss Noxian siege tactics along the northern border.', tone: 'lore', responseText: '"Their Trifarian warbands test our watchtowers nightly. Together we can hold the ridge."', trustDelta: 2, alignmentDelta: 5, xpReward: 35 },
        { id: 'dem_d3', label: 'Mock Demacian honor and threaten to hand the border plans to Noxus.', tone: 'ruthless', responseText: 'Aldric’s hand slams onto his hilt. "Treasonous cur! Leave my sight before the Vanguard arrests you!"', trustDelta: -4, alignmentDelta: -24, goldReward: 100 },
      ],
      trustQuest: {
        id: 'tq_demacia_siege',
        title: 'Defense of the Silverwing Citadel',
        summary: 'At Full Trust, Commander Aldric entrusts you with the Citadel horn to crush a full Noxian warband assaulting the Petricite gates.',
        skillLabel: 'Vanguard Formation',
        ability: 'str',
        dc: 16,
        enemyId: 'boss_noxus_lieutenant',
        rewardXp: 370,
        rewardBpXp: 190,
        rewardGold: 440,
        rewardItem: 'Aegis of the Silverwing Paragon',
        alignmentDeltaOnComplete: 20,
      },
    },
    encounters: [
      { id: 'enc_dem_ambush', type: 'ambush', title: 'Noxian Border Outriders', summary: 'Crimson scouts ambush your road through the Petricite woods!', enemyId: 'boss_noxus_lieutenant' },
      { id: 'enc_dem_rescue', type: 'rescue', title: 'Wounded Farmhand & Fallen Knight', summary: 'A silver-armored squire lies pinned under a wagon while raiders drive off the village herd.',
        heroicChoice: { label: 'Lift the wagon and shield the wounded squire with your body', outcomeText: 'You save the squire and rally the villagers to drive the raiders back!', alignmentDelta: 24, trustDelta: 3, rewardXp: 105, rewardGold: 80 },
        villainChoice: { label: 'Leave the pinned squire and strip his gilded armor and purse', outcomeText: 'You pry the crest and gold from his trembling grasp and ride off into the mist.', alignmentDelta: -28, trustDelta: -3, rewardXp: 80, rewardGold: 260 } },
      { id: 'enc_dem_boss', type: 'boss', title: 'Trifarian Siege Breaker', summary: 'An ironclad Noxian champion challenges the Demacian road!', enemyId: 'boss_noxus_lieutenant' },
    ],
  },

  freljord: {
    regionId: 'freljord',
    shopName: 'Hearth-Home True-Ice Forge',
    shopkeeperName: 'Bram Iron-Beard',
    shopkeeperQuote: '"Only True Ice and hearth-fire survive the northern gale. Warm your hands and pick your steel!"',
    shopItems: [
      { id: 'sh_frel_1', name: 'Frost-Edge Avarosan Greataxe', kind: 'weapon', rarity: 'Rare', priceGold: 150, statSummary: '1d12 Cold/Slashing (STR)', description: 'Chilled northern battleaxe etched with Ornn’s ram sigil.', damageDice: '1d12', damageType: 'cold', keyAbility: 'str' },
      { id: 'sh_frel_2', name: 'Drüvask Fur & Ice-Mail Mantle', kind: 'armor', rarity: 'Rare', priceGold: 125, statSummary: '+3 AC · Cold Ward', description: 'Thick white-pelt cloak over hammered frost-iron links.', acBonus: 3 },
      { id: 'sh_frel_3', name: 'Hearth-Spiced Elnuk Mead', kind: 'elixir', rarity: 'Common', priceGold: 50, statSummary: '+25 HP · +10 Mana', description: 'Steaming amber brew that drives frostbite from the marrow.', healHp: 25, restoreMana: 10 },
      { id: 'sh_frel_4', name: 'Ember of the Ram-God', kind: 'relic', rarity: 'Epic', priceGold: 250, statSummary: '+3 Fire/Cold Mastery · Relic', description: 'A never-cooling cinder gifted from Ornn’s mountain anvil.' },
    ],
    npc: {
      npcId: 'shaman_torvald',
      role: 'Avarosan Hearth-Seer',
      greeting: '"The blizzards howl with iron chains tonight, warm-blood. Do you bring fire for the tribes, or only more winter?"',
      fullTrustGreeting: '"The Spirit Gods sing your name in the aurora! Come—Ornn’s ancient shrine awaits a worthy champion."',
      dialogueOptions: [
        { id: 'frel_d1', label: 'Share your rations and kindle the watch-fire for the starving scouts.', tone: 'heroic', responseText: 'Torvald nods solemnly. "In the Freljord, sharing hearth-fire makes us kin."', trustDelta: 3, alignmentDelta: 17, xpReward: 50 },
        { id: 'frel_d2', label: 'Ask about the Frostguard ritual beneath the glacier.', tone: 'lore', responseText: '"False ice binds a Runestone deep beneath the crevasse. Only true courage shatters it."', trustDelta: 2, alignmentDelta: 5, xpReward: 35 },
        { id: 'frel_d3', label: 'Snuff their sacred brazier and extort fur pelts from the elders.', tone: 'ruthless', responseText: 'Frost snaps across Torvald’s staff. "May the howling dark swallow your greedy heart!"', trustDelta: -4, alignmentDelta: -24, goldReward: 115 },
      ],
      trustQuest: {
        id: 'tq_freljord_glacier',
        title: 'Trial of Ornn’s Frozen Crucible',
        summary: 'At Full Trust, Torvald guides your party across the whiteout peak to break the Frost-Shaman’s eternal storm.',
        skillLabel: 'Endure the True-Ice Gale',
        ability: 'con',
        dc: 16,
        enemyId: 'boss_freljord_shaman',
        rewardXp: 390,
        rewardBpXp: 200,
        rewardGold: 460,
        rewardItem: 'Ornn-Forged True-Ice War-Hammer',
        alignmentDeltaOnComplete: 18,
      },
    },
    encounters: [
      { id: 'enc_frel_ambush', type: 'ambush', title: 'Winter’s Claw Ravagers', summary: 'Fierce tusk-masked raiders charge out of the snowdrift!', enemyId: 'skirmish_freljord_raider' },
      { id: 'enc_frel_rescue', type: 'rescue', title: 'Lost Poro Herder in the Crevasse', summary: 'A frostbitten herder clings to an ice ledge while his sled of rare furs hangs by a frayed rope.',
        heroicChoice: { label: 'Tie off and haul the herder (and his Poros!) to warm ground', outcomeText: 'The Poros cheer with tiny hearts as the grateful herder gifts you his carved charm!', alignmentDelta: 22, trustDelta: 3, rewardXp: 100, rewardGold: 75 },
        villainChoice: { label: 'Cut the herder’s line so you can pull up the heavy fur-sled alone', outcomeText: 'You drag the rich furs onto the ridge as the wind drowns out his final cry.', alignmentDelta: -30, trustDelta: -4, rewardXp: 85, rewardGold: 270 } },
      { id: 'enc_frel_boss', type: 'boss', title: 'Frostguard Storm-Shaman', summary: 'An ancient iceborn mystic summons jagged glacier pillars!', enemyId: 'boss_freljord_shaman' },
    ],
  },

  ionia: {
    regionId: 'ionia',
    shopName: 'Placidium Spirit-Blossom Pavilion',
    shopkeeperName: 'Master Lin of Navori',
    shopkeeperQuote: '"Harmony sharpens steel faster than rage. Choose with a quiet spirit."',
    shopItems: [
      { id: 'sh_ion_1', name: 'Navori Wind-Petal Katana', kind: 'weapon', rarity: 'Rare', priceGold: 155, statSummary: '1d10 Slashing/Wind (DEX)', description: 'Featherlight Ionian curved blade singing with spirit-wind.', damageDice: '1d10', damageType: 'slashing', keyAbility: 'dex' },
      { id: 'sh_ion_2', name: 'Kinkou Silk-Weave Gi', kind: 'armor', rarity: 'Rare', priceGold: 130, statSummary: '+3 AC · Nimble Evasion', description: 'Enchanted indigo vestments woven with spirit-bark thread.', acBonus: 3 },
      { id: 'sh_ion_3', name: 'Lotus Blossom Spirit Tea', kind: 'elixir', rarity: 'Uncommon', priceGold: 55, statSummary: '+24 HP · +18 Mana', description: 'Fragrant pink-petal infusion restoring body and chi.', healHp: 24, restoreMana: 18 },
      { id: 'sh_ion_4', name: 'Lantern of the First Lands', kind: 'relic', rarity: 'Epic', priceGold: 260, statSummary: '+2 WIS · Spirit Sight', description: 'Floating jade lantern illuminating hidden spirit realms.' },
    ],
    npc: {
      npcId: 'elder_shiori',
      role: 'Kinkou Spirit-Weaver',
      greeting: '"Breathe deeply, traveler. The blossoms weep because iron footsteps scar our sacred groves."',
      fullTrustGreeting: '"Your spirit shines in balance with the First Lands. Walk with me beyond the Spirit Veil."',
      dialogueOptions: [
        { id: 'ion_d1', label: 'Kneel to mend the shattered shrine lanterns with gentle hands.', tone: 'heroic', responseText: 'Warm jade light blooms across the grove. "The spirits remember kindness long after blades rust."', trustDelta: 3, alignmentDelta: 18, xpReward: 55 },
        { id: 'ion_d2', label: 'Meditate beside Shiori to sense the Spirit-Torn Runestone.', tone: 'lore', responseText: '"Listen—the corrupted stone hums beneath the weeping willow. Only united hearts can sever it."', trustDelta: 2, alignmentDelta: 6, xpReward: 40 },
        { id: 'ion_d3', label: 'Shatter a spirit shrine to harvest its raw arcane crystal dust.', tone: 'ruthless', responseText: 'Petals turn to ash. Shiori’s voice chills: "You bring Noxus’s cruelty into sacred ground!"', trustDelta: -4, alignmentDelta: -26, goldReward: 130 },
      ],
      trustQuest: {
        id: 'tq_ionia_veil',
        title: 'Cleanse the Corrupted Spirit Veil',
        summary: 'At Full Trust, Elder Shiori opens the hidden twilight shrine so your party can banish the Shadow Wraith haunting Navori.',
        skillLabel: 'Spirit Harmony Attunement',
        ability: 'wis',
        dc: 16,
        enemyId: 'boss_ionia_wraith',
        rewardXp: 410,
        rewardBpXp: 210,
        rewardGold: 480,
        rewardItem: 'Spirit-Blossom Twin Crescent Blades',
        alignmentDeltaOnComplete: 20,
      },
    },
    encounters: [
      { id: 'enc_ion_ambush', type: 'ambush', title: 'Shadow-Order Assassins', summary: 'Living shadows dart between the cherry trees with gleaming shurikens!', enemyId: 'skirmish_shadow_acolyte' },
      { id: 'enc_ion_rescue', type: 'rescue', title: 'Wounded Spirit Fox in Iron Snares', summary: 'A luminous nine-tailed spirit cub is trapped in Noxian iron wire beside an unguarded war-chest.',
        heroicChoice: { label: 'Free the spirit cub and tend its wounds', outcomeText: 'The spirit blesses your soul with radiant peace and leads you to a hidden blossom cache.', alignmentDelta: 24, trustDelta: 3, rewardXp: 110, rewardGold: 85 },
        villainChoice: { label: 'Sell the trapped spirit to passing shadow-traffickers for gold', outcomeText: 'The forest goes dead silent as dark coin spills into your palm.', alignmentDelta: -30, trustDelta: -4, rewardXp: 85, rewardGold: 290 } },
      { id: 'enc_ion_boss', type: 'boss', title: 'Wraith of the Severed Grove', summary: 'A corrupted spirit-specter tears through the Placidium courtyard!', enemyId: 'boss_ionia_wraith' },
    ],
  },

  shadow_isles: {
    regionId: 'shadow_isles',
    shopName: 'Sentinel Relic Reliquary',
    shopkeeperName: 'Relic-Smith Orla',
    shopkeeperQuote: '"Keep your relic-stone lit! In the Black Mist, light is the only coin that keeps you breathing."',
    shopItems: [
      { id: 'sh_shd_1', name: 'Sentinel Relic-Light Pistol', kind: 'weapon', rarity: 'Epic', priceGold: 185, statSummary: '2d6 Radiant (DEX)', description: 'White-gold Helian sidearm firing purifying beams of light.', damageDice: '2d6', damageType: 'radiant', keyAbility: 'dex' },
      { id: 'sh_shd_2', name: 'Mist-Ward Sentinel Cloak', kind: 'armor', rarity: 'Rare', priceGold: 150, statSummary: '+3 AC · Mist Resistance', description: 'Luminous silver-stitched mantle that repels wraith claws.', acBonus: 3 },
      { id: 'sh_shd_3', name: 'Blessed Waters of Helia', kind: 'elixir', rarity: 'Rare', priceGold: 75, statSummary: '+35 HP · +15 Mana', description: 'Rare tear-shaped phial saved before the Ruination.', healHp: 35, restoreMana: 15 },
      { id: 'sh_shd_4', name: 'Purified Soul-Lantern Shard', kind: 'relic', rarity: 'Epic', priceGold: 275, statSummary: '+1d6 Radiant vs Undead', description: 'Warm crystalline ember stolen back from the Harrowing.' },
    ],
    npc: {
      npcId: 'sentinel_kaelen',
      role: 'Sentinel of Light',
      greeting: '"Stay inside the lantern ring. One breath too deep in the Mist and you’ll join the dead marching on Helia."',
      fullTrustGreeting: '"I’ve watched Sentinels fall for ten years, yet you never blinked. Let’s end the Mist Knight’s reign together."',
      dialogueOptions: [
        { id: 'shd_d1', label: 'Stand first watch so Kaelen can rest and tend his wounds.', tone: 'heroic', responseText: 'Kaelen clasps your forearm. "A Sentinel never forgets who watched their back in the dark."', trustDelta: 3, alignmentDelta: 18, xpReward: 60 },
        { id: 'shd_d2', label: 'Study the ancient ruins of Helia to trace the fifth Runestone.', tone: 'lore', responseText: '"The last anchor drinks straight from the Ruined Vault. Bring every ally you can muster."', trustDelta: 2, alignmentDelta: 5, xpReward: 45 },
        { id: 'shd_d3', label: 'Siphon trapped souls from a broken lantern for forbidden arcane power.', tone: 'ruthless', responseText: 'Kaelen levels his relic rifle. "You feed on the dead just like the Ruined King! Get out!"', trustDelta: -4, alignmentDelta: -28, xpReward: 65, goldReward: 140 },
      ],
      trustQuest: {
        id: 'tq_shadow_helia',
        title: 'Sanctify the Vaults of Ruined Helia',
        summary: 'At Full Trust, Sentinel Kaelen unlocks the inner Helian catacombs to shatter Lord Malvorn, Sovereign of the Black Mist.',
        skillLabel: 'Relic-Light Channeling',
        ability: 'wis',
        dc: 17,
        enemyId: 'boss_shadow_knight',
        rewardXp: 440,
        rewardBpXp: 230,
        rewardGold: 520,
        rewardItem: 'Helia’s Dawnbreaker Relic Cannon',
        alignmentDeltaOnComplete: 22,
      },
    },
    encounters: [
      { id: 'enc_shd_ambush', type: 'ambush', title: 'Harrowing Wraith Pack', summary: 'Emerald-eyed specters erupt from the cracked cobbles!', enemyId: 'skirmish_mist_wraith' },
      { id: 'enc_shd_rescue', type: 'rescue', title: 'Stranded Shipwreck Survivor in the Mist', summary: 'A terrified sailor huddles beneath a fading lantern while a spectral reliquary pulses nearby.',
        heroicChoice: { label: 'Escort the sailor safely to the Sentinel beacon', outcomeText: 'Your light cuts through the wraiths and saves a living soul from eternal torment!', alignmentDelta: 25, trustDelta: 3, rewardXp: 115, rewardGold: 95 },
        villainChoice: { label: 'Extinguish his lantern as a decoy so you can raid the cursed reliquary', outcomeText: 'The wraiths swarm the screaming sailor while you claim a gleaming cursed treasure.', alignmentDelta: -32, trustDelta: -4, rewardXp: 90, rewardGold: 320, rewardItem: 'Cursed Mist Signet' } },
      { id: 'enc_shd_boss', type: 'boss', title: 'Lord Malvorn, Black Mist Knight', summary: 'An armored revenant strides out of the emerald fog raising a soul-cleaver!', enemyId: 'boss_shadow_knight' },
    ],
  },

  noxus: {
    regionId: 'noxus',
    shopName: 'Immortal Bastion Trifarian Forge',
    shopkeeperName: 'Warmason Krol',
    shopkeeperQuote: '"Strength is the only law in Noxus. Buy black iron that won’t snap when the blood flows."',
    shopItems: [
      { id: 'sh_nox_1', name: 'Trifarian Crimson Halberd', kind: 'weapon', rarity: 'Epic', priceGold: 190, statSummary: '1d12+2 Slashing (STR)', description: 'Heavy Noxian war-polearm balanced for cleaving shield walls.', damageDice: '1d12+2', damageType: 'slashing', keyAbility: 'str' },
      { id: 'sh_nox_2', name: 'Bastion Black-Iron Plate', kind: 'armor', rarity: 'Epic', priceGold: 175, statSummary: '+4 AC · Heavy Warplate', description: 'Spiked dark-steel armor forged in the Immortal Bastion.', acBonus: 4 },
      { id: 'sh_nox_3', name: 'Crimson Blood-Wine Flask', kind: 'elixir', rarity: 'Rare', priceGold: 70, statSummary: '+32 HP · Battle Fury', description: 'Alchemical Noxian draught prized by Reckoner gladiators.', healHp: 32, restoreMana: 12 },
      { id: 'sh_nox_4', name: 'Black Rose Cipher Ring', kind: 'relic', rarity: 'Legendary', priceGold: 310, statSummary: '+2 INT & Persuasion · Relic', description: 'Thorned obsidian signet whispering court secrets.' },
    ],
    npc: {
      npcId: 'envoy_velia',
      role: 'Pale Envoy of the Black Rose',
      greeting: '"Welcome to the shadow of the Immortal Bastion. Power respects only cunning or overwhelming force—which do you bring?"',
      fullTrustGreeting: '"At last, an equal worthy of the Rose’s inner circle. I have the secret key to Mordekaiser’s Herald."',
      dialogueOptions: [
        { id: 'nox_d1', label: 'Insist on sparing Noxian citizens caught in the Bastion siege.', tone: 'heroic', responseText: 'Velia tilts her head, intrigued. "Mercy inside Noxus? Bold—and perhaps politically useful."', trustDelta: 2, alignmentDelta: 16, xpReward: 55 },
        { id: 'nox_d2', label: 'Exchange intelligence on the Iron Revenant’s mortal name.', tone: 'lore', responseText: '"Speak Sahn-Uzal’s forgotten truth in the Citadel and his armor will fracture."', trustDelta: 3, alignmentDelta: 0, xpReward: 50 },
        { id: 'nox_d3', label: 'Strike a secret dark pact with the Black Rose to seize the Bastion’s power.', tone: 'ruthless', responseText: 'Velia smiles darkly. "Now you speak the true tongue of empire. Take this cipher stipend."', trustDelta: 3, alignmentDelta: -25, goldReward: 160, xpReward: 50 },
      ],
      trustQuest: {
        id: 'tq_noxus_citadel',
        title: 'Assault on the Iron Bastion Sanctum',
        summary: 'At Full Trust, Velia opens the secret subterranean passage straight into the throne room of Vornak, Aspect of the Iron Revenant.',
        skillLabel: 'Bastion Infiltration',
        ability: 'cha',
        dc: 17,
        enemyId: 'boss_mordekaiser_herald',
        rewardXp: 520,
        rewardBpXp: 280,
        rewardGold: 620,
        rewardItem: 'Sovereign Crown of the Immortal Bastion',
        alignmentDeltaOnComplete: 0,
      },
    },
    encounters: [
      { id: 'enc_nox_ambush', type: 'ambush', title: 'Reckoner Arena Cutthroats', summary: 'Pit fighters block the Bastion steps demanding blood-tribute!', enemyId: 'boss_noxus_lieutenant' },
      { id: 'enc_nox_rescue', type: 'rescue', title: 'Captive Gladiators in Iron Cages', summary: 'Wounded prisoners await execution in the crimson yard while the jailer’s weapon rack sits open.',
        heroicChoice: { label: 'Shatter the cage locks and lead the captives to freedom', outcomeText: 'The freed fighters salute you as a true Champion of the oppressed!', alignmentDelta: 25, trustDelta: 2, rewardXp: 120, rewardGold: 90 },
        villainChoice: { label: 'Force the captives to fight for your amusement and claim the arena purse', outcomeText: 'The blood-crowd roars as you pocket the Reckoner’s heavy purse.', alignmentDelta: -30, trustDelta: 1, rewardXp: 95, rewardGold: 340 } },
      { id: 'enc_nox_boss', type: 'boss', title: 'Vornak, Aspect of the Iron Revenant', summary: 'Mordekaiser’s towering iron herald slams Nightfall’s echo into the obsidian floor!', enemyId: 'boss_mordekaiser_herald' },
    ],
  },

  shurima: {
    regionId: 'shurima',
    shopName: 'Sun-Disc Golden Bazaar',
    shopkeeperName: 'Merchant Sivirah',
    shopkeeperQuote: '"Gold buried beneath a thousand dunes! Trade fairly and the Sun smiles on your journey."',
    shopItems: [
      { id: 'sh_shu_1', name: 'Ascended Sun-Chakram', kind: 'weapon', rarity: 'Epic', priceGold: 180, statSummary: '1d10+2 Radiant (DEX)', description: 'Four-bladed golden throwing cross forged in ancient Shurima.', damageDice: '1d10+2', damageType: 'radiant', keyAbility: 'dex' },
      { id: 'sh_shu_2', name: 'Dune-Walker Gilded Scale', kind: 'armor', rarity: 'Rare', priceGold: 135, statSummary: '+3 AC · Heat Proof', description: 'Sun-reflective bronze scale mail worn by oasis guards.', acBonus: 3 },
      { id: 'sh_shu_3', name: 'Oasis Lotus Nectar', kind: 'elixir', rarity: 'Uncommon', priceGold: 55, statSummary: '+28 HP · +14 Mana', description: 'Sweet golden desert water infused with sun-herbs.', healHp: 28, restoreMana: 14 },
      { id: 'sh_shu_4', name: 'Scarab of the Sun Emperor', kind: 'relic', rarity: 'Epic', priceGold: 265, statSummary: '+2 CHA · Desert Blessing', description: 'Jeweled lapis-and-gold amulet humming with solar heat.' },
    ],
    npc: {
      npcId: 'seeker_azira',
      role: 'Sun-Disc Tomb Seeker',
      greeting: '"The sands shift every hour, wanderer. Walk lightly—ancient Ascended wards still guard these obelisks."',
      fullTrustGreeting: '"You carry the radiance of old Shurima! Help me unseal the Vault of the Golden Sands."',
      dialogueOptions: [
        { id: 'shu_d1', label: 'Help carry water casks to the parched caravan families.', tone: 'heroic', responseText: 'Azira smiles warmly. "Water is worth more than gold in the deep dunes. Thank you."', trustDelta: 3, alignmentDelta: 17, xpReward: 50 },
        { id: 'shu_d2', label: 'Decipher the ancient Sun-Disc hieroglyphs together.', tone: 'lore', responseText: '"These runes warn of Void tunnels beneath the southern sands."', trustDelta: 2, alignmentDelta: 4, xpReward: 40 },
        { id: 'shu_d3', label: 'Rob the tomb relics and leave Azira buried behind a sand-trap.', tone: 'ruthless', responseText: 'Azira narrowly leaps clear! "Thief! May the Xer’Sai hunt your footsteps!"', trustDelta: -4, alignmentDelta: -26, goldReward: 150 },
      ],
      trustQuest: {
        id: 'tq_shurima_vault',
        title: 'Heart of the Sunken Sun-Temple',
        summary: 'At Full Trust, Seeker Azira reveals the buried vault guarded by a sandstone colossus and ancient gold.',
        skillLabel: 'Ancient Relic Decryption',
        ability: 'int',
        dc: 16,
        enemyId: 'boss_noxus_lieutenant',
        rewardXp: 380,
        rewardBpXp: 195,
        rewardGold: 470,
        rewardItem: 'Solar Staff of the Ascended',
        alignmentDeltaOnComplete: 16,
      },
    },
    encounters: [
      { id: 'enc_shu_ambush', type: 'ambush', title: 'Sand-Raider Dune Ambush', summary: 'Masked desert marauders burst out of the golden dunes!', enemyId: 'skirmish_cult_scout' },
      { id: 'enc_shu_rescue', type: 'rescue', title: 'Buried Caravan in a Sandstorm', summary: 'A spice merchant’s wagon sinks into quicksand beside an unearthed relic urn.',
        heroicChoice: { label: 'Anchor a rope and drag the merchant family out of the sand', outcomeText: 'The caravan cheers your name and shares rare desert spices and gold!', alignmentDelta: 22, trustDelta: 3, rewardXp: 95, rewardGold: 85 },
        villainChoice: { label: 'Snatch the golden relic urn and let the dunes swallow the wagon', outcomeText: 'The howling sand buries the cries as you tuck away an ancient relic.', alignmentDelta: -26, trustDelta: -3, rewardXp: 80, rewardGold: 265 } },
      { id: 'enc_shu_boss', type: 'boss', title: 'Obsidian Dune Colossus', summary: 'A towering rune-carved guardian awakens beneath the Sun Disc!', enemyId: 'boss_freljord_shaman' },
    ],
  },

  targon: {
    regionId: 'targon',
    shopName: 'Solari & Lunari Summit Shrine',
    shopkeeperName: 'Oracle Solenne',
    shopkeeperQuote: '"Sun and Moon both watch the climb. Carry starlight into the storm."',
    shopItems: [
      { id: 'sh_tar_1', name: 'Star-Forged Zenith Spear', kind: 'weapon', rarity: 'Epic', priceGold: 195, statSummary: '1d12 Radiant (STR)', description: 'Celestial spear gleaming with dawn-gold mountain fire.', damageDice: '1d12', damageType: 'radiant', keyAbility: 'str' },
      { id: 'sh_tar_2', name: 'Moon-Silver Crescent Mantle', kind: 'armor', rarity: 'Epic', priceGold: 165, statSummary: '+4 AC · Celestial Guard', description: 'Luminous silvery cloak blessed by Lunari stargazers.', acBonus: 4 },
      { id: 'sh_tar_3', name: 'Starlight Ambrosia Phial', kind: 'elixir', rarity: 'Rare', priceGold: 75, statSummary: '+34 HP · +20 Mana', description: 'Liquid moonlight collected atop Mount Targon’s ridges.', healHp: 34, restoreMana: 20 },
      { id: 'sh_tar_4', name: 'Aspect’s Astral Prism', kind: 'relic', rarity: 'Legendary', priceGold: 300, statSummary: '+2 All Saves · Relic', description: 'Floating crystal refracting constellation light.' },
    ],
    npc: {
      npcId: 'stargazer_lyra',
      role: 'Celestial Stargazer',
      greeting: '"Look upward, climber. The constellations bend whenever a mortal chooses between light and ruin."',
      fullTrustGreeting: '"The stars themselves have chosen you. Ascend the final ridge with me and claim an Aspect’s blessing."',
      dialogueOptions: [
        { id: 'tar_d1', label: 'Broker peace between a wounded Solari guard and a Lunari pilgrim.', tone: 'heroic', responseText: 'Lyra’s eyes shimmer with starlight. "You heal wounds older than mountains."', trustDelta: 3, alignmentDelta: 20, xpReward: 60 },
        { id: 'tar_d2', label: 'Read the constellation chart foretelling the Iron Return.', tone: 'lore', responseText: '"An iron star eclipses the east—only champions of unyielding will can shatter it."', trustDelta: 2, alignmentDelta: 6, xpReward: 45 },
        { id: 'tar_d3', label: 'Smash the celestial telescope and steal the moon-silver lenses.', tone: 'ruthless', responseText: 'Thunder cracks above the peak. "Even the heavens despise your greed!"', trustDelta: -4, alignmentDelta: -26, goldReward: 155 },
      ],
      trustQuest: {
        id: 'tq_targon_summit',
        title: 'Trial of the Celestial Peak',
        summary: 'At Full Trust, Stargazer Lyra guides your squad up the star-lit summit to face an Aspect’s fallen sentinel.',
        skillLabel: 'Ascend the Star-Ridge',
        ability: 'con',
        dc: 17,
        enemyId: 'boss_ionia_wraith',
        rewardXp: 450,
        rewardBpXp: 235,
        rewardGold: 530,
        rewardItem: 'Mantle of the Twin Aspects',
        alignmentDeltaOnComplete: 22,
      },
    },
    encounters: [
      { id: 'enc_tar_ambush', type: 'ambush', title: 'Fallen Mountain Zealots', summary: 'Corrupted ridge-warriors block the narrow cliff path!', enemyId: 'skirmish_freljord_raider' },
      { id: 'enc_tar_rescue', type: 'rescue', title: 'Exhausted Pilgrim on the Cliff-Edge', summary: 'A freezing climber slips on black ice while carrying a sealed golden reliquary.',
        heroicChoice: { label: 'Brace your rope and carry the climber down to the warm shrine', outcomeText: 'Golden sunrise warms your shoulders as the pilgrim blesses your journey!', alignmentDelta: 24, trustDelta: 3, rewardXp: 110, rewardGold: 85 },
        villainChoice: { label: 'Take the reliquary from his frozen fingers and leave him to the ridge', outcomeText: 'The stars dim above you as you pocket the heavy golden relic.', alignmentDelta: -30, trustDelta: -4, rewardXp: 85, rewardGold: 300 } },
      { id: 'enc_tar_boss', type: 'boss', title: 'Star-Eater Gargoyle', summary: 'A corrupted celestial sentinel dives from the clouds!', enemyId: 'boss_shadow_knight' },
    ],
  },

  ixtal: {
    regionId: 'ixtal',
    shopName: 'Ixaocan Elemental Conservatory',
    shopkeeperName: 'Elementalist Zora',
    shopkeeperQuote: '"Earth, wind, water, and flame obey true Axioms. Prove your respect for the jungle."',
    shopItems: [
      { id: 'sh_ixt_1', name: 'Ixtali Axiom-Ring Blade', kind: 'weapon', rarity: 'Epic', priceGold: 175, statSummary: '1d10+1 Elemental (DEX)', description: 'Spinning jade-and-gold elemental ohmlatl blade.', damageDice: '1d10+1', damageType: 'force', keyAbility: 'dex' },
      { id: 'sh_ixt_2', name: 'Canopy Emerald Scale Vest', kind: 'armor', rarity: 'Rare', priceGold: 130, statSummary: '+3 AC · Jungle Camo', description: 'Living vine-woven carapace reinforced with jade plates.', acBonus: 3 },
      { id: 'sh_ixt_3', name: 'Ixaocan Rainforest Sap Elixir', kind: 'elixir', rarity: 'Uncommon', priceGold: 55, statSummary: '+28 HP · +14 Mana', description: 'Glowing emerald nectar harvested from ancient canopy trees.', healHp: 28, restoreMana: 14 },
      { id: 'sh_ixt_4', name: 'Jade Axiom Focus Stone', kind: 'relic', rarity: 'Epic', priceGold: 245, statSummary: '+2 Spell Power · Relic', description: 'Geometric green prism resonating with primal elements.' },
    ],
    npc: {
      npcId: 'weaver_kael',
      role: 'Ixtali Axiom-Weaver',
      greeting: '"Outsiders rarely survive the jungle wards. Show discipline, and Ixaocan’s elemental mastery may aid you."',
      fullTrustGreeting: '"You weave respect and strength like a true Yun Tal master. Let us seal the Void breach in the deep canopy."',
      dialogueOptions: [
        { id: 'ixt_d1', label: 'Help mend the damaged elemental water-aqueducts for the villages.', tone: 'heroic', responseText: 'Kael inclines his head. "Few outsiders care for balance. You earn Ixtal’s favor."', trustDelta: 3, alignmentDelta: 16, xpReward: 50 },
        { id: 'ixt_d2', label: 'Study the four primal Axioms carved into the emerald terrace.', tone: 'lore', responseText: '"Earth holds, Flame cleanses, Water adapts, Wind strikes. Remember that in battle."', trustDelta: 2, alignmentDelta: 5, xpReward: 40 },
        { id: 'ixt_d3', label: 'Burn a sacred grove to flush out rare jungle beasts for trophy gold.', tone: 'ruthless', responseText: 'Vines lash furiously around Kael. "Vandal! The jungle itself will cast you out!"', trustDelta: -4, alignmentDelta: -26, goldReward: 145 },
      ],
      trustQuest: {
        id: 'tq_ixtal_canopy',
        title: 'Heart of the Primal Jungle',
        summary: 'At Full Trust, Axiom-Weaver Kael leads you beneath the emerald waterfall to banish an elemental corruption.',
        skillLabel: 'Elemental Axiom Channel',
        ability: 'int',
        dc: 16,
        enemyId: 'boss_ionia_wraith',
        rewardXp: 390,
        rewardBpXp: 205,
        rewardGold: 465,
        rewardItem: 'Yun Tal’s Sovereign Elemental Ring',
        alignmentDeltaOnComplete: 18,
      },
    },
    encounters: [
      { id: 'enc_ixt_ambush', type: 'ambush', title: 'Jungle Stalker Pack', summary: 'Camouflaged elemental hunters leap from the giant fern canopy!', enemyId: 'skirmish_shadow_acolyte' },
      { id: 'enc_ixt_rescue', type: 'rescue', title: 'Trapped Botanist in Strangler Vines', summary: 'An Ixtali scholar is tangled in venomous vines next to a gleaming jade idol.',
        heroicChoice: { label: 'Cut the scholar free and apply antidote herbs', outcomeText: 'The relieved scholar rewards you with emerald coin and jungle lore!', alignmentDelta: 22, trustDelta: 3, rewardXp: 95, rewardGold: 80 },
        villainChoice: { label: 'Leave the scholar tangled and pry loose the priceless jade idol', outcomeText: 'You slip into the mist with the heavy emerald statue.', alignmentDelta: -26, trustDelta: -3, rewardXp: 80, rewardGold: 260 } },
      { id: 'enc_ixt_boss', type: 'boss', title: 'Primal Stone Elemental', summary: 'A moss-draped obsidian titan rises from the sacred waterfall!', enemyId: 'boss_freljord_shaman' },
    ],
  },

  bandle_city: {
    regionId: 'bandle_city',
    shopName: 'Whimsical Bandlewood Curiosity Cart',
    shopkeeperName: 'Tinkerbell Fizzwick',
    shopkeeperQuote: '"Half magic, half mischief, 100% Yordle-approved! Mind the giggling teapots!"',
    shopItems: [
      { id: 'sh_ban_1', name: 'Glade-Sparkling Yordle Slingshot', kind: 'weapon', rarity: 'Rare', priceGold: 120, statSummary: '1d10 Force/Whimsy (DEX)', description: 'Enchanted acorn-launcher firing dazzling fae starbolts.', damageDice: '1d10', damageType: 'force', keyAbility: 'dex' },
      { id: 'sh_ban_2', name: 'Mushroom-Cap Glade Hat & Cape', kind: 'armor', rarity: 'Uncommon', priceGold: 95, statSummary: '+2 AC · Fae Luck', description: 'Plush polka-dot Bandlewood cloak shimmering with illusion dust.', acBonus: 2 },
      { id: 'sh_ban_3', name: 'Purple Cupcake of Giant Pep', kind: 'elixir', rarity: 'Common', priceGold: 40, statSummary: '+22 HP · +16 Mana', description: 'Tastes like purple! Instantly restores energy and spirits.', healHp: 22, restoreMana: 16 },
      { id: 'sh_ban_4', name: 'Pocket Bandle Portal-Key', kind: 'relic', rarity: 'Epic', priceGold: 225, statSummary: '+2 DEX · Portal Charm', description: 'Singing brass key that hums near hidden Yordle doors.' },
    ],
    npc: {
      npcId: 'keeper_pip',
      role: 'Yordle Portal-Keeper',
      greeting: '"Oh! Visitors! Don’t step on the singing daisies—they bite when they’re grumpy! Fancy an adventure?"',
      fullTrustGreeting: '"Bestest friends in all of Runeterra! Ready to chase down the portal-gobbling gremlin king?!"',
      dialogueOptions: [
        { id: 'ban_d1', label: 'Help Pip wrangle the runaway fluffy Poros back into the glade.', tone: 'heroic', responseText: 'Pip bounces three feet in the air! "Yippee! You’re officially an Honorary Yordle!"', trustDelta: 3, alignmentDelta: 16, xpReward: 45, goldReward: 30 },
        { id: 'ban_d2', label: 'Ask how Bandle Portals connect every corner of Runeterra.', tone: 'lore', responseText: '"Follow a giggle and three fireflies—boom, you’re halfway across the world!"', trustDelta: 2, alignmentDelta: 5, xpReward: 35 },
        { id: 'ban_d3', label: 'Swipe Pip’s portal charms and trample the lantern-shrooms.', tone: 'ruthless', responseText: 'Pip’s ears droop and spark with fae lightning. "Hey! Mean bully! No cupcakes for YOU!"', trustDelta: -4, alignmentDelta: -22, goldReward: 110 },
      ],
      trustQuest: {
        id: 'tq_bandle_portal',
        title: 'The Great Bandlewood Portal Caper',
        summary: 'At Full Trust, Portal-Keeper Pip invites you through a rainbow doorway to stop a dark shadow-imp stealing Runeterra’s dreams.',
        skillLabel: 'Fae Whimsy Acrobatics',
        ability: 'dex',
        dc: 15,
        enemyId: 'boss_ionia_wraith',
        rewardXp: 350,
        rewardBpXp: 185,
        rewardGold: 410,
        rewardItem: 'Bandlewood Starlight Whimsy Wand',
        alignmentDeltaOnComplete: 18,
      },
    },
    encounters: [
      { id: 'enc_ban_ambush', type: 'ambush', title: 'Shadow-Gremlin Mischief Ambush', summary: 'Cackling dark-glade tricksters leap out of a hollow oak!', enemyId: 'skirmish_cult_scout' },
      { id: 'enc_ban_rescue', type: 'rescue', title: 'Lost Yordle Baker in the Bramble Maze', summary: 'A tiny baker is stuck in thorny fae brambles beside a spilled cart of golden honey-tarts.',
        heroicChoice: { label: 'Carefully clear the brambles and escort the baker home', outcomeText: 'The joyful baker rewards you with warm tarts and sparkling fae gold!', alignmentDelta: 20, trustDelta: 3, rewardXp: 90, rewardGold: 70 },
        villainChoice: { label: 'Steal the baker’s magic rolling pin and leave them tangled', outcomeText: 'You stroll off with the enchanted prize while tiny shouts echo behind you.', alignmentDelta: -24, trustDelta: -3, rewardXp: 70, rewardGold: 220 } },
      { id: 'enc_ban_boss', type: 'boss', title: 'Nightmare Bramble-Fiend', summary: 'A twisted thorn-monster crashes into the glowing glade!', enemyId: 'boss_bilgewater_reaver' },
    ],
  },

  icathia: {
    regionId: 'icathia',
    shopName: 'Rift-Edge Scavenger Cache',
    shopkeeperName: 'Wasteland Broker Malz',
    shopkeeperQuote: '"The Void consumes everything—might as well trade what survives before the purple cracks widen."',
    shopItems: [
      { id: 'sh_ica_1', name: 'Void-Chitin Rift-Cleaver', kind: 'weapon', rarity: 'Epic', priceGold: 195, statSummary: '2d6 Psychic/Slashing (STR)', description: 'Razor-edged purple carapace blade humming with abyssal hunger.', damageDice: '2d6', damageType: 'psychic', keyAbility: 'str' },
      { id: 'sh_ica_2', name: 'Icathian Null-Plate Harness', kind: 'armor', rarity: 'Epic', priceGold: 170, statSummary: '+4 AC · Void Ward', description: 'Runic bronze armor etched to resist Void whispers.', acBonus: 4 },
      { id: 'sh_ica_3', name: 'Distilled Rift-Ichor Tonic', kind: 'elixir', rarity: 'Rare', priceGold: 75, statSummary: '+35 HP · +20 Mana', description: 'Bitter violet draught stabilizing frayed nerves and wounds.', healHp: 35, restoreMana: 20 },
      { id: 'sh_ica_4', name: 'Shard of Fallen Icathia', kind: 'relic', rarity: 'Legendary', priceGold: 320, statSummary: '+3 INT · Forbidden Relic', description: 'Pulsing obsidian fragment from the ruined mage-city.' },
    ],
    npc: {
      npcId: 'watcher_zarek',
      role: 'Rift-Watcher Veteran',
      greeting: '"Don’t stare into the violet fissures. They stare back—and they learn your name."',
      fullTrustGreeting: '"You stood firm at the edge of oblivion. Help me collapse the abyssal brood-nest once and for all."',
      dialogueOptions: [
        { id: 'ica_d1', label: 'Reinforce Zarek’s perimeter wards so nearby settlements stay safe.', tone: 'heroic', responseText: 'Zarek exhales grimly. "That buys the southern villages another month of life. Respect."', trustDelta: 3, alignmentDelta: 18, xpReward: 60 },
        { id: 'ica_d2', label: 'Inspect the Void-scarred obelisks to trace abyssal movement.', tone: 'lore', responseText: '"The Rift-beasts swarm whenever the Iron Cult tampers with ancient runes."', trustDelta: 2, alignmentDelta: 4, xpReward: 45 },
        { id: 'ica_d3', label: 'Widen a small Void crack to harvest unstable abyssal crystal.', tone: 'ruthless', responseText: 'Purple lightning erupts! Zarek draws his blade: "Madman! You’ll doom us all!"', trustDelta: -4, alignmentDelta: -30, goldReward: 175, xpReward: 60 },
      ],
      trustQuest: {
        id: 'tq_icathia_rift',
        title: 'Seal the Abyssal Brood-Rift',
        summary: 'At Full Trust, Rift-Watcher Zarek guides you to the central crater to slay the Void Leviathan clawing into Runeterra.',
        skillLabel: 'Hold Against Void Whispers',
        ability: 'wis',
        dc: 17,
        enemyId: 'boss_shadow_knight',
        rewardXp: 470,
        rewardBpXp: 250,
        rewardGold: 560,
        rewardItem: 'Rift-Sealer’s Obsidian War-Scythe',
        alignmentDeltaOnComplete: 20,
      },
    },
    encounters: [
      { id: 'enc_ica_ambush', type: 'ambush', title: 'Voidling Swarm Surge', summary: 'Chittering purple carapace beasts burst out of the cracked marble!', enemyId: 'skirmish_mist_wraith' },
      { id: 'enc_ica_rescue', type: 'rescue', title: 'Trapped Explorer Beside a Widening Rift', summary: 'A Shuriman cartographer is pinned beneath fallen marble as Void energy pulls at his satchel of rare gems.',
        heroicChoice: { label: 'Heave the marble slab off him and pull him clear of the Rift', outcomeText: 'You save the explorer’s life and earn his lifelong gratitude!', alignmentDelta: 25, trustDelta: 3, rewardXp: 115, rewardGold: 95 },
        villainChoice: { label: 'Snatch the gem satchel and shove him back to distract the Voidlings', outcomeText: 'Cold ambition wins the day as you escape with a glittering abyssal haul.', alignmentDelta: -34, trustDelta: -4, rewardXp: 95, rewardGold: 350 } },
      { id: 'enc_ica_boss', type: 'boss', title: 'Abyssal Void-Ravager', summary: 'A monstrous violet horror crawls up from the crater floor!', enemyId: 'boss_shadow_knight' },
    ],
  },

  howling_abyss: {
    regionId: 'howling_abyss',
    shopName: 'Bridge-End Frost-Watch Depot',
    shopkeeperName: 'Gregor the Bridge-Ghost',
    shopkeeperQuote: '"Still standing watch after centuries! Take warm steel—the Watchers stir below!"',
    shopItems: [
      { id: 'sh_aby_1', name: 'Abyssal Bridge-Guard Halberd', kind: 'weapon', rarity: 'Epic', priceGold: 190, statSummary: '1d12+2 Cold (STR)', description: 'Ancient iceborn polearm forged to hold the narrow bridge.', damageDice: '1d12+2', damageType: 'cold', keyAbility: 'str' },
      { id: 'sh_aby_2', name: 'Watcher-Bane True-Ice Greatplate', kind: 'armor', rarity: 'Epic', priceGold: 180, statSummary: '+4 AC · Unbreakable', description: 'Runed glacial plate hammered for bridge-defenders.', acBonus: 4 },
      { id: 'sh_aby_3', name: 'Poro-Snax & Boiling Frost-Broth', kind: 'elixir', rarity: 'Rare', priceGold: 65, statSummary: '+34 HP · +16 Mana', description: 'Hearty bridge rations loved by warriors and Poros alike.', healHp: 34, restoreMana: 16 },
      { id: 'sh_aby_4', name: 'Horn of the Howling Bridge', kind: 'relic', rarity: 'Legendary', priceGold: 310, statSummary: '+2 STR & Resolve · Relic', description: 'War-horn whose blast echoes across the bottomless chasm.' },
    ],
    npc: {
      npcId: 'warden_gretta',
      role: 'Howling Abyss Bridge-Warden',
      greeting: '"Hold the railing! One slip on this ice and you’ll fall forever into the Watchers’ prison."',
      fullTrustGreeting: '"No warrior has held this bridge like you. Sound the great horn—let’s shatter the Abyssal Siege!"',
      dialogueOptions: [
        { id: 'aby_d1', label: 'Reinforce the fractured bridge chains in the freezing gale.', tone: 'heroic', responseText: 'Gretta laughs against the storm. "Now THAT is true Iceborn grit!"', trustDelta: 3, alignmentDelta: 18, xpReward: 60 },
        { id: 'aby_d2', label: 'Listen to the ancient legends of the Frozen Watchers below.', tone: 'lore', responseText: '"Three Sisters sealed them in True Ice. We make sure they never wake."', trustDelta: 2, alignmentDelta: 5, xpReward: 45 },
        { id: 'aby_d3', label: 'Push a rival scavenger’s supply cart into the abyss to claim the toll.', tone: 'ruthless', responseText: 'Gretta’s axe gleams. "Cold-blooded brute! Do that again and you go over the edge next!"', trustDelta: -4, alignmentDelta: -28, goldReward: 160 },
      ],
      trustQuest: {
        id: 'tq_abyss_bridge',
        title: 'Last Stand on the Howling Bridge',
        summary: 'At Full Trust, Bridge-Warden Gretta sounds the ancient horn to repel a massive Frostguard & Iron Cult vanguard.',
        skillLabel: 'Hold the Frozen Bridge',
        ability: 'str',
        dc: 17,
        enemyId: 'boss_freljord_shaman',
        rewardXp: 480,
        rewardBpXp: 255,
        rewardGold: 570,
        rewardItem: 'Gretta’s Eternal True-Ice Greatsword',
        alignmentDeltaOnComplete: 22,
      },
    },
    encounters: [
      { id: 'enc_aby_ambush', type: 'ambush', title: 'Bridge-Raider Iceborn Skirmish', summary: 'Horned warriors charge straight down the narrow frozen span!', enemyId: 'skirmish_freljord_raider' },
      { id: 'enc_aby_rescue', type: 'rescue', title: 'Slipping Courier on the Broken Arch', summary: 'A northern scout dangles from an icicle above the bottomless chasm while his supply pack slides toward you.',
        heroicChoice: { label: 'Throw your cloak-line and hoist the scout back onto the bridge', outcomeText: 'The scout clasps your hand in awe and shares his northern bounty!', alignmentDelta: 25, trustDelta: 3, rewardXp: 115, rewardGold: 95 },
        villainChoice: { label: 'Grab the heavy gold-laden pack and watch the icicle snap', outcomeText: 'Only the howling wind answers as you claim the fallen scout’s fortune.', alignmentDelta: -32, trustDelta: -4, rewardXp: 90, rewardGold: 330 } },
      { id: 'enc_aby_boss', type: 'boss', title: 'Glacial Watcher-Herald', summary: 'An enormous frost-bound terror climbs up the bridge pillars!', enemyId: 'boss_freljord_shaman' },
    ],
  },
};
