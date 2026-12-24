import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Character, StatScores, SkillEntry, EquippedWeapon, Spell, WeaponItem, EquippedArmor, GearItem, PotionItem, LedgerTransaction, WorldBook, EternalMilestoneCallout } from '../types';
import { AnimatedBookReaderModal } from './AnimatedBookReaderModal';
import { useCampaign } from '../context/CampaignContext';
import { itemsData, potionsData, containersData } from '../data/itemsData';
import { PortraitStudioModal } from './PortraitStudioModal';
import { DowntimeWorkshopModal } from './DowntimeWorkshopModal';
import { EstatesCharacterTab } from './EstatesCharacterTab';
import { MailboxTab } from './MailboxTab';
import { EquipmentPaperDollView } from './EquipmentPaperDollView';
import { CharacterBiographySection } from './CharacterBiographySection';
import { CharacterCookingStudio } from './CharacterCookingStudio';
import { HomeUniversalStorageTab } from './HomeUniversalStorageTab';
import { triggerSpellVfx } from '../utils/vfxTriggers';
import { cleanRealMailOnly, isLetterForCharacter } from '../data/defaultMailData';
import { compressAndProcessImage } from '../utils/imageUtils';
import { computeCharacterGearStats, normalizeItemImageKey, getItemStatProfile, formatStatProfileBadges } from '../utils/equipmentStats';
import { ItemArtLightboxModal, getCategoryFallbackEmoji } from './ItemArtLightboxModal';
import { MasteryCrestBadge } from './MasteryCrestBadge';
import { MasteryAndTitlesPanel } from './MasteryAndTitlesPanel';
import { OrnnMasterworkPanel } from './OrnnMasterworkPanel';
import { RestDowntimeHubModal } from './RestDowntimeHubModal';
import { evaluateUnlockedTitles } from '../data/masteryTitlesData';
import { ShimmerVoidCorruptionPanel, CharacterEternalsPanel, EternalMilestoneToastStack } from './CorruptionAndEternalsPanel';
import { transferCharacterTrophiesToShop } from '../data/campaignSystemsData';
import { Shield, Sparkles, Moon, Plus, Minus, Trash2, X, Dices, ChevronRight, Heart, Zap, Footprints, AlertTriangle, Feather, Search, FlaskConical, Package, Hammer, Landmark, Swords, Scroll, User, Coins, Mail, BookOpen, Award, Flame, Utensils, Home, Upload, Camera, Tent, Skull, Trophy, Lock, UserCheck, ArrowLeftRight } from 'lucide-react';
import { getCharacterOwnerLabel, isCharacterUnclaimed } from '../utils/characterOwnership';

interface CharacterSheetModalProps {
  character: Character | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (char: Character) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  readOnly?: boolean;
  isOwnedByCurrentUser?: boolean;
  onClaimCharacter?: (char: Character) => Promise<void>;
  onUnclaimCharacter?: (char: Character) => Promise<void>;
}

const SKILLS_LIST: SkillEntry[] = [
  // --- STRENGTH SKILLS ---
  { key: 'grit', label: 'Grit', sub: 'forcing your way through with raw strength', ability: 'str' },
  { key: 'ironGrip', label: 'Iron Grip', sub: 'grappling, climbing sheer cliffs, holding gates', ability: 'str' },
  { key: 'siegeBreak', label: 'Siege Break', sub: 'smashing barricades, doors, and heavy iron chains', ability: 'str' },
  { key: 'bruteForce', label: 'Brute Force', sub: 'hauling heavy loads and intimidation by physique', ability: 'str' },
  { key: 'swimming', label: 'Rough-Water Swimming', sub: 'navigating ocean currents, rapids, and deep diving', ability: 'str' },
  { key: 'mightSlam', label: 'Might Slam', sub: 'shield bashing, tackling, and knocking foes off feet', ability: 'str' },

  // --- DEXTERITY SKILLS ---
  { key: 'fleetfoot', label: 'Fleetfoot', sub: 'balance, tumbling, acrobatic movement', ability: 'dex' },
  { key: 'quickhand', label: 'Quickhand', sub: 'pickpocketing, sleight of hand, untying knots', ability: 'dex' },
  { key: 'shadowstep', label: 'Shadowstep', sub: 'sneaking and staying unseen in darkness', ability: 'dex' },
  { key: 'locksmith', label: 'Locksmithing', sub: 'picking locks, bypassing mechanical traps', ability: 'dex' },
  { key: 'trickThrow', label: 'Trick Throw', sub: 'throwing daggers, pebbles, and items with precision', ability: 'dex' },
  { key: 'evasion', label: 'Evasion Reflex', sub: 'dodging falling rocks, traps, and area blasts', ability: 'dex' },
  { key: 'ropework', label: 'Ropework', sub: 'tying intricate knots, rappelling, and binding captives', ability: 'dex' },

  // --- CONSTITUTION SKILLS ---
  { key: 'hardiness', label: 'Hardiness', sub: 'pushing through pain, hunger, and physical exhaustion', ability: 'con' },
  { key: 'venomResist', label: 'Venom Resistance', sub: 'enduring poisons, toxic spores, and spoiled food', ability: 'con' },
  { key: 'breathHold', label: 'Deep Breath Hold', sub: 'underwater diving, enduring smoke or gas chambers', ability: 'con' },
  { key: 'secondWind', label: 'Second Wind', sub: 'shrugging off fatigue during forced marches', ability: 'con' },
  { key: 'ironGut', label: 'Iron Gut', sub: 'consuming questionable trail food and heavy tavern spirits', ability: 'con' },

  // --- INTELLIGENCE SKILLS ---
  { key: 'runeLore', label: 'Rune-Lore', sub: 'magic theory, wards, ancient runic script, and workings', ability: 'int' },
  { key: 'oldRecords', label: 'Old Records', sub: 'history, fallen empires, royal lineages, and ancient wars', ability: 'int' },
  { key: 'deduction', label: 'Deduction', sub: 'piecing together crime scenes, clues, and mystery logic', ability: 'int' },
  { key: 'wildlore', label: 'Wildlore', sub: 'terrain, magical fauna, monsters, and natural world', ability: 'int' },
  { key: 'godlore', label: 'Godlore', sub: 'the six gods, ancient cults, temples, and sacred rites', ability: 'int' },
  { key: 'coinSense', label: 'Coin-Sense', sub: 'appraising value, real estate prices, and merchant trade', ability: 'int' },
  { key: 'alchemyLore', label: 'Alchemy-Lore', sub: 'identifying potions, poisons, minerals, and reagents', ability: 'int' },
  { key: 'cartography', label: 'Cartography', sub: 'reading maps, surveying land, and spotting hidden paths', ability: 'int' },
  { key: 'tactics', label: 'Battlefield Tactics', sub: 'analyzing military formations, siege engines, and squad combat', ability: 'int' },
  { key: 'cryptography', label: 'Cryptography', sub: 'deciphering secret codes, ciphers, and ancient dialects', ability: 'int' },

  // --- WISDOM SKILLS ---
  { key: 'sharpSenses', label: 'Sharp Senses', sub: 'noticing hidden ambushers, secret doors, and subtle cues', ability: 'wis' },
  { key: 'truthSense', label: 'Truth-Sense', sub: 'reading body language, detecting lies and hidden motives', ability: 'wis' },
  { key: 'wayfinding', label: 'Wayfinding', sub: 'tracking prints, navigating wilderness, and finding water', ability: 'wis' },
  { key: 'healersHand', label: "Healer's Hand", sub: 'treating battlefield wounds, setting bones, curing fevers', ability: 'wis' },
  { key: 'beastcraft', label: 'Beastcraft', sub: 'calming wild beasts, riding mounts, and training hawks', ability: 'wis' },
  { key: 'intuition', label: 'Intuition', sub: 'sensing bad omens, sudden danger, and unnatural presences', ability: 'wis' },
  { key: 'weatherSense', label: 'Weather-Sense', sub: 'predicting mountain storms, blizzard timing, and seasonal shifts', ability: 'wis' },
  { key: 'scouting', label: 'Scouting', sub: 'stealthy reconnaissance and observing enemy camps from afar', ability: 'wis' },

  // --- CHARISMA SKILLS ---
  { key: 'charm', label: 'Charm', sub: 'persuading, flattering, and talking your way past guards', ability: 'cha' },
  { key: 'dread', label: 'Dread', sub: 'threats, intimidation, and asserting overwhelming presence', ability: 'cha' },
  { key: 'guile', label: 'Guile', sub: 'lying convincingly, misdirection, disguise, and false aliases', ability: 'cha' },
  { key: 'showcraft', label: 'Showcraft', sub: 'music, oratory, poetry, drama, and public spectacle', ability: 'cha' },
  { key: 'barter', label: 'Bartering', sub: 'haggling prices, negotiating trade deals, and land leases', ability: 'cha' },
  { key: 'leadership', label: 'Leadership', sub: 'inspiring allies, boosting squad morale, and rally speeches', ability: 'cha' },
  { key: 'diplomacy', label: 'Diplomacy', sub: 'brokering treaties, calming angry mobs, and noble etiquette', ability: 'cha' },
  { key: 'streetwise', label: 'Streetwise', sub: 'finding black market rumors, contacts, and urban safehouses', ability: 'cha' }
];

const ALL_CONDITIONS = ['Poisoned', 'Frightened', 'Stunned', 'Blinded', 'Deafened', 'Charmed', 'Paralyzed', 'Cursed', 'Exhausted', 'Burning', 'Frozen', 'Silenced'];

const DREAMS = [
  "You dream of flying alongside a dragon whose scale color you can't quite recall by morning.",
  "You dream of a city built entirely of sand, collapsing gently, grain by grain, the moment you try to touch it.",
  "You dream of standing in a field of green ash beneath a sky that has never burned.",
  "You dream of a conversation you can't remember having, with someone whose face you've never seen.",
  "You dream of counting coins that turn to teeth in your palm, and back to coins, and back again.",
  "You dream of a forest that watches you back, patiently, without malice.",
];

export const CharacterSheetModal: React.FC<CharacterSheetModalProps> = ({
  character,
  isOpen,
  onClose,
  onSave,
  onDelete,
  readOnly = false,
  isOwnedByCurrentUser = false,
  onClaimCharacter,
  onUnclaimCharacter,
}) => {
  const { campaign, saveCampaign, characters, saveCharacter, saveCharacters, spells, weapons, books, showToast, triggerBurst, itemImages, triggerUiFlash } = useCampaign();
  const [activeReadingBook, setActiveReadingBook] = useState<WorldBook | null>(null);
  const [previewGearItem, setPreviewGearItem] = useState<any | null>(null);
  const [eternalCallouts, setEternalCallouts] = useState<EternalMilestoneCallout[]>([]);

  const allMailLetters = cleanRealMailOnly(campaign.mailLetters);

  const createEmptyCharacter = (): Character => ({
    id: Math.random().toString(36).substring(2, 9),
    name: '',
    player: '',
    race: 'Highborn',
    className: 'Ironward',
    level: 1,
    xp: 0,
    xpLog: [],
    motto: '',
    backstory: '',
    personalityTraits: '',
    ideals: '',
    bonds: '',
    flaws: '',
    mannerisms: '',
    fears: '',
    cherishedTrinket: '',
    cherishedTrinketNotes: '',
    milestones: [],
    hp: 12,
    maxHp: 12,
    ac: 12,
    mana: 0,
    maxMana: 0,
    stats: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    skills: {},
    knownSpells: [],
    equippedWeapons: [],
    conditions: [],
    relationships: [],
    inventory: ['Basic Rations', 'Bedroll', '50ft Rope'],
    wallet: { goldGears: 10, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 },
    ledger: [],
    notes: '',
  });

  const [form, rawSetForm] = useState<Character>(createEmptyCharacter);
  const formRef = useRef<Character>(form);
  const hasUnsavedChangesRef = useRef<boolean>(false);
  const isNewCharacterRef = useRef<boolean>(false);
  const openCharIdRef = useRef<string | null>(null);
  const wasOpenRef = useRef<boolean>(false);
  const prevRemoteCharRef = useRef<Character | null>(null);
  const lastSavedJsonRef = useRef<string>('');

  const setForm: React.Dispatch<React.SetStateAction<Character>> = useCallback((action) => {
    if (readOnly) {
      showToast('View-only mode: Only the character owner can edit this sheet.');
      return;
    }
    const next = typeof action === 'function'
      ? (action as (p: Character) => Character)(formRef.current)
      : action;
    formRef.current = next;
    hasUnsavedChangesRef.current = true;
    rawSetForm(next);
  }, [readOnly, showToast]);

  const saveAndSetForm = useCallback((action: React.SetStateAction<Character>) => {
    if (readOnly) {
      showToast('View-only mode: Only the character owner can edit this sheet.');
      return;
    }
    const next = typeof action === 'function'
      ? (action as (p: Character) => Character)(formRef.current)
      : action;
    formRef.current = next;
    hasUnsavedChangesRef.current = false;
    lastSavedJsonRef.current = JSON.stringify(next);
    rawSetForm(next);
    Promise.resolve(onSave(next)).catch((err) => {
      console.warn('Immediate character save error:', err);
    });
  }, [onSave, readOnly, showToast]);

  const [showSpellPicker, setShowSpellPicker] = useState(false);
  const [showWeaponPicker, setShowWeaponPicker] = useState(false);
  const [showArmorPicker, setShowArmorPicker] = useState(false);
  const [showPotionPicker, setShowPotionPicker] = useState(false);
  const [showItemPicker, setShowItemPicker] = useState(false);
  const [showPortraitStudio, setShowPortraitStudio] = useState(false);
  const [showWorkshop, setShowWorkshop] = useState(false);
  const [showRestHub, setShowRestHub] = useState(false);

  const [spellSearchTerm, setSpellSearchTerm] = useState('');
  const [weaponSearchTerm, setWeaponSearchTerm] = useState('');
  const [armorSearchTerm, setArmorSearchTerm] = useState('');
  const [potionSearchTerm, setPotionSearchTerm] = useState('');
  const [itemSearchTerm, setItemSearchTerm] = useState('');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<'All' | 'Clothing' | 'Jewelry' | 'Container' | 'Tool' | 'Wondrous' | 'Other'>('All');
  const [skillSearchTerm, setSkillSearchTerm] = useState('');
  const [skillAbilityFilter, setSkillAbilityFilter] = useState<'all' | 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'>('all');

  const [dreamModalText, setDreamModalText] = useState<string | null>(null);
  const [quickDiceResult, setQuickDiceResult] = useState<string | null>(null);
  const [xpLogAmt, setXpLogAmt] = useState(50);
  const [xpLogNote, setXpLogNote] = useState('');

  // Interactive Spellbook & Concentration Tracker state
  const [activeConcentrationSpell, setActiveConcentrationSpell] = useState<string | null>(null);
  const [concentrationRounds, setConcentrationRounds] = useState<number>(3);
  const [lastSpellCastLog, setLastSpellCastLog] = useState<string | null>(null);

  // Direct Character Picture Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const handleDirectFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      showToast('⏳ Processing & optimizing portrait image...');
      const compressedDataUrl = await compressAndProcessImage(file, 512, 0.85);
      saveAndSetForm(prev => ({
        ...prev,
        portrait: compressedDataUrl,
      }));
      triggerBurst(window.innerWidth / 2, window.innerHeight / 3, { count: 18, colors: ['#ffd700', '#10b981', '#60a5fa'] });
      showToast('📸 Character picture uploaded successfully!');
    } catch (err: any) {
      showToast(`⚠️ ${err.message || 'Failed to upload image.'}`);
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Active section tracking for clean navigation
  const [activeSection, setActiveSection] = useState<'core' | 'combat' | 'mastery' | 'spells' | 'satchel' | 'home' | 'cooking' | 'estates' | 'mail' | 'bio'>('core');

  const scrollToSection = (secId: string, secKey: 'core' | 'combat' | 'mastery' | 'spells' | 'satchel' | 'home' | 'cooking' | 'estates' | 'mail' | 'bio') => {
    setActiveSection(secKey);
    const el = document.getElementById(secId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getAbilityMod = (score: number) => Math.floor((score - 10) / 2);

  const calculateArmorStats = (characterForm: Character) => {
    const stats = characterForm?.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    const dexMod = getAbilityMod(stats.dex || 10);
    const strScore = stats.str || 10;
    const equipped = characterForm?.equippedArmor || [];

    const wornArmor = equipped.find(a => a.armorType === 'Light' || a.armorType === 'Medium' || a.armorType === 'Heavy');
    const wornShield = equipped.find(a => a.armorType === 'Shield');

    let armorBaseAc = 10;
    let dexBonus = dexMod;
    let armorName = 'Unarmored';
    let armorTypeDisplay = 'Unarmored';

    if (wornArmor) {
      armorName = wornArmor.name;
      armorTypeDisplay = wornArmor.armorType;
      if (wornArmor.armorType === 'Light') {
        armorBaseAc = wornArmor.baseAc;
        dexBonus = dexMod;
      } else if (wornArmor.armorType === 'Medium') {
        armorBaseAc = wornArmor.baseAc;
        const cap = wornArmor.dexCap ?? 2;
        dexBonus = Math.min(dexMod, cap);
      } else if (wornArmor.armorType === 'Heavy') {
        armorBaseAc = wornArmor.baseAc;
        dexBonus = 0; // Flat AC, Dex bonus ignored
      }
    }

    const shieldBonus = wornShield ? wornShield.baseAc : 0;
    const totalCalculatedAc = armorBaseAc + dexBonus + shieldBonus;

    // Speed & Penalties
    let baseSpeed = 30;
    let totalSpeedPenalty = 0;

    equipped.forEach(a => {
      if (a.speedPenalty) totalSpeedPenalty += a.speedPenalty;
    });

    let strRequirementMet = true;
    if (wornArmor && wornArmor.minStr && strScore < wornArmor.minStr) {
      strRequirementMet = false;
      totalSpeedPenalty += 5;
    }

    const effectiveSpeed = Math.max(10, baseSpeed - totalSpeedPenalty);
    const hasStealthDisadvantage = equipped.some(a => a.stealthDisadvantage);

    return {
      totalCalculatedAc,
      armorBaseAc,
      dexBonus,
      shieldBonus,
      armorName,
      armorTypeDisplay,
      shieldName: wornShield?.name || null,
      effectiveSpeed,
      totalSpeedPenalty,
      hasStealthDisadvantage,
      strRequirementMet,
      minStrNeeded: wornArmor?.minStr || 0,
      wornArmor,
      wornShield,
    };
  };

  const armorCalc = calculateArmorStats(form);
  const gearStats = computeCharacterGearStats(form);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      openCharIdRef.current = null;
      hasUnsavedChangesRef.current = false;
      return;
    }

    if (!character) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        openCharIdRef.current = null;
        isNewCharacterRef.current = true;
        hasUnsavedChangesRef.current = true;
        prevRemoteCharRef.current = null;
        const fresh = createEmptyCharacter();
        formRef.current = fresh;
        lastSavedJsonRef.current = '';
        rawSetForm(fresh);
      }
      return;
    }

    const isOpeningFresh = !wasOpenRef.current || openCharIdRef.current !== character.id;
    if (isOpeningFresh) {
      wasOpenRef.current = true;
      openCharIdRef.current = character.id;
      isNewCharacterRef.current = false;
      hasUnsavedChangesRef.current = false;
      const clone = { ...character };
      formRef.current = clone;
      prevRemoteCharRef.current = clone;
      lastSavedJsonRef.current = JSON.stringify(clone);
      rawSetForm(clone);
      return;
    }

    // Modal is already open on the SAME character and Firestore delivered an update
    const incomingJson = JSON.stringify(character);
    if (incomingJson === lastSavedJsonRef.current) {
      prevRemoteCharRef.current = character;
      return;
    }

    if (!hasUnsavedChangesRef.current) {
      const clone = { ...character };
      formRef.current = clone;
      prevRemoteCharRef.current = clone;
      lastSavedJsonRef.current = incomingJson;
      rawSetForm(clone);
    } else {
      // 3-way merge of remotely modified fields so incoming Admin grants aren't dropped while typing
      const prevRemote = prevRemoteCharRef.current;
      const merged: Record<string, any> = { ...formRef.current };
      let changedAny = false;
      const incomingRecord = character as Record<string, any>;
      const prevRecord = (prevRemote || {}) as Record<string, any>;
      for (const key of Object.keys(incomingRecord)) {
        if (JSON.stringify(incomingRecord[key]) !== JSON.stringify(prevRecord[key])) {
          merged[key] = incomingRecord[key];
          changedAny = true;
        }
      }
      prevRemoteCharRef.current = character;
      lastSavedJsonRef.current = incomingJson;
      if (changedAny) {
        const nextChar = merged as Character;
        formRef.current = nextChar;
        rawSetForm(nextChar);
      }
    }
  }, [character, isOpen]);

  useEffect(() => {
    if (form.ac !== gearStats.effectiveAc) {
      const next = { ...formRef.current, ac: gearStats.effectiveAc };
      formRef.current = next;
      rawSetForm(next);
    }
  }, [form.equippedArmor, form.equippedWeapons, form.paperDollSlots, form.townPaperDollSlots, form.activeLoadoutSet, form.stats.dex, form.stats.str, gearStats.effectiveAc]);

  const handleAutoSave = useCallback((updatedForm?: Character) => {
    if (readOnly) return;
    const toSave = updatedForm || formRef.current;
    if (toSave) {
      formRef.current = toSave;
      hasUnsavedChangesRef.current = false;
      lastSavedJsonRef.current = JSON.stringify(toSave);
      Promise.resolve(onSave(toSave)).catch((err) => {
        console.warn('Auto-save character error:', err);
      });
    }
  }, [onSave, readOnly]);

  const handleCloseWithAutoSave = async () => {
    if (!readOnly && (hasUnsavedChangesRef.current || isNewCharacterRef.current)) {
      try {
        hasUnsavedChangesRef.current = false;
        lastSavedJsonRef.current = JSON.stringify(formRef.current);
        await onSave(formRef.current);
      } catch (err) {
        console.warn('Auto-save on sheet exit warning:', err);
      }
    }
    onClose();
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (readOnly) {
      onClose();
      return;
    }
    hasUnsavedChangesRef.current = false;
    lastSavedJsonRef.current = JSON.stringify(formRef.current);
    await onSave(formRef.current);
    onClose();
  };

  if (!isOpen) return null;

  const proficiencyBonus = 2 + Math.floor((Math.max(1, form.level) - 1) / 4);

  const roll4d6DropLowest = () => {
    const rolls = Array.from({ length: 4 }).map(() => 1 + Math.floor(Math.random() * 6)).sort((a, b) => a - b);
    rolls.shift();
    return rolls.reduce((a, b) => a + b, 0);
  };

  const handleRollAllStats = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 18, spread: 60 });
    const newStats: StatScores = {
      str: roll4d6DropLowest(),
      dex: roll4d6DropLowest(),
      con: roll4d6DropLowest(),
      int: roll4d6DropLowest(),
      wis: roll4d6DropLowest(),
      cha: roll4d6DropLowest(),
    };
    saveAndSetForm(p => ({ ...p, stats: newStats }));
    showToast('Rolled fresh 4d6 (drop lowest) for all stats!');
  };

  const handleLongRest = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 25, spread: 80, colors: ['#ffd700', '#9333ea', '#3b82f6'] });
    saveAndSetForm(p => ({ ...p, hp: p.maxHp, mana: p.maxMana, conditions: [] }));
    const randomDream = DREAMS[Math.floor(Math.random() * DREAMS.length)];
    setDreamModalText(randomDream);
    showToast('Long Rest Completed: Restored full HP & Mana!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto p-2 sm:p-4 md:p-6 flex justify-center items-start min-h-screen" role="dialog" aria-modal="true" aria-labelledby="char-sheet-modal-title">
      <div className="bg-[#18181b] border border-[#27272a] text-zinc-100 rounded-lg max-w-4xl w-full p-4 sm:p-5 shadow-2xl relative my-2 sm:my-4 max-h-[calc(100vh-2rem)] flex flex-col justify-between overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex justify-between items-start gap-3 border-b border-[#27272a] pb-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="char-sheet-modal-title" className="font-semibold text-lg sm:text-xl text-zinc-100">
                {character ? 'Adventurer Character Sheet' : 'Create New Hero'}
              </h2>
              {character && isCharacterUnclaimed(character) && (
                <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/60 text-[10px] font-mono font-bold text-amber-200 uppercase">
                  Unclaimed · View Only
                </span>
              )}
              {character && !isCharacterUnclaimed(character) && isOwnedByCurrentUser && (
                <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/60 text-[10px] font-mono font-bold text-emerald-200 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> Owned by You
                </span>
              )}
              {character && !isCharacterUnclaimed(character) && !isOwnedByCurrentUser && (
                <span className="px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/60 text-[10px] font-mono font-bold text-rose-200 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Owned by {getCharacterOwnerLabel(character)} {readOnly ? '(View Only)' : '(Admin)'}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {readOnly
                ? 'Inspecting stats, inventory, and lore in read-only mode.'
                : 'Manage stats, inventory, equipment, spellbook, and campaign progression'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {character && isCharacterUnclaimed(character) && onClaimCharacter && (
              <button
                type="button"
                onClick={() => onClaimCharacter(character)}
                className="px-3 py-1.5 rounded bg-emerald-900/90 hover:bg-emerald-800 border border-emerald-400 text-xs font-bold text-emerald-100 flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Claim Character</span>
              </button>
            )}
            {character && !isCharacterUnclaimed(character) && (isOwnedByCurrentUser || !readOnly) && onUnclaimCharacter && (
              <button
                type="button"
                onClick={() => onUnclaimCharacter(character)}
                className="px-3 py-1.5 rounded bg-amber-950/80 hover:bg-amber-900/80 border border-amber-500/70 text-xs font-semibold text-amber-200 flex items-center gap-1.5 cursor-pointer"
                title="Release ownership so another player can claim or trade for this character"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Unclaim / Trade</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCloseWithAutoSave}
              className="text-zinc-400 hover:text-white bg-[#09090b] border border-[#27272a] rounded p-1.5 transition-colors shrink-0 cursor-pointer"
              aria-label="Close Character Sheet"
              title={readOnly ? 'Close character sheet' : 'Close and save character sheet'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 space-y-5 mt-3">
          {/* Hero Profile & AI Portrait Banner */}
          <div className="bg-[#18181b] border border-[#27272a] p-3.5 sm:p-4 rounded-lg flex flex-col sm:flex-row items-center gap-4">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="relative group">
                <div
                  onClick={() => setShowPortraitStudio(true)}
                  className={`w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-[#09090b] border border-[#27272a] overflow-hidden flex items-center justify-center text-zinc-200 font-semibold text-xl cursor-pointer hover:border-zinc-500 transition-colors ${
                    form.elementalAura ? `aura-${form.elementalAura}` : ''
                  }`}
                  title="Click to customize title, portrait, aura, and spell VFX"
                >
                  {form.portrait ? (
                    <img
                      src={form.portrait}
                      alt={form.name || 'Hero'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-opacity group-hover:opacity-90"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1 text-zinc-400">
                      <Sparkles className="w-5 h-5" />
                      <span className="text-[10px] font-mono uppercase font-semibold text-zinc-500">Add Art</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowPortraitStudio(true)}
                  className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex flex-col items-center justify-center text-zinc-200 text-[10px] font-mono font-medium gap-1 p-1 text-center"
                >
                  <Sparkles className="w-4 h-4 text-zinc-400" />
                  <span>Custom Art & Aura</span>
                </button>
              </div>

              {/* Direct Image Upload Actions */}
              <div className="flex items-center gap-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={handleDirectFileUpload}
                />
                <button
                  type="button"
                  disabled={isUploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-950/70 hover:bg-amber-900 border border-amber-600/70 text-amber-200 hover:text-white flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                  title="Upload picture from your device"
                >
                  <Upload className="w-3 h-3 text-amber-400" />
                  <span>{isUploadingPhoto ? 'Uploading...' : 'Upload Picture'}</span>
                </button>

                {form.portrait && (
                  <button
                    type="button"
                    onClick={() => {
                      saveAndSetForm(prev => {
                        const next = { ...prev };
                        delete next.portrait;
                        return next;
                      });
                      showToast('Cleared character portrait.');
                    }}
                    className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                    title="Remove picture"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 w-full space-y-1.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 justify-center sm:justify-start">
                  {(() => {
                    const { mastery } = evaluateUnlockedTitles(form, campaign);
                    return (
                      <button
                        type="button"
                        onClick={() => scrollToSection('sec-mastery', 'mastery')}
                        title={`Champion Mastery Level ${mastery.level} (${mastery.rankName}) — Click to view Mastery & 100 Titles`}
                        className="shrink-0 hover:scale-105 transition-transform cursor-pointer"
                      >
                        <MasteryCrestBadge level={mastery.level} size="sm" />
                      </button>
                    );
                  })()}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                      <h3 className="font-semibold text-base sm:text-lg text-zinc-100">
                        {form.name || 'Unnamed Adventurer'}
                      </h3>
                      {(form.equippedTitle || form.title) && (
                        <span className="text-[11px] font-mono text-[#0ac8b9] font-semibold">
                          · {form.equippedTitle || form.title}
                        </span>
                      )}
                      {form.profession && (
                        <span className="text-[10px] font-mono text-emerald-400 font-medium">
                          · Rank {form.profession.rank} {form.profession.type}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 font-mono">
                      Level {form.level} {form.race} {form.className} &bull; Player: {form.player || 'Unassigned'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap mx-auto sm:mx-0">
                  <button
                    type="button"
                    onClick={() => setShowRestHub(true)}
                    className="px-3 py-1.5 bg-amber-950/70 hover:bg-amber-900/80 text-amber-200 border border-[#c89b3c]/75 font-medium text-xs rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Tent className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Camp &amp; Rest</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPortraitStudio(true)}
                    className="px-3 py-1.5 bg-[#27272a] hover:bg-[#3f3f46] text-zinc-100 border border-[#3f3f46] font-medium text-xs rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>Portrait &amp; Auras</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowWorkshop(true)}
                    className="px-3 py-1.5 bg-[#18181b] border border-[#27272a] hover:bg-[#27272a] text-zinc-200 font-medium text-xs rounded-md flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Workshop</span>
                  </button>
                </div>
              </div>

              {form.activeRestBuff && (
                <div className="text-[11px] font-mono text-amber-200 bg-amber-950/35 border border-amber-500/40 rounded px-2.5 py-1 inline-flex items-center gap-1.5">
                  <Tent className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    Active Camp Buff — <strong>{form.activeRestBuff.name}:</strong> {form.activeRestBuff.summary}
                  </span>
                </div>
              )}

              {form.motto && (
                <p className="text-xs italic text-zinc-400 border-t border-[#27272a] pt-1">
                  &ldquo;{form.motto}&rdquo;
                </p>
              )}

              {/* Active Wanted Bounty & Claimed Boss Trophy Showcase */}
              {(() => {
                const activePoster = (campaign.wantedPosters || []).find(
                  (p) => p.characterId === form.id && p.status === 'active' && p.bountyGold > 0
                );
                const ownedTrophies = (campaign.partyTrophies || []).filter(
                  (t) => t.status === 'claimed' && t.ownerCharacterId === form.id && t.displayedOnSheet
                );
                const allOwnedTrophies = (campaign.partyTrophies || []).filter(
                  (t) => t.status === 'claimed' && t.ownerCharacterId === form.id
                );

                const handleMarkFallen = async () => {
                  const res = transferCharacterTrophiesToShop(campaign.partyTrophies || [], form);
                  const nextChar: Character = { ...form, hp: 0, isFallen: true };
                  saveAndSetForm(nextChar);
                  if (res.movedCount > 0) {
                    await saveCampaign({ ...campaign, partyTrophies: res.nextTrophies });
                    showToast(
                      `${form.name} has fallen. ${res.movedCount} boss ${res.movedCount === 1 ? 'trophy was' : 'trophies were'} sent to the Fallen Relics Shop — permanently engraved with who slayed the beast.`
                    );
                  } else {
                    showToast(`${form.name} marked as Fallen.`);
                  }
                };

                if (!activePoster && ownedTrophies.length === 0 && !form.isFallen && allOwnedTrophies.length === 0) {
                  return null;
                }

                return (
                  <div className="pt-2 border-t border-[#27272a] space-y-2 text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {activePoster && (
                          <div className="px-2.5 py-1 rounded bg-rose-950/60 border border-rose-500/60 text-xs font-mono text-rose-200 flex items-center gap-1.5 tabular-nums">
                            <span>☠️ WANTED ({activePoster.region}):</span>
                            <strong className="text-rose-100">{activePoster.bountyGold.toLocaleString()} GG</strong>
                            <span className="text-amber-300">{'★'.repeat(activePoster.wantedStars)}</span>
                          </div>
                        )}
                        {form.isFallen && (
                          <div className="px-2.5 py-1 rounded bg-stone-900 border border-stone-600 text-xs font-mono text-stone-300 flex items-center gap-1.5">
                            <Skull className="w-3.5 h-3.5 text-rose-400" />
                            <span>Fallen Champion</span>
                            <button
                              type="button"
                              onClick={() => saveAndSetForm({ ...form, isFallen: false })}
                              className="ml-1 text-[10px] underline text-[#0ac8b9] hover:text-white cursor-pointer"
                            >
                              Revive
                            </button>
                          </div>
                        )}
                      </div>

                      {!form.isFallen && allOwnedTrophies.length > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkFallen}
                          className="px-2.5 py-1 rounded bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/40 text-[11px] font-mono text-rose-200 flex items-center gap-1.5 cursor-pointer"
                          title="If this character dies, send their trophies to the Fallen Relics shop with their slayer engraving intact"
                        >
                          <Skull className="w-3 h-3" />
                          <span>Declare Fallen (Send {allOwnedTrophies.length} {allOwnedTrophies.length === 1 ? 'Trophy' : 'Trophies'} to Shop)</span>
                        </button>
                      )}
                    </div>

                    {ownedTrophies.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                          <Trophy className="w-3 h-3" />
                          <span>Displayed Boss Trophies ({ownedTrophies.length})</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {ownedTrophies.map((t) => (
                            <div
                              key={t.id}
                              className="px-2.5 py-1.5 rounded bg-[#091428] border border-[#c89b3c]/55 flex items-center gap-2 text-xs"
                              title={`${t.buffDescription} · Buff: ${t.buffName} (${t.buffStatSummary})`}
                            >
                              <span className="text-base">{t.icon}</span>
                              <div className="leading-tight">
                                <div className="font-semibold text-[#f0e6d2]">{t.name}</div>
                                <div className="text-[10px] font-mono text-amber-300/90">
                                  Slain by {t.slainByCharacterName} · {t.dateDefeated}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Fast Section Navigation */}
          <div className="flex items-center gap-1 border-b border-[#27272a] pb-2 pt-1 overflow-x-auto no-scrollbar shrink-0 sticky top-0 bg-[#18181b] z-10">
            <button
              type="button"
              onClick={() => scrollToSection('sec-core', 'core')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'core'
                  ? 'bg-[#27272a] text-zinc-100 border-[#3f3f46] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-white hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <User className="w-3.5 h-3.5 text-zinc-400" />
              <span>Attributes & Skills</span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-combat', 'combat')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'combat'
                  ? 'bg-[#27272a] text-zinc-100 border-[#3f3f46] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-white hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Swords className="w-3.5 h-3.5 text-zinc-400" />
              <span>Combat &amp; Ornn Forge</span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-mastery', 'mastery')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'mastery'
                  ? 'bg-[#0f223d] text-[#0ac8b9] border-[#0ac8b9] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-[#0ac8b9] hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-[#c89b3c]" />
              <span>Mastery, Titles &amp; Eternals</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#010a13] border border-[#c89b3c]/70 text-[#facc15] font-mono font-bold">
                M{evaluateUnlockedTitles(form, campaign).mastery.level}
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-spells', 'spells')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'spells'
                  ? 'bg-[#27272a] text-zinc-100 border-[#3f3f46] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-white hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
              <span>Grimoire & Spells</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#18181b] border border-[#27272a] text-zinc-300 font-mono">
                {form.knownSpells?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-satchel', 'satchel')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'satchel'
                  ? 'bg-[#27272a] text-zinc-100 border-[#3f3f46] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-white hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-zinc-400" />
              <span>Satchel & Gear</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#18181b] border border-[#27272a] text-zinc-300 font-mono">
                {form.inventory?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-home', 'home')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'home'
                  ? 'bg-amber-950/70 text-amber-200 border-amber-500 font-semibold shadow'
                  : 'bg-[#09090b] text-zinc-400 hover:text-amber-200 hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span>Home & Vault</span>
              {(() => {
                const hasHome = !!form.home;
                const count = hasHome 
                  ? (form.home?.vaultItems?.length || 0) + (form.home?.storedAnimals?.length || 0) + (form.home?.storedVehicles?.length || 0)
                  : ((form.storedAnimals?.length || 0) + (form.storedVehicles?.length || 0));
                return (
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold border ${
                    hasHome ? 'bg-amber-950/80 border-amber-600/60 text-amber-300' : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}>
                    {hasHome ? count : (count > 0 ? `${count} Travel` : 'Unowned')}
                  </span>
                );
              })()}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-cooking', 'cooking')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'cooking'
                  ? 'bg-amber-950/60 text-amber-200 border-amber-500 font-semibold shadow'
                  : 'bg-[#09090b] text-zinc-400 hover:text-amber-200 hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>Hearth & Cooking</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#18181b] border border-[#27272a] text-amber-300 font-mono font-bold">
                {form.preparedMeals?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-estates', 'estates')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'estates'
                  ? 'bg-[#27272a] text-zinc-100 border-[#3f3f46] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-white hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 text-zinc-400" />
              <span>Estates & Deeds</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#18181b] border border-[#27272a] text-zinc-300 font-mono font-medium">
                {form.estates?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-mail', 'mail')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'mail'
                  ? 'bg-[#27272a] text-emerald-300 border-emerald-700/60 font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-emerald-300 hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span>Courier & Mailbox</span>
              {(() => {
                const myLetters = allMailLetters.filter(m => isLetterForCharacter(m, form));
                const inTransit = myLetters.filter(m => m.status === 'in_transit' || m.status.startsWith('delayed')).length;
                const unread = myLetters.filter(m => m.status === 'delivered').length;
                if (inTransit > 0) {
                  return (
                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-950/60 text-amber-300 border border-amber-700/60 font-mono font-bold leading-none">
                      {inTransit} 🐎
                    </span>
                  );
                }
                if (unread > 0) {
                  return (
                    <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-950/60 text-emerald-300 border border-emerald-700/60 font-mono font-bold leading-none">
                      {unread} 📬
                    </span>
                  );
                }
                return null;
              })()}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('sec-bio', 'bio')}
              className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                activeSection === 'bio'
                  ? 'bg-[#27272a] text-zinc-100 border-[#3f3f46] font-semibold'
                  : 'bg-[#09090b] text-zinc-400 hover:text-zinc-200 hover:bg-[#27272a] border-[#27272a] font-medium'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
              <span>Bio, Lore & Memories</span>
              {(form.milestones?.length || 0) > 0 && (
                <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#18181b] border border-[#27272a] text-zinc-300 font-mono font-medium">
                  {form.milestones?.length}
                </span>
              )}
            </button>
          </div>

          {/* SECTION 1: CORE ATTRIBUTES & SKILLS */}
          <div id="sec-core" className="space-y-4 scroll-mt-16">
              {/* Main Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="char-name-input" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Hero Name
                  </label>
                  <input
                    id="char-name-input"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Maren Cinderhand"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="char-player-input" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Player Name
                  </label>
                  <input
                    id="char-player-input"
                    type="text"
                    value={form.player || ''}
                    onChange={(e) => setForm({ ...form, player: e.target.value })}
                    placeholder="e.g. Alex"
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="char-race-select" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Ancestry / Race
                  </label>
                  <input
                    id="char-race-select"
                    type="text"
                    value={form.race}
                    onChange={(e) => setForm({ ...form, race: e.target.value })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="char-class-select" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Class / Vocation
                  </label>
                  <input
                    id="char-class-select"
                    type="text"
                    value={form.className}
                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="char-level-input" className="block text-xs font-mono uppercase text-[var(--parchment-dim)] mb-1">
                    Level ({form.level}) &middot; Prof. (+{proficiencyBonus})
                  </label>
                  <input
                    id="char-level-input"
                    type="number"
                    min={1}
                    max={20}
                    value={form.level}
                    onChange={(e) => {
                      const nextLvl = Number(e.target.value) || 1;
                      if (nextLvl > form.level) {
                        triggerUiFlash('levelup', `LEVEL ${nextLvl}!`);
                        triggerBurst(window.innerWidth / 2, window.innerHeight / 3, { count: 24, colors: ['#c89b3c', '#0ac8b9', '#f0e6d2'] });
                      }
                      setForm({ ...form, level: nextLvl });
                    }}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2 rounded text-sm focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>
              </div>

          {/* HP and Mana Bars & Long Rest */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              {/* HP Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                <Heart className="w-5 h-5 text-[var(--ember-bright)] shrink-0" />
                <span className="font-mono text-xs uppercase text-[var(--parchment-dim)]">HP</span>
                <button
                  type="button"
                  onClick={() => saveAndSetForm(p => ({ ...p, hp: Math.max(0, p.hp - 1) }))}
                  className="w-7 h-7 rounded-full border border-[var(--gold)] flex items-center justify-center text-sm font-bold hover:bg-[var(--gold)] hover:text-black"
                >
                  −
                </button>
                <span className="font-mono text-sm font-bold min-w-[60px] text-center">
                  {form.hp} / {gearStats.effectiveMaxHp}
                </span>
                <button
                  type="button"
                  onClick={() => saveAndSetForm(p => ({ ...p, hp: Math.min(gearStats.effectiveMaxHp, p.hp + 1) }))}
                  className="w-7 h-7 rounded-full border border-[var(--gold)] flex items-center justify-center text-sm font-bold hover:bg-[var(--gold)] hover:text-black"
                >
                  +
                </button>
                <input
                  type="number"
                  aria-label="Base Max Hit Points"
                  value={form.maxHp}
                  onChange={(e) => setForm({ ...form, maxHp: Number(e.target.value) || 1 })}
                  className="w-14 bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-1 text-center rounded text-[var(--parchment)]"
                  title="Base Max HP (before gear bonuses)"
                />
                {gearStats.bonusHp > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 font-bold">
                    +{gearStats.bonusHp} Gear HP
                  </span>
                )}
              </div>

              {/* Mana Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                <Zap className="w-5 h-5 text-[var(--gold-bright)] shrink-0" />
                <span className="font-mono text-xs uppercase text-[var(--parchment-dim)]">Mana</span>
                <button
                  type="button"
                  onClick={() => saveAndSetForm(p => ({ ...p, mana: Math.max(0, p.mana - 1) }))}
                  className="w-7 h-7 rounded-full border border-[var(--gold)] flex items-center justify-center text-sm font-bold hover:bg-[var(--gold)] hover:text-black"
                >
                  −
                </button>
                <span className="font-mono text-sm font-bold min-w-[60px] text-center">
                  {form.mana} / {gearStats.effectiveMaxMana}
                </span>
                <button
                  type="button"
                  onClick={() => saveAndSetForm(p => ({ ...p, mana: Math.min(gearStats.effectiveMaxMana, p.mana + 1) }))}
                  className="w-7 h-7 rounded-full border border-[var(--gold)] flex items-center justify-center text-sm font-bold hover:bg-[var(--gold)] hover:text-black"
                >
                  +
                </button>
                <input
                  type="number"
                  aria-label="Base Max Mana Pool"
                  value={form.maxMana}
                  onChange={(e) => setForm({ ...form, maxMana: Number(e.target.value) || 0 })}
                  className="w-14 bg-[var(--bg-elev)] border border-[var(--line)] text-xs p-1 text-center rounded text-[var(--parchment)]"
                  title="Base Max Mana (before gear bonuses)"
                />
                {gearStats.bonusMana > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/50 text-cyan-300 font-bold">
                    +{gearStats.bonusMana} Gear MP
                  </span>
                )}
              </div>

              {/* Rest & Downtime Hub + Quick Long Rest */}
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowRestHub(true)}
                  className="btn small flex items-center gap-1.5 border-[#c89b3c]/80 text-amber-200 bg-amber-950/50 hover:bg-amber-900/60"
                  title="Open Short & Long Rest Camp Action Hub"
                >
                  <Tent className="w-3.5 h-3.5 text-amber-300" />
                  <span>Rest Hub</span>
                </button>
                <button
                  type="button"
                  onClick={handleLongRest}
                  className="btn small flex items-center gap-1.5"
                  title="Quick full HP and Mana restore with night dream ritual"
                >
                  <Moon className="w-3.5 h-3.5 text-[var(--gold-bright)]" />
                  <span>Quick Rest</span>
                </button>
              </div>
            </div>
          </div>

          {/* Ability Scores */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-mono uppercase text-[var(--parchment-dim)]">
                Ability Scores
              </label>
              <button
                type="button"
                onClick={handleRollAllStats}
                className="btn small text-[10px] py-1 flex items-center gap-1"
              >
                <Dices className="w-3 h-3 text-[var(--gold)]" />
                <span>Roll All (4d6 drop lowest)</span>
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as Array<keyof StatScores>).map((st) => {
                const score = form.stats[st] || 10;
                const mod = getAbilityMod(score);
                return (
                  <div key={st} className="bg-[var(--bg)] border border-[var(--line)] p-2 rounded text-center">
                    <div className="font-mono text-[10px] text-[var(--parchment-dim)] uppercase">{st}</div>
                    <input
                      type="number"
                      value={score}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 10;
                        setForm({ ...form, stats: { ...form.stats, [st]: val } });
                      }}
                      className="w-full bg-transparent font-mono text-center font-bold text-lg text-[var(--gold-bright)] border-none focus:outline-none"
                    />
                    <div className="font-mono text-xs text-[var(--parchment-dim)]">
                      {mod >= 0 ? `+${mod}` : mod}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Skills Grid */}
          <div className="space-y-2">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <label className="text-xs font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--gold)]" />
                Character Skills ({SKILLS_LIST.length} Total Trained/Proficient Checks)
              </label>

              {/* Skill Search Input */}
              <div className="relative flex-1 min-w-[140px] max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--parchment-dim)]" />
                <input
                  type="text"
                  placeholder="Filter skills..."
                  value={skillSearchTerm}
                  onChange={(e) => setSkillSearchTerm(e.target.value)}
                  className="w-full pl-7 pr-2 py-1 text-xs bg-[var(--bg)] border border-[var(--line)] rounded text-[var(--parchment)] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
            </div>

            {/* Ability Filter Chips */}
            <div className="flex flex-wrap gap-1 text-[10px]">
              {(['all', 'str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((ab) => (
                <button
                  key={ab}
                  type="button"
                  onClick={() => setSkillAbilityFilter(ab)}
                  className={`px-2 py-0.5 rounded border font-mono uppercase transition-colors ${
                    skillAbilityFilter === ab
                      ? 'bg-[var(--gold)] text-black font-bold border-[var(--gold-bright)]'
                      : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)] hover:text-white'
                  }`}
                >
                  {ab === 'all' ? 'All Skills' : ab}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1 border border-[var(--line)]/50 p-2 rounded bg-[var(--bg)]/30">
              {SKILLS_LIST.filter((sk) => {
                const matchesSearch =
                  !skillSearchTerm ||
                  sk.label.toLowerCase().includes(skillSearchTerm.toLowerCase()) ||
                  sk.sub.toLowerCase().includes(skillSearchTerm.toLowerCase());
                const matchesAbility = skillAbilityFilter === 'all' || sk.ability === skillAbilityFilter;
                return matchesSearch && matchesAbility;
              }).map((sk) => {
                const currentSkills = form?.skills || {};
                const currentStats = form?.stats || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
                const isProf = !!currentSkills[sk.key];
                const abMod = getAbilityMod(currentStats[sk.ability] || 10);
                const total = abMod + (isProf ? proficiencyBonus : 0);
                return (
                  <label
                    key={sk.key}
                    className={`flex items-start gap-2 p-2 rounded border text-xs cursor-pointer transition-colors ${
                      isProf ? 'bg-[var(--bg)] border-[var(--gold)] shadow-sm' : 'bg-[var(--bg)]/50 border-[var(--line)] hover:border-[var(--gold)]/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isProf}
                      onChange={(e) => {
                        saveAndSetForm(p => ({
                          ...p,
                          skills: { ...(p.skills || {}), [sk.key]: e.target.checked },
                        }));
                      }}
                      className="accent-[var(--gold)] mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-[var(--parchment)] flex items-center justify-between gap-1">
                        <span className="truncate">{sk.label}</span>
                        <span className="text-[9px] font-mono uppercase px-1 rounded bg-[var(--gold)]/10 text-[var(--gold)] shrink-0">
                          {sk.ability}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--parchment-dim)] leading-tight mt-0.5">{sk.sub}</div>
                    </div>
                    <span className="font-mono text-xs text-[var(--gold-bright)] font-bold shrink-0 ml-1">
                      {total >= 0 ? `+${total}` : total}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* SECTION 2: COMBAT & DEFENSE */}
        <div id="sec-combat" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          {/* Interactive Visual Paper Doll & Encumbrance Loadout */}
          <EquipmentPaperDollView
            character={form}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            triggerBurst={triggerBurst}
            showToast={showToast}
            onOpenWorkshop={() => setShowWorkshop(true)}
          />

          {/* Shimmer & Void Corruption Temptation Meter */}
          <ShimmerVoidCorruptionPanel
            character={form}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            onNotify={showToast}
          />

          {/* Armor & Defense Mechanics Card */}
          <div className="bg-[var(--bg)] border-2 border-[var(--gold)]/70 p-4 rounded-lg space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[var(--line)] pb-2">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[var(--gold-bright)]" />
                <span className="font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                  Equipped Armor & Tactical Defense
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setArmorSearchTerm('');
                  setShowArmorPicker(true);
                }}
                className="btn small text-[10px] py-1 flex items-center gap-1"
              >
                <Plus className="w-3 h-3 text-[var(--gold)]" />
                <span>Equip Armor / Shield</span>
              </button>
            </div>

            {/* Live League + D&D Derived Combat Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2.5 rounded flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Armor / AC</div>
                  <div className="font-display font-bold text-xl text-[var(--gold-bright)]">
                    {gearStats.effectiveAc} AC
                  </div>
                  <div className="text-[10px] text-[var(--parchment-dim)] truncate">
                    Base {armorCalc.armorBaseAc} + Dex {armorCalc.dexBonus >= 0 ? `+${armorCalc.dexBonus}` : armorCalc.dexBonus}{gearStats.bonusAcFromItems > 0 ? ` + Gear +${gearStats.bonusAcFromItems}` : ''}
                  </div>
                </div>
                <Shield className="w-6 h-6 text-[#c89b3c]/60 shrink-0" />
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2.5 rounded flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Magic Resist</div>
                  <div className="font-display font-bold text-xl text-cyan-300">
                    {gearStats.magicResist} MR
                  </div>
                  <div className="text-[10px] text-[var(--parchment-dim)] truncate">
                    Base + WIS/Petricite wards
                  </div>
                </div>
                <Sparkles className="w-6 h-6 text-cyan-400/60 shrink-0" />
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2.5 rounded flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Effective HP</div>
                  <div className="font-display font-bold text-xl text-emerald-300">
                    {gearStats.effectiveMaxHp} HP
                  </div>
                  <div className="text-[10px] text-[var(--parchment-dim)] truncate">
                    Base {form.maxHp}{gearStats.bonusHp > 0 ? ` + Gear +${gearStats.bonusHp}` : ''}
                  </div>
                </div>
                <Heart className="w-6 h-6 text-emerald-400/60 shrink-0" />
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2.5 rounded flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Attack Bonus</div>
                  <div className="font-display font-bold text-xl text-orange-300">
                    {gearStats.attackBonus >= 0 ? `+${gearStats.attackBonus}` : gearStats.attackBonus}
                  </div>
                  <div className="text-[10px] text-[var(--parchment-dim)] truncate">
                    {gearStats.gearAttackBonus > 0 ? `+${gearStats.gearAttackBonus} Gear · ` : ''}Crit {gearStats.critRange < 20 ? `${gearStats.critRange}–20` : '20'}
                  </div>
                </div>
                <Swords className="w-6 h-6 text-orange-400/60 shrink-0" />
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2.5 rounded flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Ability Power</div>
                  <div className="font-display font-bold text-xl text-purple-300">
                    {gearStats.abilityPower} AP
                  </div>
                  <div className="text-[10px] text-[var(--parchment-dim)] truncate">
                    Scales Spells &amp; Q/W/E/R
                  </div>
                </div>
                <Zap className="w-6 h-6 text-purple-400/60 shrink-0" />
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2.5 rounded flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase">Move Speed</div>
                  <div className="font-display font-bold text-xl text-[var(--gold-bright)] flex items-center gap-1">
                    <span>{gearStats.effectiveSpeed} ft</span>
                    {gearStats.speedBonus > 0 && (
                      <span className="text-[11px] text-emerald-400 font-mono">+{gearStats.speedBonus}</span>
                    )}
                    {gearStats.totalSpeedPenalty > 0 && (
                      <span className="text-[11px] text-[var(--ember-bright)] font-mono">-{gearStats.totalSpeedPenalty}</span>
                    )}
                  </div>
                  <div className="text-[10px] text-[var(--parchment-dim)] truncate">
                    {gearStats.totalSpeedPenalty === 0 ? 'Unencumbered mobility' : 'Heavy gear penalty'}
                  </div>
                </div>
                <Footprints className="w-6 h-6 text-[var(--gold)]/60 shrink-0" />
              </div>
            </div>

            {/* Active & Passive Equipped Gear Effects */}
            {gearStats.itemEffects.length > 0 && (
              <div className="bg-[#010a13]/90 border border-[#0ac8b9]/40 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9] font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Active &amp; Passive Equipped Gear Effects ({gearStats.itemEffects.length})</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#7a8ca8]">Auto-synced to Battle Arena</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {gearStats.itemEffects.map((eff, i) => {
                    const thumb = itemImages[normalizeItemImageKey(eff.itemName)];
                    return (
                      <div
                        key={`${eff.itemName}-${i}`}
                        className="flex items-start gap-2.5 p-2 rounded bg-[#091428] border border-[#1e3550]"
                      >
                        <div className="w-8 h-8 rounded bg-[#010a13] border border-[#c89b3c]/50 flex items-center justify-center shrink-0 overflow-hidden text-sm">
                          {thumb ? (
                            <img src={thumb} alt={eff.itemName} className="w-full h-full object-cover" />
                          ) : (
                            '✨'
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-display font-bold text-[#f0e6d2] truncate">{eff.itemName}</div>
                          <div className="text-[10px] text-[#a0b0c8] leading-snug">{eff.effectSummary}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Currently Equipped Armor List */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase text-[var(--parchment-dim)]">Worn Defense Items:</div>
              {(!form.equippedArmor || form.equippedArmor.length === 0) ? (
                <p className="text-xs text-[var(--parchment-dim)] italic">No armor or shield equipped (Unarmored Base 10 + Dex).</p>
              ) : (
                form.equippedArmor.map((arm, idx) => {
                  const armArt = itemImages[normalizeItemImageKey(arm.name)];
                  const masterArm = itemsData.find(it => it.name.toLowerCase() === arm.name.toLowerCase());
                  const statBadges = formatStatProfileBadges(getItemStatProfile(masterArm || arm));
                  return (
                    <div key={idx} className="flex justify-between items-center gap-2.5 bg-[var(--bg-elev)] p-2.5 border border-[var(--line)] hover:border-[#c89b3c]/60 rounded text-xs transition-colors">
                      <button
                        type="button"
                        onClick={() => setPreviewGearItem(masterArm || arm)}
                        className="w-10 h-10 rounded bg-[#010a13] border border-[#c89b3c]/50 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                        title="Inspect item art & stats"
                      >
                        {armArt ? (
                          <img src={armArt} alt={arm.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-lg">{getCategoryFallbackEmoji(arm.armorType)}</span>
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="font-display font-bold text-[var(--parchment)] flex items-center flex-wrap gap-1.5">
                          <span>{arm.name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--gold)]/20 text-[var(--gold-bright)]">
                            {arm.armorType} Armor
                          </span>
                          {statBadges.slice(0, 3).map((b, bi) => (
                            <span key={bi} className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${b.color}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                        <div className="text-[10px] text-[var(--parchment-dim)] mt-0.5">
                          Base AC: {arm.baseAc} &middot; Weight: {arm.weightLbs} lbs &middot; Dex Cap: {arm.dexCap !== undefined ? `+${arm.dexCap}` : 'None'} {arm.minStr ? `&middot; Min STR: ${arm.minStr}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          saveAndSetForm(p => ({
                            ...p,
                            equippedArmor: (p.equippedArmor || []).filter((_, i) => i !== idx),
                          }));
                        }}
                        className="text-[var(--ember-bright)] hover:text-red-400 p-1 shrink-0"
                        title="Unequip armor item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Weapons */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-mono uppercase text-[var(--parchment-dim)]">
                Equipped Weapons & Combat Arms
              </label>
              <button
                type="button"
                onClick={() => {
                  setWeaponSearchTerm('');
                  setShowWeaponPicker(true);
                }}
                className="btn small text-[10px] py-1 flex items-center gap-1"
              >
                <Plus className="w-3 h-3 text-[var(--gold)]" />
                <span>+ Add Weapon</span>
              </button>
            </div>

            <div className="space-y-2">
              {form.equippedWeapons.length === 0 ? (
                <p className="text-xs text-[var(--parchment-dim)] italic">No weapons equipped. Click "+ Add Weapon" to select from Runeterra's armory.</p>
              ) : (
                form.equippedWeapons.map((w, idx) => {
                  const abKey = (w.finesse === true || w.finesse === 'true')
                    ? (getAbilityMod(form.stats.str) >= getAbilityMod(form.stats.dex) ? 'str' : 'dex')
                    : (w.keyAbility || 'str');
                  const abMod = getAbilityMod(form.stats[abKey] || 10);
                  const masterW = weapons.find(mw => mw.name.toLowerCase() === w.name.toLowerCase());
                  const wProfile = getItemStatProfile(masterW || w);
                  const wBadges = formatStatProfileBadges(wProfile);
                  const atkBonus = abMod + (w.proficient !== false ? proficiencyBonus : 0) + (wProfile.attackBonus || 0);
                  const wArt = itemImages[normalizeItemImageKey(w.name)];
                  const fullDesc = masterW?.desc || w.properties || 'Standard combat weapon.';

                  return (
                    <div key={idx} className="bg-[var(--bg)] p-3 border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-lg space-y-1.5 transition-colors">
                      <div className="flex justify-between items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPreviewGearItem(masterW || w)}
                          className="w-11 h-11 rounded bg-[#010a13] border border-[#c89b3c]/50 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                          title="Inspect weapon art & stats"
                        >
                          {wArt ? (
                            <img src={wArt} alt={w.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xl">⚔️</span>
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="font-display font-bold text-sm text-[var(--parchment)] flex items-center flex-wrap gap-1.5">
                            <span>{w.name}</span>
                            {w.category && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-[var(--gold)]/20 text-[var(--gold-bright)]">
                                {w.category}
                              </span>
                            )}
                            {wBadges.slice(0, 3).map((b, bi) => (
                              <span key={bi} className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${b.color}`}>
                                {b.label}
                              </span>
                            ))}
                          </div>
                          <div className="text-[11px] text-[var(--gold-bright)] font-mono font-bold mt-0.5 flex flex-wrap gap-2">
                            <span>Atk Roll: {atkBonus >= 0 ? `+${atkBonus}` : atkBonus}</span>
                            <span>&middot;</span>
                            <span>Damage: {w.damageDice} {w.damageType} {abMod !== 0 ? (abMod > 0 ? `+${abMod}` : abMod) : ''}</span>
                            {w.properties && (
                              <>
                                <span>&middot;</span>
                                <span className="text-[var(--parchment-dim)] font-normal">{w.properties}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            saveAndSetForm(p => ({
                              ...p,
                              equippedWeapons: p.equippedWeapons.filter((_, i) => i !== idx),
                            }));
                            showToast(`Unequipped ${w.name}`);
                          }}
                          className="text-[var(--ember-bright)] hover:text-red-400 p-1 shrink-0"
                          title="Unequip weapon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-[var(--parchment-dim)] leading-relaxed italic border-t border-[var(--line)]/50 pt-1.5 mt-1">
                        {fullDesc}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Item Evolution & Ornn Masterworks */}
          <OrnnMasterworkPanel
            character={form}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            onNotify={showToast}
          />

          {/* Active Status Conditions & Curses */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-3 rounded-lg space-y-2">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <label className="text-xs font-mono uppercase text-[var(--parchment-dim)] flex items-center gap-2">
                <span>Active Status Conditions & Curses</span>
                {(form.conditions || []).length > 0 && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    {form.conditions?.length} Active Affliction{form.conditions && form.conditions.length > 1 ? 's' : ''}
                  </span>
                )}
              </label>

              {(form.conditions || []).length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    triggerBurst(e.clientX, e.clientY, { count: 18, colors: ['#ffd700', '#10b981', '#38bdf8'] });
                    saveAndSetForm(p => ({ ...p, conditions: [] }));
                    showToast('✨ Cleanse Complete: All curses and conditions removed!');
                  }}
                  className="btn small text-[10px] px-2.5 py-1 text-emerald-300 border-emerald-500/50 hover:bg-emerald-950/40 flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                  <span>✨ Cleanse All Curses & Conditions</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ALL_CONDITIONS.map((cond) => {
                const active = (form.conditions || []).includes(cond);
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => {
                      const cur = formRef.current.conditions || [];
                      const next = active ? cur.filter(c => c !== cond) : [...cur, cond];
                      saveAndSetForm(p => ({ ...p, conditions: next }));
                      if (!active) {
                        showToast(`Afflicted with ${cond}`);
                      } else {
                        showToast(`Cleansed ${cond}`);
                      }
                    }}
                    className={`px-2.5 py-1 text-xs rounded border transition-colors flex items-center gap-1 ${
                      active
                        ? 'bg-[var(--ember)] text-white border-[var(--ember-bright)] font-bold shadow-sm'
                        : 'bg-[var(--bg-elev)] text-[var(--parchment-dim)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    <span>{cond}</span>
                    {active && <span className="text-[10px] text-amber-200 ml-0.5">✕</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Dice Roll Bar */}
          <div className="p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg">
            <div className="font-mono text-xs text-[var(--gold-bright)] uppercase mb-2 flex items-center gap-1.5">
              <Dices className="w-4 h-4 text-[var(--gold)]" />
              <span>Quick Roll on Sheet</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {[4, 6, 8, 10, 12, 20, 100].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={(e) => {
                    const roll = 1 + Math.floor(Math.random() * s);
                    triggerBurst(e.clientX, e.clientY, { count: roll === 20 ? 20 : 6, spread: 30 });
                    setQuickDiceResult(`d${s} → ${roll}${roll === 20 && s === 20 ? ' ✨ CRITICAL 20!' : roll === 1 && s === 20 ? ' 💀 FUMBLE 1' : ''}`);
                  }}
                  className="btn small text-xs px-2.5 py-1"
                >
                  d{s}
                </button>
              ))}
            </div>
            {quickDiceResult && (
              <div className="font-mono text-sm text-[var(--gold-bright)] font-bold">
                {quickDiceResult}
              </div>
            )}
          </div>
        </div>

        {/* SECTION 2B: CHAMPION MASTERY (LV.1-7), 100 TITLES & LIFETIME ETERNALS */}
        <div id="sec-mastery" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          <MasteryAndTitlesPanel
            character={form}
            campaign={campaign}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            onNotify={showToast}
          />

          <CharacterEternalsPanel
            character={form}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            onMilestoneCallouts={(newCallouts) => {
              setEternalCallouts((prev) => [...newCallouts, ...prev].slice(0, 4));
              newCallouts.forEach((c) => {
                setTimeout(() => {
                  setEternalCallouts((prev) => prev.filter((item) => item.id !== c.id));
                }, 6500);
              });
            }}
          />

          <EternalMilestoneToastStack
            callouts={eternalCallouts}
            onDismiss={(id) => setEternalCallouts((prev) => prev.filter((c) => c.id !== id))}
          />
        </div>

        {/* SECTION 3: GRIMOIRE & SPELLS */}
        <div id="sec-spells" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          {/* 📜 Interactive Spellbook & Mana Channeling Tracker */}
          <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)]/80 rounded-lg p-4 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--gold-bright)] animate-pulse" />
                <h3 className="font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                  📜 Interactive Spellbook & Mana Channeling Tracker
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSpellSearchTerm('');
                  setShowSpellPicker(true);
                }}
                className="btn small text-[10px] py-1 px-2.5 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>+ Learn Spell</span>
              </button>
            </div>

            {/* Live Mana Controls & Spell Save DC Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[var(--bg)] p-3 border border-[var(--line)] rounded-lg">
              <div>
                <div className="flex justify-between items-center text-xs font-mono text-[var(--parchment-dim)] mb-1">
                  <span className="flex items-center gap-1 text-[var(--gold-bright)] font-bold">
                    <Zap className="w-4 h-4 text-[var(--gold)]" /> Mana Capacity
                  </span>
                  <span className="font-bold text-[var(--parchment)]">{form.mana} / {form.maxMana} Points</span>
                </div>
                <div className="h-2 bg-[var(--bg-elev)] border border-[var(--line)] rounded overflow-hidden mb-2">
                  <div
                    className="h-full bg-gradient-to-r from-[var(--emerald-bright)] to-[var(--gold)] transition-all duration-300"
                    style={{ width: `${form.maxMana > 0 ? Math.min(100, Math.max(0, (form.mana / form.maxMana) * 100)) : 0}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => saveAndSetForm(p => ({ ...p, mana: Math.max(0, p.mana - 1) }))}
                    className="btn small text-[10px] px-2 py-0.5"
                  >
                    -1 MP
                  </button>
                  <button
                    type="button"
                    onClick={() => saveAndSetForm(p => ({ ...p, mana: Math.max(0, p.mana - 5) }))}
                    className="btn small text-[10px] px-2 py-0.5"
                  >
                    -5 MP
                  </button>
                  <button
                    type="button"
                    onClick={() => saveAndSetForm(p => ({ ...p, mana: Math.min(p.maxMana, p.mana + 1) }))}
                    className="btn small text-[10px] px-2 py-0.5"
                  >
                    +1 MP
                  </button>
                  <button
                    type="button"
                    onClick={() => saveAndSetForm(p => ({ ...p, mana: Math.min(p.maxMana, p.mana + 5) }))}
                    className="btn small text-[10px] px-2 py-0.5"
                  >
                    +5 MP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveAndSetForm(p => ({ ...p, mana: p.maxMana }));
                      showToast('Full Rest: Mana restored to maximum!');
                    }}
                    className="btn small text-[10px] px-2 py-0.5 text-[var(--gold-bright)]"
                  >
                    Rest Full
                  </button>
                </div>
              </div>

              {/* Spellcasting DC & Ability Mod */}
              <div className="space-y-1 text-xs border-l-0 sm:border-l border-[var(--line)] sm:pl-3 pt-2 sm:pt-0">
                {(() => {
                  const intMod = getAbilityMod(form.stats.int || 10);
                  const wisMod = getAbilityMod(form.stats.wis || 10);
                  const chaMod = getAbilityMod(form.stats.cha || 10);
                  const bestMod = Math.max(intMod, wisMod, chaMod);
                  const spellDc = 8 + proficiencyBonus + bestMod;

                  return (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--parchment-dim)] font-mono uppercase text-[10px]">Casting Ability Mod:</span>
                        <span className="font-bold text-[var(--gold-bright)]">{bestMod >= 0 ? `+${bestMod}` : bestMod}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--parchment-dim)] font-mono uppercase text-[10px]">Spell Save DC:</span>
                        <span className="font-bold text-[var(--gold-bright)]">{spellDc}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--parchment-dim)] font-mono uppercase text-[10px]">Spell Attack Bonus:</span>
                        <span className="font-bold text-[var(--gold-bright)]">+{proficiencyBonus + bestMod}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Spell Cards List with One-Click Casting */}
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {form.knownSpells.length === 0 ? (
                <p className="text-xs text-[var(--parchment-dim)] italic text-center py-4">
                  No spells added to spellbook yet. Click "+ Learn Spell" above to populate your grimoire.
                </p>
              ) : (
                form.knownSpells.map((spName, idx) => {
                  const spObj = spells.find(s => s.name.toLowerCase() === spName.toLowerCase()) || {
                    name: spName,
                    level: 1,
                    manaCost: 3,
                    channelTime: 'Instant',
                    vulnerability: 'Exposed',
                    school: 'Evocation',
                    range: '60 ft',
                    duration: 'Instantaneous',
                    classes: form.className,
                    desc: 'A runic spell casting elemental force at the target.'
                  };

                  const canCast = form.mana >= spObj.manaCost;

                  return (
                    <div key={idx} className="p-3 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-lg space-y-2 transition-colors">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                            <span>{spObj.name}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-elev)] border border-[var(--line)] text-[var(--parchment-dim)]">
                              Tier {spObj.level} &middot; {spObj.school}
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--parchment-dim)] mt-0.5 flex flex-wrap gap-2">
                            <span>Range: {spObj.range}</span>
                            <span>&middot;</span>
                            <span>Duration: {spObj.duration}</span>
                            <span>&middot;</span>
                            <span className="text-[var(--gold-bright)] font-bold">Cost: {spObj.manaCost} Mana</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              if (!canCast) {
                                showToast(`Not enough Mana! Requires ${spObj.manaCost} Mana (Current: ${form.mana})`);
                                return;
                              }

                              saveAndSetForm(p => ({ ...p, mana: p.mana - spObj.manaCost }));

                              const rollDiceCount = spObj.level === 0 ? 1 : Math.max(1, spObj.level + 1);
                              let totalDmg = 0;
                              for (let i = 0; i < rollDiceCount; i++) {
                                totalDmg += (1 + Math.floor(Math.random() * 8));
                              }

                              // Trigger customized spell VFX burst
                              triggerSpellVfx(e.clientX, e.clientY, form.spellVfxStyle, triggerBurst);

                              if (spObj.duration.toLowerCase().includes('concentration') || spObj.duration.toLowerCase().includes('channel')) {
                                setActiveConcentrationSpell(spObj.name);
                                setConcentrationRounds(3);
                              }

                              const logText = `⚡ ${form.name} cast ${spObj.name}! Rolled ${rollDiceCount}d8 → ${totalDmg} Spell Power! (-${spObj.manaCost} Mana)`;
                              setLastSpellCastLog(logText);
                              showToast(logText);
                            }}
                            className={`btn small text-xs py-1.5 px-3 flex items-center gap-1 ${
                              canCast ? 'solid' : 'opacity-50 cursor-not-allowed'
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>Cast ({spObj.manaCost} MP)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              saveAndSetForm(p => ({
                                ...p,
                                knownSpells: p.knownSpells.filter((_, i) => i !== idx),
                              }));
                              showToast(`Unlearned ${spName}`);
                            }}
                            className="text-[var(--ember-bright)] hover:text-red-400 p-1"
                            title="Unlearn spell"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                        {spObj.desc}
                      </p>

                      {spObj.vulnerability && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          <span className="px-2 py-0.5 bg-[var(--ember)]/15 border border-[var(--ember)] text-[var(--ember-bright)] text-[9px] font-mono rounded">
                            ⚠️ Vulnerability: {spObj.vulnerability}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* SECTION 4: SATCHEL & INVENTORY */}
        <div id="sec-satchel" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          {/* Multi-Currency Pouch */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                <Coins className="w-4 h-4 text-[var(--gold)]" />
                <span>Coin Pouch & Currency</span>
              </div>
              <span className="text-[10px] font-mono text-[var(--parchment-dim)]">Runeterra standard exchange</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2 rounded text-center">
                <div className="text-[10px] font-mono text-[var(--gold-bright)] uppercase font-bold">Gold Gears</div>
                <input
                  type="number"
                  value={form.wallet?.goldGears ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setForm(p => ({ ...p, wallet: { ...p.wallet, goldGears: Math.max(0, val) } }));
                  }}
                  className="w-full bg-transparent font-mono text-center font-bold text-base text-[var(--gold-bright)] border-none focus:outline-none"
                />
                <div className="text-[9px] text-[var(--parchment-dim)]">Piltover Gold (1 GG)</div>
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2 rounded text-center">
                <div className="text-[10px] font-mono text-[var(--parchment-dim)] uppercase font-bold">Silver Serpents</div>
                <input
                  type="number"
                  value={form.wallet?.silverSerpents ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setForm(p => ({ ...p, wallet: { ...p.wallet, silverSerpents: Math.max(0, val) } }));
                  }}
                  className="w-full bg-transparent font-mono text-center font-bold text-base text-[var(--parchment)] border-none focus:outline-none"
                />
                <div className="text-[9px] text-[var(--parchment-dim)]">Bilgewater (1/10 GG)</div>
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2 rounded text-center">
                <div className="text-[10px] font-mono text-emerald-400 uppercase font-bold">Bronze Cogs</div>
                <input
                  type="number"
                  value={form.wallet?.bronzeCogs ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setForm(p => ({ ...p, wallet: { ...p.wallet, bronzeCogs: Math.max(0, val) } }));
                  }}
                  className="w-full bg-transparent font-mono text-center font-bold text-base text-emerald-400 border-none focus:outline-none"
                />
                <div className="text-[9px] text-[var(--parchment-dim)]">Zaun Scrip (1/100 GG)</div>
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2 rounded text-center">
                <div className="text-[10px] font-mono text-cyan-300 uppercase font-bold">Hex Crystals</div>
                <input
                  type="number"
                  value={form.wallet?.hexCrystals ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setForm(p => ({ ...p, wallet: { ...p.wallet, hexCrystals: Math.max(0, val) } }));
                  }}
                  className="w-full bg-transparent font-mono text-center font-bold text-base text-cyan-300 border-none focus:outline-none"
                />
                <div className="text-[9px] text-[var(--parchment-dim)]">Arcane Shards (50 GG)</div>
              </div>

              <div className="bg-[var(--bg-elev)] border border-[var(--line)] p-2 rounded text-center">
                <div className="text-[10px] font-mono text-rose-400 uppercase font-bold">Noxian Marks</div>
                <input
                  type="number"
                  value={form.wallet?.noxianMarks ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setForm(p => ({ ...p, wallet: { ...p.wallet, noxianMarks: Math.max(0, val) } }));
                  }}
                  className="w-full bg-transparent font-mono text-center font-bold text-base text-rose-400 border-none focus:outline-none"
                />
                <div className="text-[9px] text-[var(--parchment-dim)]">Imperial Iron (5 GG)</div>
              </div>
            </div>
          </div>

          {/* 🧪 Potions & Consumables */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                <FlaskConical className="w-4 h-4 text-[var(--gold)]" />
                <span>Potions, Elixirs &amp; Chemtech Vials</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPotionSearchTerm('');
                  setShowPotionPicker(true);
                }}
                className="btn small text-[10px] py-1 px-2.5 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>+ Add Potion</span>
              </button>
            </div>

            <div className="space-y-2">
              {(!form.inventory || form.inventory.filter(i => potionsData.some(p => p.name.toLowerCase() === i.toLowerCase())).length === 0) ? (
                <p className="text-xs text-[var(--parchment-dim)] italic text-center py-2">
                  No potions in satchel. Click "+ Add Potion" to browse Runeterra's apothecary.
                </p>
              ) : (
                form.inventory
                  .filter(i => potionsData.some(p => p.name.toLowerCase() === i.toLowerCase()))
                  .map((itemStr, idx) => {
                    const potionObj = potionsData.find(p => p.name.toLowerCase() === itemStr.toLowerCase());
                    if (!potionObj) return null;

                    return (
                      <div key={idx} className="p-3 bg-[var(--bg-elev)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-lg space-y-1.5 transition-colors">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-display font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                              <span>{potionObj.name}</span>
                              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[var(--gold)]/20 border border-[var(--line)] text-[var(--parchment)]">
                                {potionObj.rarity} &middot; {potionObj.duration}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--parchment)] font-medium mt-1">
                              ✨ Effect: {potionObj.effect}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                triggerBurst(e.clientX, e.clientY, { count: 12, spread: 35, colors: ['#00ffcc', '#ffd700'] });

                                let healDelta = 0;
                                let manaDelta = 0;
                                if (potionObj.name.includes('Healing') || potionObj.effect.includes('hit points')) {
                                  healDelta = Math.floor(10 + Math.random() * 10);
                                  showToast(`🧪 Drank ${potionObj.name}! Restored ${healDelta} HP!`);
                                } else if (potionObj.name.includes('Mana') || potionObj.effect.includes('mana')) {
                                  manaDelta = Math.floor(10 + Math.random() * 10);
                                  showToast(`🧪 Drank ${potionObj.name}! Restored ${manaDelta} Mana!`);
                                } else {
                                  showToast(`🧪 Consumed ${potionObj.name}: ${potionObj.effect}`);
                                }

                                saveAndSetForm(p => {
                                  const inv = [...(p.inventory || [])];
                                  const pos = inv.findIndex(x => x.toLowerCase() === itemStr.toLowerCase());
                                  if (pos !== -1) inv.splice(pos, 1);
                                  return {
                                    ...p,
                                    hp: healDelta > 0 ? Math.min(p.maxHp, p.hp + healDelta) : p.hp,
                                    mana: manaDelta > 0 ? Math.min(p.maxMana, p.mana + manaDelta) : p.mana,
                                    inventory: inv,
                                  };
                                });
                              }}
                              className="btn small solid text-[10px] py-1 px-2.5 flex items-center gap-1"
                            >
                              <FlaskConical className="w-3 h-3" />
                              <span>Drink / Use</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                saveAndSetForm(p => {
                                  const inv = [...(p.inventory || [])];
                                  const pos = inv.findIndex(x => x.toLowerCase() === itemStr.toLowerCase());
                                  if (pos !== -1) inv.splice(pos, 1);
                                  return { ...p, inventory: inv };
                                });
                                showToast(`Discarded ${potionObj.name}`);
                              }}
                              className="text-[var(--ember-bright)] hover:text-red-400 p-1"
                              title="Discard potion"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-[var(--parchment-dim)] italic border-t border-[var(--line)]/40 pt-1 mt-1">
                          {potionObj.desc}
                        </p>
                      </div>
                    );
                  })
              )}
            </div>
          </div>

          {/* 🎒 Carried Backpacks, Satchels & Container Storage */}
          {(() => {
            const equippedBp = form.paperDollSlots?.['backpack'] || form.equippedBackpack;
            const equippedSatchel = form.paperDollSlots?.['satchel'] || form.equippedSatchel;
            const inventoryContainers = (form.inventory || []).filter(item =>
              containersData.some(c => c.name.toLowerCase() === item.toLowerCase()) ||
              itemsData.some(it => it.category === 'Container' && it.name.toLowerCase() === item.toLowerCase()) ||
              /(backpack|rucksack|haversack|satchel|knapsack|bag of holding)/i.test(item)
            );

            const allCarriedContainers = Array.from(new Set([
              ...(equippedBp ? [equippedBp] : []),
              ...(equippedSatchel ? [equippedSatchel] : []),
              ...inventoryContainers
            ]));

            const bagContents: Record<string, string[]> = form.bagContents || {};

            // Helper to get item weight
            const getItemWeight = (name: string): number => {
              const g = itemsData.find(x => x.name.toLowerCase() === name.toLowerCase());
              if (g?.weightLbs !== undefined) return g.weightLbs;
              if (potionsData.some(p => p.name.toLowerCase() === name.toLowerCase())) return 0.5;
              return 1.5;
            };

            const looseItems = (form.inventory || []).filter(item => {
              for (const list of Object.values(bagContents)) {
                if (Array.isArray(list) && list.some(x => x.toLowerCase() === item.toLowerCase())) {
                  return false;
                }
              }
              return true;
            });

            return (
              <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-3">
                <div className="flex flex-wrap justify-between items-center border-b border-[var(--line)] pb-2 gap-2">
                  <div className="flex items-center gap-2 font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                    <Package className="w-4 h-4 text-[var(--gold)]" />
                    <span>Carried Bags, Backpacks & Storage Containers ({allCarriedContainers.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setItemCategoryFilter('Container');
                      setItemSearchTerm('');
                      setShowItemPicker(true);
                    }}
                    className="btn small text-[10px] py-1 px-2.5 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Add Backpack / Satchel</span>
                  </button>
                </div>

                {allCarriedContainers.length === 0 ? (
                  <div className="text-center py-3 text-xs text-[var(--parchment-dim)] italic space-y-1">
                    <p>No backpacks, rucksacks, or satchels currently carried.</p>
                    <p className="text-[11px] text-[var(--gold-bright)]">
                      Equip a backpack in the Paper Doll or click "+ Add Backpack / Satchel" to expand carrying capacity!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {allCarriedContainers.map((cName) => {
                      const cDef = containersData.find(c => c.name.toLowerCase() === cName.toLowerCase()) ||
                                   itemsData.find(i => i.name.toLowerCase() === cName.toLowerCase());
                      const itemsInThisBag = bagContents[cName] || [];
                      const rawW = Math.round(itemsInThisBag.reduce((acc, it) => acc + getItemWeight(it), 0) * 10) / 10;
                      const maxLbs = cDef?.capacityLbs || 45;
                      const maxSlots = cDef?.maxVolumeSlots || 12;
                      const reduction = cDef?.weightReductionPercent || 0;
                      const feltW = Math.round((rawW * (1 - reduction / 100)) * 10) / 10;
                      const isEquippedBp = (form.paperDollSlots?.['backpack'] === cName) || (form.equippedBackpack === cName);
                      const isEquippedSat = (form.paperDollSlots?.['satchel'] === cName) || (form.equippedSatchel === cName);

                      return (
                        <div key={cName} className="p-3 bg-[var(--bg-elev)] border border-[var(--line)] rounded-lg space-y-2">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <div className="font-display font-bold text-sm text-[var(--parchment)] flex items-center gap-2 flex-wrap">
                                <span>{cName}</span>
                                {isEquippedBp && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                    Equipped on Back
                                  </span>
                                )}
                                {isEquippedSat && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                                    Equipped at Hip
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                                ✨ -{reduction}% Felt Weight &middot; +{cDef?.bonusCarryCapacityLbs || 0} lbs Limit
                              </div>
                            </div>
                          </div>

                          {cDef?.desc && (
                            <p className="text-[11px] text-[var(--parchment-dim)] italic border-t border-[var(--line)]/40 pt-1">
                              {cDef.desc}
                            </p>
                          )}

                          {/* Capacity progress */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10px] font-mono">
                              <span className="text-[var(--parchment-dim)]">
                                Load: <span className="text-[var(--gold-bright)] font-bold">{rawW} lbs</span> / {maxLbs} lbs
                                {reduction > 0 && <span className="text-emerald-400 ml-1">({feltW} lbs felt)</span>}
                              </span>
                              <span className="text-[var(--parchment-dim)]">
                                {itemsInThisBag.length} / {maxSlots} Slots
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--bg)] rounded-full overflow-hidden border border-[var(--line)]">
                              <div
                                className={`h-full ${
                                  rawW > maxLbs
                                    ? 'bg-rose-500'
                                    : rawW > maxLbs * 0.75
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, (rawW / maxLbs) * 100)}%` }}
                              />
                            </div>
                          </div>

                          {/* Stored items list */}
                          <div className="space-y-1 pt-1 border-t border-[var(--line)]/40">
                            <div className="text-[10px] font-mono uppercase text-[var(--parchment-dim)] font-bold flex justify-between items-center">
                              <span>Stored Items ({itemsInThisBag.length})</span>
                            </div>

                            {itemsInThisBag.length === 0 ? (
                              <p className="text-[10px] text-[var(--parchment-dim)] italic py-0.5">
                                Bag is currently empty.
                              </p>
                            ) : (
                              <div className="max-h-24 overflow-y-auto space-y-1 pr-1 font-mono text-xs">
                                {itemsInThisBag.map((it, idx) => (
                                  <div
                                    key={`${it}-${idx}`}
                                    className="flex justify-between items-center p-1 bg-[var(--bg)] border border-[var(--line)] rounded text-[11px]"
                                  >
                                    <span className="truncate pr-1 text-[var(--parchment)]">{it} ({getItemWeight(it)} lbs)</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const curList = [...(bagContents[cName] || [])];
                                        const rem = curList.splice(idx, 1)[0];
                                        saveAndSetForm(p => ({
                                          ...p,
                                          bagContents: {
                                            ...(p.bagContents || {}),
                                            [cName]: curList
                                          }
                                        }));
                                        showToast(`Unpacked ${rem} from ${cName}`);
                                      }}
                                      className="text-[var(--ember-bright)] hover:text-red-400 text-[10px] shrink-0 font-bold"
                                      title="Unpack item"
                                    >
                                      Unpack
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Quick Stash Dropdown */}
                            {looseItems.filter(i => i.toLowerCase() !== cName.toLowerCase()).length > 0 && itemsInThisBag.length < maxSlots && (
                              <div className="pt-1">
                                <select
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      const cand = e.target.value;
                                      const curList = bagContents[cName] || [];
                                      saveAndSetForm(p => ({
                                        ...p,
                                        bagContents: {
                                          ...(p.bagContents || {}),
                                          [cName]: [...curList, cand]
                                        }
                                      }));
                                      showToast(`🎒 Stowed ${cand} into ${cName}!`);
                                      e.target.value = '';
                                    }
                                  }}
                                  defaultValue=""
                                  className="w-full bg-[var(--bg)] border border-[var(--line)] rounded p-1 text-[10px] font-mono text-[var(--parchment)] focus:outline-none focus:border-[var(--gold)]"
                                >
                                  <option value="" disabled>+ Stash loose supply into {cName.split(' ')[0]}...</option>
                                  {looseItems
                                    .filter(i => i.toLowerCase() !== cName.toLowerCase())
                                    .map((it, idx) => (
                                      <option key={`${it}-${idx}`} value={it}>
                                        {it} ({getItemWeight(it)} lbs)
                                      </option>
                                    ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 🎒 Adventuring Gear, Tools & Relics */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                <Package className="w-4 h-4 text-[var(--gold)]" />
                <span>Adventuring Gear, Tools & Relics</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setItemSearchTerm('');
                  setShowItemPicker(true);
                }}
                className="btn small text-[10px] py-1 px-2.5 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>+ Add Gear / Item</span>
              </button>
            </div>

            <div className="space-y-2">
              {(!form.inventory || form.inventory.filter(i => !potionsData.some(p => p.name.toLowerCase() === i.toLowerCase())).length === 0) ? (
                <p className="text-xs text-[var(--parchment-dim)] italic text-center py-2">
                  No gear or equipment recorded. Click "+ Add Gear / Item" to add tools, relics, or adventuring supplies.
                </p>
              ) : (
                form.inventory
                  .filter(i => !potionsData.some(p => p.name.toLowerCase() === i.toLowerCase()))
                  .map((itemStr, idx) => {
                    const gearObj: GearItem = itemsData.find(g => g.name.toLowerCase() === itemStr.toLowerCase()) || {
                      id: `gear_${idx}`,
                      name: itemStr,
                      category: 'Gear',
                      effect: 'Adventuring supply item.',
                      desc: 'Carried in pack.',
                    };

                    // Check if this item is stored inside any container
                    let storedInContainer: string | null = null;
                    if (form.bagContents) {
                      for (const [cName, list] of Object.entries(form.bagContents)) {
                        if (Array.isArray(list) && list.some(x => x.toLowerCase() === itemStr.toLowerCase())) {
                          storedInContainer = cName;
                          break;
                        }
                      }
                    }

                    // Check if this item is equipped in paper doll or weapons or armor
                    let equippedSlotName: string | null = null;
                    if (form.paperDollSlots) {
                      for (const [slot, name] of Object.entries(form.paperDollSlots)) {
                        if (name && name.toLowerCase() === itemStr.toLowerCase()) {
                          equippedSlotName = slot;
                          break;
                        }
                      }
                    }
                    if (!equippedSlotName && form.townPaperDollSlots) {
                      for (const [slot, name] of Object.entries(form.townPaperDollSlots)) {
                        if (name && name.toLowerCase() === itemStr.toLowerCase()) {
                          equippedSlotName = `Town: ${slot}`;
                          break;
                        }
                      }
                    }
                    if (!equippedSlotName && (form.equippedBackpack?.toLowerCase() === itemStr.toLowerCase())) {
                      equippedSlotName = 'Backpack';
                    }
                    if (!equippedSlotName && (form.equippedSatchel?.toLowerCase() === itemStr.toLowerCase())) {
                      equippedSlotName = 'Satchel';
                    }
                    if (!equippedSlotName && form.equippedWeapons?.some(w => w.name.toLowerCase() === itemStr.toLowerCase())) {
                      equippedSlotName = 'Weapon';
                    }
                    if (!equippedSlotName && form.equippedArmor?.some(a => a.name.toLowerCase() === itemStr.toLowerCase())) {
                      equippedSlotName = 'Armor / Shield';
                    }

                    return (
                      <div key={idx} className="p-3 bg-[var(--bg-elev)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-lg space-y-1.5 transition-colors">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-display font-bold text-sm text-[var(--parchment)] flex items-center gap-2 flex-wrap">
                              <span>{gearObj.name}</span>
                              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[var(--gold)]/20 border border-[var(--line)] text-[var(--gold-bright)]">
                                {gearObj.category || 'Gear'}
                              </span>
                              {gearObj.subCategory && (
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                                  {gearObj.subCategory}
                                </span>
                              )}
                              {equippedSlotName && (
                                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 font-bold flex items-center gap-1">
                                  <span>🛡️ Equipped ({equippedSlotName})</span>
                                </span>
                              )}
                              {storedInContainer && (
                                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 font-bold">
                                  🎒 Stowed in: {storedInContainer}
                                </span>
                              )}
                            </div>
                            {gearObj.weightReductionPercent ? (
                              <div className="text-xs text-emerald-400 font-mono mt-0.5 font-bold">
                                ✨ -{gearObj.weightReductionPercent}% Contents Felt Weight &middot; Capacity: {gearObj.capacityLbs} lbs
                              </div>
                            ) : gearObj.effect ? (
                              <div className="text-xs text-[var(--gold-bright)] font-mono mt-0.5">
                                ⚙️ {gearObj.effect}
                              </div>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Read Book Button if item is a book */}
                            {(gearObj.category === 'Book' || gearObj.isBook || (books || []).some(b => b.name.toLowerCase() === itemStr.toLowerCase() || b.id === gearObj.bookId)) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const matching = (books || []).find(b => b.name.toLowerCase() === itemStr.toLowerCase() || b.id === gearObj.bookId) || {
                                    id: gearObj.id,
                                    name: gearObj.name,
                                    author: 'Piltover Archivist',
                                    content: gearObj.desc || gearObj.effect || 'Blank pages.',
                                    pages: [gearObj.desc || gearObj.effect || 'Blank pages.'],
                                    coverStyle: 'leather' as const,
                                  };
                                  setActiveReadingBook(matching);
                                }}
                                className="px-2.5 py-1 rounded bg-amber-600/20 hover:bg-amber-600/40 text-amber-300 border border-amber-500/40 text-xs font-serif font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Read</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                saveAndSetForm(p => {
                                  const inv = [...(p.inventory || [])];
                                  const pos = inv.findIndex(x => x.toLowerCase() === itemStr.toLowerCase());
                                  if (pos !== -1) inv.splice(pos, 1);

                                  // Also remove from any container contents
                                  const nextBagContents = { ...(p.bagContents || {}) };
                                  for (const [cName, list] of Object.entries(nextBagContents)) {
                                    if (Array.isArray(list)) {
                                      nextBagContents[cName] = list.filter(x => x.toLowerCase() !== itemStr.toLowerCase());
                                    }
                                  }

                                  return { ...p, inventory: inv, bagContents: nextBagContents };
                                });
                                showToast(`Removed ${gearObj.name} from inventory`);
                              }}
                              className="text-[var(--ember-bright)] hover:text-red-400 p-1 cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {gearObj.desc && (
                          <p className="text-xs text-[var(--parchment-dim)] italic border-t border-[var(--line)]/40 pt-1 mt-1 leading-relaxed">
                            {gearObj.desc}
                          </p>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>

        {/* SECTION 4B: HOME & UNIVERSAL STORAGE */}
        <div id="sec-home" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          <div className="flex items-center justify-between pb-1 border-b border-[#27272a]">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-amber-400" />
              <h3 className="font-serif font-bold text-sm text-zinc-100">
                Home Residence & Universal Storage Vault
              </h3>
            </div>
            <span className="text-[10px] font-mono text-zinc-400">
              Universal Locker · Livestock Pastures · Carriage House
            </span>
          </div>
          <HomeUniversalStorageTab
            character={form}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />
        </div>

        {/* SECTION: GALLEY & COUNTRY COOKING */}
        <div id="sec-cooking" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          <CharacterCookingStudio
            character={form}
            allCharacters={characters}
            onUpdateCharacter={(updated) => saveAndSetForm(updated)}
            onUpdateCompanion={async (companion) => {
              await saveCharacter(companion);
            }}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />
        </div>

        {/* SECTION 5: ESTATES & DEEDS */}
        <div id="sec-estates" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          <EstatesCharacterTab
            character={form}
            onUpdateEstates={(estates) => saveAndSetForm(p => ({ ...p, estates }))}
            onUpdateWallet={(goldDelta) => {
              saveAndSetForm(p => {
                const cur = p.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
                return {
                  ...p,
                  wallet: {
                    ...cur,
                    goldGears: Math.max(0, (cur.goldGears || 0) + goldDelta),
                  },
                };
              });
            }}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />
        </div>

        {/* SECTION 5B: COURIER & MAILBOX */}
        <div id="sec-mail" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          <MailboxTab
            character={form}
            onUpdateWallet={(goldDelta) => {
              saveAndSetForm(p => {
                const cur = p.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 };
                return {
                  ...p,
                  wallet: {
                    ...cur,
                    goldGears: Math.max(0, (cur.goldGears || 0) + goldDelta),
                  },
                };
              });
            }}
            onAddItemToInventory={(newItem) => {
              saveAndSetForm(p => ({
                ...p,
                inventory: [...(p.inventory || []), newItem.name],
              }));
            }}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />
        </div>

        {/* SECTION 6: BIO, ORIGIN & LORE */}
        <div id="sec-bio" className="space-y-4 pt-3 border-t border-[var(--line)]/50 scroll-mt-16">
          <CharacterBiographySection
            form={form}
            setForm={setForm}
            onAutoSave={handleAutoSave}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />

          {/* XP Progression & Level-Up Log */}
          <div className="bg-[var(--bg)] border border-[var(--line)] p-4 rounded-lg space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[var(--gold-bright)] uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                <span>Experience Points (XP) & Progression</span>
              </div>
              <div className="font-mono text-xs text-[var(--parchment-dim)]">
                Current: <span className="text-[var(--gold-bright)] font-bold">{form.xp || 0} XP</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                value={xpLogAmt}
                onChange={(e) => setXpLogAmt(Number(e.target.value) || 0)}
                className="w-24 bg-[var(--bg-elev)] border border-[var(--line)] text-xs text-[var(--parchment)] p-1.5 rounded text-center font-mono"
                placeholder="+XP"
              />
              <input
                type="text"
                value={xpLogNote}
                onChange={(e) => setXpLogNote(e.target.value)}
                className="flex-1 bg-[var(--bg-elev)] border border-[var(--line)] text-xs text-[var(--parchment)] p-1.5 rounded"
                placeholder="Reason (e.g. Slew the Wyvern of Embercrag)..."
              />
              <button
                type="button"
                onClick={() => {
                  if (!xpLogAmt) return;
                  const note = xpLogNote || 'Awarded XP';
                  const newXp = (form.xp || 0) + xpLogAmt;
                  const newLog = [
                    { date: new Date().toLocaleDateString(), amount: xpLogAmt, note: note },
                    ...(form.xpLog || []),
                  ];
                  saveAndSetForm(p => ({ ...p, xp: newXp, xpLog: newLog }));
                  showToast(`+${xpLogAmt} XP Awarded: ${note}`);
                  setXpLogNote('');
                }}
                className="btn small solid text-xs px-3 py-1.5"
              >
                + Award XP
              </button>
            </div>

            {form.xpLog && form.xpLog.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1 border border-[var(--line)]/40 p-2 rounded bg-[var(--bg-elev)]/40 text-xs">
                {form.xpLog.map((log, idx) => (
                  <div key={idx} className="flex justify-between items-center text-[11px] py-0.5 border-b border-[var(--line)]/20 last:border-b-0">
                    <span className="text-[var(--parchment-dim)]">{log.date} &middot; {log.note}</span>
                    <span className="text-[var(--gold-bright)] font-mono font-bold">+{log.amount} XP</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

          {/* Submit / Cancel Actions */}
          <div className="flex justify-between items-center pt-4 border-t border-[var(--line)]">
            {onDelete && character && (
              <button
                type="button"
                onClick={() => onDelete(character.id)}
                className="btn ember text-xs px-4 py-2"
              >
                Delete Character
              </button>
            )}
            <div className="flex gap-2 ml-auto">
              <button type="button" onClick={handleCloseWithAutoSave} className="btn text-xs px-4 py-2">
                Cancel / Close
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="btn solid text-xs px-6 py-2"
              >
                Save Character
              </button>
            </div>
          </div>
        </div>

        {/* Long Rest Dream Modal */}
        {dreamModalText && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto min-h-screen">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-6 rounded-xl max-w-md w-full text-center space-y-4 shadow-2xl my-auto">
              <Sparkles className="w-8 h-8 text-[var(--gold-bright)] mx-auto animate-pulse" />
              <h3 className="font-display text-xl text-[var(--gold-bright)]">Night Dream & Vision</h3>
              <p className="text-sm text-[var(--parchment)] italic leading-relaxed">{dreamModalText}</p>
              <button
                type="button"
                onClick={() => setDreamModalText(null)}
                className="btn solid text-xs px-6 py-2"
              >
                Awaken Rested
              </button>
            </div>
          </div>,
          document.body
        )}

        {/* ----------------- SEARCHABLE PICKER MODALS ----------------- */}

        {/* Spell Picker Popup */}
        {showSpellPicker && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 overflow-y-auto min-h-screen">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-5 rounded-xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl my-auto">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-display text-base text-[var(--gold-bright)] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                  <span>Select Spell to Learn ({spells.filter(s => s.name.toLowerCase().includes(spellSearchTerm.toLowerCase()) || s.desc.toLowerCase().includes(spellSearchTerm.toLowerCase()) || s.school.toLowerCase().includes(spellSearchTerm.toLowerCase())).length} Available)</span>
                </h3>
                <button type="button" onClick={() => setShowSpellPicker(false)} className="text-[var(--parchment-dim)] hover:text-white text-lg">&times;</button>
              </div>

              {/* Search Bar */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search spells by name, school, tier, or effect (e.g. hextech, shadow, void, fire)..."
                  value={spellSearchTerm}
                  onChange={(e) => setSpellSearchTerm(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] pl-9 pr-8 py-2 rounded focus:border-[var(--gold)] focus:outline-none"
                  autoFocus
                />
                {spellSearchTerm && (
                  <button type="button" onClick={() => setSpellSearchTerm('')} className="absolute right-2.5 top-2 text-[var(--parchment-dim)] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Scrollable list */}
              <div className="space-y-2 overflow-y-auto max-h-[60vh] pr-1">
                {spells
                  .filter(s =>
                    s.name.toLowerCase().includes(spellSearchTerm.toLowerCase()) ||
                    s.desc.toLowerCase().includes(spellSearchTerm.toLowerCase()) ||
                    s.school.toLowerCase().includes(spellSearchTerm.toLowerCase())
                  )
                  .map((s) => (
                    <div
                      key={s.id}
                      onClick={() => {
                        if (!form.knownSpells.includes(s.name)) {
                          saveAndSetForm(p => ({ ...p, knownSpells: [...(p.knownSpells || []), s.name] }));
                          showToast(`Learned ${s.name}!`);
                        } else {
                          showToast(`${s.name} is already in your grimoire.`);
                        }
                        setShowSpellPicker(false);
                      }}
                      className="p-3 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg text-xs cursor-pointer flex justify-between items-start gap-3 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="font-bold text-sm text-[var(--parchment)] flex items-center gap-2">
                          <span>{s.name}</span>
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[var(--gold)]/20 text-[var(--gold-bright)]">
                            Tier {s.level} &middot; {s.school} &middot; {s.manaCost} MP
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--parchment-dim)] font-mono">
                          Range: {s.range} &middot; Duration: {s.duration} &middot; Time: {s.channelTime}
                        </div>
                        <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                          {s.desc}
                        </p>
                      </div>
                      <span className="text-[var(--gold-bright)] font-mono text-xs font-bold shrink-0 bg-[var(--gold)]/15 border border-[var(--gold)]/40 px-2.5 py-1 rounded">
                        + Learn
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Weapon Picker Popup */}
        {showWeaponPicker && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 overflow-y-auto min-h-screen">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-5 rounded-xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl my-auto">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-display text-base text-[var(--gold-bright)] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[var(--gold)]" />
                  <span>Select Weapon to Equip ({weapons.filter(w => w.name.toLowerCase().includes(weaponSearchTerm.toLowerCase()) || w.desc.toLowerCase().includes(weaponSearchTerm.toLowerCase()) || w.properties.toLowerCase().includes(weaponSearchTerm.toLowerCase())).length} Available)</span>
                </h3>
                <button type="button" onClick={() => setShowWeaponPicker(false)} className="text-[var(--parchment-dim)] hover:text-white text-lg">&times;</button>
              </div>

              {/* Search Bar */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search weapons by name, type, damage, properties (e.g. double sided axe, dagger, bow)..."
                  value={weaponSearchTerm}
                  onChange={(e) => setWeaponSearchTerm(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] pl-9 pr-8 py-2 rounded focus:border-[var(--gold)] focus:outline-none"
                  autoFocus
                />
                {weaponSearchTerm && (
                  <button type="button" onClick={() => setWeaponSearchTerm('')} className="absolute right-2.5 top-2 text-[var(--parchment-dim)] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Scrollable list */}
              <div className="space-y-2 overflow-y-auto max-h-[60vh] pr-1">
                {weapons
                  .filter(w =>
                    w.name.toLowerCase().includes(weaponSearchTerm.toLowerCase()) ||
                    w.desc.toLowerCase().includes(weaponSearchTerm.toLowerCase()) ||
                    w.properties.toLowerCase().includes(weaponSearchTerm.toLowerCase())
                  )
                  .map((w) => {
                    const isOwned = (form.inventory || []).some(item => item.toLowerCase() === w.name.toLowerCase());
                    const weaponCost = 10;
                    const currentGold = form.wallet?.goldGears ?? 0;
                    const canAfford = isOwned || currentGold >= weaponCost;

                    return (
                      <div
                        key={w.id}
                        onClick={() => {
                          if (!isOwned && currentGold < weaponCost) {
                            showToast(`⚠️ Insufficient Gold Gears! ${w.name} costs ${weaponCost} GG (You have ${currentGold} GG). Forge it in the Workshop or earn coin!`);
                            return;
                          }

                          let nextGold = currentGold;
                          let nextLedger = form.ledger || [];
                          let nextInventory = form.inventory || [];

                          if (!isOwned) {
                            nextGold = currentGold - weaponCost;
                            const newTx: LedgerTransaction = {
                              id: `tx_buy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                              currency: 'goldGears',
                              amount: weaponCost,
                              direction: 'spend',
                              note: `Purchased ${w.name} from Armory`,
                              date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                            };
                            nextLedger = [newTx, ...nextLedger];
                            nextInventory = [...nextInventory, w.name];
                          }

                          saveAndSetForm(p => ({
                            ...p,
                            inventory: nextInventory,
                            wallet: {
                              ...p.wallet,
                              goldGears: nextGold,
                            },
                            ledger: nextLedger,
                            equippedWeapons: [
                              ...(p.equippedWeapons || []),
                              {
                                name: w.name,
                                category: w.category,
                                damageDice: w.damageDice,
                                damageType: w.damageType,
                                keyAbility: w.keyAbility,
                                finesse: w.finesse,
                                properties: w.properties,
                                proficient: true,
                              },
                            ],
                          }));
                          showToast(isOwned ? `Equipped ${w.name}!` : `⚙️ Purchased & equipped ${w.name} for ${weaponCost} GG! (${nextGold} GG remaining)`);
                          setShowWeaponPicker(false);
                        }}
                        className="p-3 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg text-xs cursor-pointer flex justify-between items-start gap-3 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-[var(--parchment)] flex items-center gap-2">
                            <span>{w.name}</span>
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[var(--gold)]/20 text-[var(--gold-bright)]">
                              {w.damageDice} {w.damageType} &middot; {w.category}
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--gold-bright)] font-mono">
                            Key: {(w.keyAbility || 'str').toUpperCase()} &middot; Props: {w.properties}
                          </div>
                          <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                            {w.desc}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="font-mono text-xs font-bold text-amber-400">
                            {isOwned ? 'Owned in Pack' : `💰 ${weaponCost} GP`}
                          </span>
                          <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded border transition-colors ${
                            isOwned
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              : canAfford
                              ? 'bg-[var(--gold)]/15 border-[var(--gold)]/40 text-[var(--gold-bright)]'
                              : 'bg-rose-950/40 border-rose-800 text-rose-300'
                          }`}>
                            {isOwned ? 'Equip ✓' : canAfford ? 'Buy & Equip (10g)' : 'Need 10g'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Armor Armory Picker Popup */}
        {showArmorPicker && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 overflow-y-auto min-h-screen">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-5 rounded-xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl my-auto">
              <div className="flex justify-between items-center mb-3 border-b border-[var(--line)] pb-2">
                <div>
                  <h3 className="font-display text-base text-[var(--gold-bright)] flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-[var(--gold)]" />
                    <span>Equip Armor or Shield</span>
                  </h3>
                  <p className="text-[10px] text-[var(--parchment-dim)]">Select armor from Runeterra's armory catalog &middot; Purse: {form.wallet?.goldGears ?? 0} GG</p>
                </div>
                <button type="button" onClick={() => setShowArmorPicker(false)} className="text-[var(--parchment-dim)] hover:text-white text-lg">&times;</button>
              </div>

              {/* Search Bar */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search armor or shields by name, AC, or type (e.g. plate, leather, shield)..."
                  value={armorSearchTerm}
                  onChange={(e) => setArmorSearchTerm(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] pl-9 pr-8 py-2 rounded focus:border-[var(--gold)] focus:outline-none"
                  autoFocus
                />
                {armorSearchTerm && (
                  <button type="button" onClick={() => setArmorSearchTerm('')} className="absolute right-2.5 top-2 text-[var(--parchment-dim)] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2 overflow-y-auto max-h-[60vh] pr-1">
                {itemsData
                  .filter((item: GearItem) => (item.category === 'Armor' || item.category === 'Shield') &&
                    (item.name.toLowerCase().includes(armorSearchTerm.toLowerCase()) || item.desc.toLowerCase().includes(armorSearchTerm.toLowerCase()))
                  )
                  .map((arm: GearItem) => {
                    const isOwned = (form.inventory || []).some(item => item.toLowerCase() === arm.name.toLowerCase());
                    const armorCost = arm.costGold || (arm.category === 'Shield' ? 10 : 25);
                    const currentGold = form.wallet?.goldGears ?? 0;
                    const canAfford = isOwned || currentGold >= armorCost;

                    return (
                      <div
                        key={arm.id}
                        onClick={() => {
                          if (!isOwned && currentGold < armorCost) {
                            showToast(`⚠️ Insufficient Gold Gears! ${arm.name} costs ${armorCost} GG (You have ${currentGold} GG). Forge it in the Workshop or earn coin!`);
                            return;
                          }

                          let nextGold = currentGold;
                          let nextLedger = form.ledger || [];
                          let nextInventory = form.inventory || [];

                          if (!isOwned) {
                            nextGold = currentGold - armorCost;
                            const newTx: LedgerTransaction = {
                              id: `tx_buy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                              currency: 'goldGears',
                              amount: armorCost,
                              direction: 'spend',
                              note: `Purchased ${arm.name} from Armory`,
                              date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                            };
                            nextLedger = [newTx, ...nextLedger];
                            nextInventory = [...nextInventory, arm.name];
                          }

                          const newEquippedArmor: EquippedArmor = {
                            name: arm.name,
                            armorType: arm.armorType || (arm.category === 'Shield' ? 'Shield' : 'Medium'),
                            baseAc: arm.baseAc || 12,
                            ...(arm.dexCap !== undefined ? { dexCap: arm.dexCap } : {}),
                            ...(arm.minStr !== undefined ? { minStr: arm.minStr } : {}),
                            stealthDisadvantage: arm.stealthDisadvantage || false,
                            speedPenalty: arm.speedPenalty || 0,
                            weightLbs: arm.weightLbs || 10,
                            description: arm.desc,
                          };
                          saveAndSetForm(p => {
                            const existingArmor = p.equippedArmor || [];
                            const isShield = newEquippedArmor.armorType === 'Shield';
                            const filtered = existingArmor.filter(a => isShield ? a.armorType !== 'Shield' : a.armorType === 'Shield');
                            return {
                              ...p,
                              inventory: nextInventory,
                              wallet: {
                                ...p.wallet,
                                goldGears: nextGold,
                              },
                              ledger: nextLedger,
                              equippedArmor: [...filtered, newEquippedArmor],
                            };
                          });
                          showToast(isOwned ? `Equipped ${arm.name}!` : `⚙️ Purchased & equipped ${arm.name} for ${armorCost} GG! (${nextGold} GG remaining)`);
                          setShowArmorPicker(false);
                        }}
                        className="p-3 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg text-xs cursor-pointer flex justify-between items-start gap-3 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-[var(--parchment)] flex items-center gap-2">
                            <span>{arm.name}</span>
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[var(--gold)]/20 text-[var(--gold-bright)]">
                              {arm.armorType || arm.category} &middot; Base AC: {arm.baseAc}
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--parchment-dim)] font-mono">
                            Weight: {arm.weightLbs} lbs {arm.dexCap !== undefined ? `&middot; Max Dex: +${arm.dexCap}` : ''} {arm.minStr ? `&middot; Min STR: ${arm.minStr}` : ''}
                          </div>
                          <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                            {arm.desc}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="font-mono text-xs font-bold text-amber-400">
                            {isOwned ? 'Owned in Pack' : `💰 ${armorCost} GP`}
                          </span>
                          <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded border transition-colors ${
                            isOwned
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              : canAfford
                              ? 'bg-[var(--gold)]/15 border-[var(--gold)]/40 text-[var(--gold-bright)]'
                              : 'bg-rose-950/40 border-rose-800 text-rose-300'
                          }`}>
                            {isOwned ? 'Equip ✓' : canAfford ? `Buy & Equip (${armorCost}g)` : `Need ${armorCost}g`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Potion Picker Popup */}
        {showPotionPicker && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 overflow-y-auto min-h-screen">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-5 rounded-xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl my-auto">
              <div className="flex justify-between items-center mb-3 border-b border-[var(--line)] pb-2">
                <div>
                  <h3 className="font-display text-base text-[var(--gold-bright)] flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-[var(--gold)]" />
                    <span>Select Potion to Add ({potionsData.filter(p => p.name.toLowerCase().includes(potionSearchTerm.toLowerCase()) || p.effect.toLowerCase().includes(potionSearchTerm.toLowerCase()) || p.desc.toLowerCase().includes(potionSearchTerm.toLowerCase())).length} Available)</span>
                  </h3>
                  <p className="text-[10px] text-[var(--parchment-dim)]">Browse alchemy potions, elixirs, and draughts</p>
                </div>
                <button type="button" onClick={() => setShowPotionPicker(false)} className="text-[var(--parchment-dim)] hover:text-white text-lg">&times;</button>
              </div>

              {/* Search Bar */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search potions by name, healing effect, rarity (e.g. healing, mana, phoenix, speed)..."
                  value={potionSearchTerm}
                  onChange={(e) => setPotionSearchTerm(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] pl-9 pr-8 py-2 rounded focus:border-[var(--gold)] focus:outline-none"
                  autoFocus
                />
                {potionSearchTerm && (
                  <button type="button" onClick={() => setPotionSearchTerm('')} className="absolute right-2.5 top-2 text-[var(--parchment-dim)] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2 overflow-y-auto max-h-[60vh] pr-1">
                {potionsData
                  .filter(p =>
                    p.name.toLowerCase().includes(potionSearchTerm.toLowerCase()) ||
                    p.effect.toLowerCase().includes(potionSearchTerm.toLowerCase()) ||
                    p.desc.toLowerCase().includes(potionSearchTerm.toLowerCase())
                  )
                  .map((pot) => {
                    const potionCost = 8;
                    const currentGold = form.wallet?.goldGears ?? 0;
                    const canAfford = currentGold >= potionCost;

                    return (
                      <div
                        key={pot.id}
                        onClick={() => {
                          if (currentGold < potionCost) {
                            showToast(`⚠️ Insufficient Gold Gears! ${pot.name} costs ${potionCost} GG (You have ${currentGold} GG). Brew it in the Alchemy Workshop or earn coin!`);
                            return;
                          }

                          const nextGold = currentGold - potionCost;
                          const newTx: LedgerTransaction = {
                            id: `tx_buy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                            currency: 'goldGears',
                            amount: potionCost,
                            direction: 'spend',
                            note: `Purchased ${pot.name} from Apothecary`,
                            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                          };

                          saveAndSetForm(p => ({
                            ...p,
                            inventory: [...(p.inventory || []), pot.name],
                            wallet: {
                              ...p.wallet,
                              goldGears: nextGold,
                            },
                            ledger: [newTx, ...(p.ledger || [])],
                          }));
                          showToast(`🧪 Purchased ${pot.name} for ${potionCost} GG! (${nextGold} GG remaining)`);
                          setShowPotionPicker(false);
                        }}
                        className="p-3 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg text-xs cursor-pointer flex justify-between items-start gap-3 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-[var(--gold-bright)] flex items-center gap-2">
                            <span>{pot.name}</span>
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[var(--gold)]/20 border border-[var(--line)] text-[var(--parchment)]">
                              {pot.rarity} &middot; {pot.duration}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--parchment)] font-medium">
                            ✨ Effect: {pot.effect}
                          </div>
                          <p className="text-xs text-[var(--parchment-dim)] leading-relaxed italic">
                            {pot.desc}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="font-mono text-xs font-bold text-amber-400">
                            💰 {potionCost} GP
                          </span>
                          <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded border transition-colors ${
                            canAfford
                              ? 'bg-[var(--gold)]/15 border-[var(--gold)]/40 text-[var(--gold-bright)]'
                              : 'bg-rose-950/40 border-rose-800 text-rose-300'
                          }`}>
                            {canAfford ? `Buy (${potionCost}g)` : `Need ${potionCost}g`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Gear / Item Picker Popup */}
        {showItemPicker && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 overflow-y-auto min-h-screen">
            <div className="bg-[var(--bg-elev-2)] border-2 border-[var(--gold)] p-5 rounded-xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl my-auto">
              <div className="flex justify-between items-center mb-3 border-b border-[var(--line)] pb-2">
                <div>
                  <h3 className="font-display text-base text-[var(--gold-bright)] flex items-center gap-2">
                    <Package className="w-4 h-4 text-[var(--gold)]" />
                    <span>Select Adventuring Supply &amp; Outfit &middot; Purse: {form.wallet?.goldGears ?? 0} GG</span>
                  </h3>
                  <p className="text-[10px] text-[var(--parchment-dim)]">Buy gear with Gold Gears or craft supplies in the workshop</p>
                </div>
                <button type="button" onClick={() => setShowItemPicker(false)} className="text-[var(--parchment-dim)] hover:text-white text-lg">&times;</button>
              </div>

              {/* Category Filter Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2 text-xs font-mono">
                {[
                  { key: 'All', label: 'All Items' },
                  { key: 'Container', label: '🎒 Backpacks & Bags' },
                  { key: 'Clothing', label: '👕 Clothing & Attire' },
                  { key: 'Jewelry', label: '💍 Jewelry' },
                  { key: 'Tool', label: '🛠️ Tools & Needles' },
                  { key: 'Wondrous', label: '✨ Relics & Wondrous' },
                  { key: 'Other', label: '📦 Supplies' },
                ].map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setItemCategoryFilter(cat.key as any)}
                    className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap text-[11px] font-bold ${
                      itemCategoryFilter === cat.key
                        ? 'bg-[var(--gold)] text-slate-950 shadow'
                        : 'bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-[var(--parchment-dim)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search gear by name, color, style bonus, or material (e.g. boots, crimson, sapphire, cloak)..."
                  value={itemSearchTerm}
                  onChange={(e) => setItemSearchTerm(e.target.value)}
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-xs text-[var(--parchment)] pl-9 pr-8 py-2 rounded focus:border-[var(--gold)] focus:outline-none"
                  autoFocus
                />
                {itemSearchTerm && (
                  <button type="button" onClick={() => setItemSearchTerm('')} className="absolute right-2.5 top-2 text-[var(--parchment-dim)] hover:text-white text-xs">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2 overflow-y-auto max-h-[60vh] pr-1">
                {itemsData
                  .filter(i => {
                    if (i.category === 'Armor' || i.category === 'Shield') return false;
                    if (itemCategoryFilter === 'Container' && i.category !== 'Container') return false;
                    if (itemCategoryFilter === 'Clothing' && i.category !== 'Clothing') return false;
                    if (itemCategoryFilter === 'Jewelry' && i.category !== 'Jewelry') return false;
                    if (itemCategoryFilter === 'Tool' && i.category !== 'Tool') return false;
                    if (itemCategoryFilter === 'Wondrous' && i.category !== 'Wondrous') return false;
                    if (itemCategoryFilter === 'Other' && (i.category === 'Clothing' || i.category === 'Jewelry' || i.category === 'Tool' || i.category === 'Wondrous' || i.category === 'Container')) return false;

                    const term = itemSearchTerm.toLowerCase();
                    return (
                      i.name.toLowerCase().includes(term) ||
                      i.desc.toLowerCase().includes(term) ||
                      (i.subCategory && i.subCategory.toLowerCase().includes(term)) ||
                      (i.dyeColor && i.dyeColor.toLowerCase().includes(term)) ||
                      (i.material && i.material.toLowerCase().includes(term)) ||
                      (i.styleBonus && i.styleBonus.toLowerCase().includes(term)) ||
                      (i.effect && i.effect.toLowerCase().includes(term))
                    );
                  })
                  .map((item) => {
                    const itemCost = item.costGold !== undefined ? item.costGold : 5;
                    const currentGold = form.wallet?.goldGears ?? 0;
                    const canAfford = currentGold >= itemCost;

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (currentGold < itemCost) {
                            showToast(`⚠️ Insufficient Gold Gears! ${item.name} costs ${itemCost} GG (You have ${currentGold} GG). Craft it in the Workshop or earn coin!`);
                            return;
                          }

                          const nextGold = currentGold - itemCost;
                          const newTx: LedgerTransaction = {
                            id: `tx_buy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                            currency: 'goldGears',
                            amount: itemCost,
                            direction: 'spend',
                            note: `Purchased ${item.name} from Merchant`,
                            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                          };

                          saveAndSetForm(p => ({
                            ...p,
                            inventory: [...(p.inventory || []), item.name],
                            wallet: {
                              ...p.wallet,
                              goldGears: nextGold,
                            },
                            ledger: [newTx, ...(p.ledger || [])],
                          }));
                          showToast(`⚙️ Purchased ${item.name} for ${itemCost} GG! (${nextGold} GG remaining)`);
                          setShowItemPicker(false);
                        }}
                        className="p-3 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 rounded-lg text-xs cursor-pointer flex justify-between items-start gap-3 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-[var(--parchment)] flex items-center gap-2 flex-wrap">
                            <span>{item.name}</span>
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-[var(--gold)]/20 border border-[var(--line)] text-[var(--gold-bright)]">
                              {item.subCategory || item.category || 'Gear'}
                            </span>
                            {item.dyeColor && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-purple-900/40 border border-purple-500/40 text-purple-300">
                                🎨 {item.dyeColor}
                              </span>
                            )}
                            {item.material && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-slate-800 border border-slate-700 text-slate-400">
                                {item.material}
                              </span>
                            )}
                          </div>

                          {item.styleBonus && (
                            <div className="text-xs text-amber-300 font-mono">
                              ✨ Style: {item.styleBonus}
                            </div>
                          )}

                          {item.effect && !item.styleBonus && (
                            <div className="text-xs text-[var(--gold-bright)] font-mono">
                              ⚙️ Effect: {item.effect}
                            </div>
                          )}

                          <p className="text-xs text-[var(--parchment-dim)] leading-relaxed italic">
                            {item.desc}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="font-mono text-xs font-bold text-amber-400">
                            💰 {itemCost} GP
                          </span>
                          <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded border transition-colors ${
                            canAfford
                              ? 'bg-[var(--gold)]/15 border-[var(--gold)]/40 text-[var(--gold-bright)]'
                              : 'bg-rose-950/40 border-rose-800 text-rose-300'
                          }`}>
                            {canAfford ? `+ Buy (${itemCost}g)` : `Need ${itemCost}g`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Character Portrait, Titles & VFX Studio Modal */}
        <PortraitStudioModal
          character={form}
          isOpen={showPortraitStudio}
          onClose={() => setShowPortraitStudio(false)}
          onSelectPortrait={(url, customizations) => {
            saveAndSetForm(prev => ({
              ...prev,
              portrait: url,
              ...(customizations?.title !== undefined ? { title: customizations.title } : {}),
              ...(customizations?.elementalAura !== undefined ? { elementalAura: customizations.elementalAura } : {}),
              ...(customizations?.spellVfxStyle !== undefined ? { spellVfxStyle: customizations.spellVfxStyle } : {}),
            }));
          }}
          showToast={showToast}
        />

        {/* Interactive Downtime Crafting Workshop Modal */}
        <DowntimeWorkshopModal
          character={form}
          isOpen={showWorkshop}
          onClose={() => setShowWorkshop(false)}
          onUpdateCharacter={(updated) => saveAndSetForm(updated)}
          showToast={showToast}
        />

        {/* Animated Morrowind-Style Book Reader Modal */}
        {activeReadingBook && (
          <AnimatedBookReaderModal
            book={activeReadingBook}
            onClose={() => setActiveReadingBook(null)}
          />
        )}

        {/* Item Full-Art & Stats Lightbox Modal */}
        {previewGearItem && (
          <ItemArtLightboxModal
            item={previewGearItem}
            onClose={() => setPreviewGearItem(null)}
          />
        )}

        {/* Interactive Short & Long Rest Downtime Hub Modal */}
        <RestDowntimeHubModal
          isOpen={showRestHub}
          onClose={() => setShowRestHub(false)}
          focusCharacterId={form.id}
        />
      </div>
    </div>
  );
};
