import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Character, StatScores } from '../types';
import { useCampaign } from '../context/CampaignContext';
import {
  WIZARD_REGIONS,
  WIZARD_ANCESTRIES,
  WIZARD_CLASSES,
  WIZARD_KEYSTONES,
  POINT_BUY_BUDGET,
  getPointBuyCost,
  formatAbilityMod,
} from '../data/characterWizardData';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  Check,
  Compass,
  Users,
  Swords,
  Sliders,
  Shield,
  Award,
  Wand2,
  ImagePlus,
  Heart,
  Zap,
} from 'lucide-react';

interface GuidedWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (draft: Partial<Character>) => void;
}

const STEPS = [
  { id: 1, title: 'Region', subtitle: 'Origin & Synergy', icon: Compass },
  { id: 2, title: 'Ancestry', subtitle: 'Lineage & Traits', icon: Users },
  { id: 3, title: 'Class & Role', subtitle: 'Playstyle & Build', icon: Swords },
  { id: 4, title: 'Stats & Runes', subtitle: 'Attributes & Keystone', icon: Sliders },
  { id: 5, title: 'Gear & Spells', subtitle: 'Loadout & Combat Stats', icon: Shield },
  { id: 6, title: 'Review', subtitle: 'Name & Finish', icon: Award },
] as const;

const STAT_KEYS: Array<{ key: keyof StatScores; label: string; full: string }> = [
  { key: 'str', label: 'STR', full: 'Strength' },
  { key: 'dex', label: 'DEX', full: 'Dexterity' },
  { key: 'con', label: 'CON', full: 'Constitution' },
  { key: 'int', label: 'INT', full: 'Intelligence' },
  { key: 'wis', label: 'WIS', full: 'Wisdom' },
  { key: 'cha', label: 'CHA', full: 'Charisma' },
];

function compressPortrait(file: File, maxSize = 300, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error.'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const GuidedWizardModal: React.FC<GuidedWizardProps> = ({ isOpen, onClose, onComplete }) => {
  const { triggerBurst, showToast } = useCampaign();

  const [step, setStep] = useState<number>(1);
  const [regionId, setRegionId] = useState<string>(WIZARD_REGIONS[0].id);
  const [ancestryId, setAncestryId] = useState<string>(WIZARD_ANCESTRIES[0].id);
  const [classId, setClassId] = useState<string>(WIZARD_CLASSES[0].id);
  const [recommendedBuild, setRecommendedBuild] = useState<boolean>(true);
  const [customStats, setCustomStats] = useState<StatScores>({
    str: 14,
    dex: 10,
    con: 15,
    int: 8,
    wis: 13,
    cha: 12,
  });
  const [keystoneId, setKeystoneId] = useState<string>(WIZARD_CLASSES[0].recommendedKeystone);
  const [weaponIdx, setWeaponIdx] = useState<number>(0);
  const [armorIdx, setArmorIdx] = useState<number>(0);
  const [selectedSpells, setSelectedSpells] = useState<string[]>(WIZARD_CLASSES[0].starterSpells);

  const [characterName, setCharacterName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [motto, setMotto] = useState('');
  const [customBackstory, setCustomBackstory] = useState('');
  const [portrait, setPortrait] = useState<string | undefined>(undefined);
  const portraitRef = useRef<HTMLInputElement>(null);

  const selectedRegion = useMemo(
    () => WIZARD_REGIONS.find((r) => r.id === regionId) || WIZARD_REGIONS[0],
    [regionId]
  );
  const selectedAncestry = useMemo(
    () => WIZARD_ANCESTRIES.find((a) => a.id === ancestryId) || WIZARD_ANCESTRIES[0],
    [ancestryId]
  );
  const selectedClass = useMemo(
    () => WIZARD_CLASSES.find((c) => c.id === classId) || WIZARD_CLASSES[0],
    [classId]
  );
  const selectedKeystone = useMemo(
    () => WIZARD_KEYSTONES.find((k) => k.id === keystoneId) || WIZARD_KEYSTONES[0],
    [keystoneId]
  );

  const handleSelectClass = (nextClassId: string) => {
    const cls = WIZARD_CLASSES.find((c) => c.id === nextClassId) || WIZARD_CLASSES[0];
    setClassId(nextClassId);
    setWeaponIdx(0);
    setArmorIdx(0);
    setSelectedSpells(cls.starterSpells);
    if (recommendedBuild) {
      setCustomStats({ ...cls.recommendedBaseStats });
      setKeystoneId(cls.recommendedKeystone);
    }
  };

  const handleToggleRecommended = (nextVal: boolean) => {
    setRecommendedBuild(nextVal);
    if (nextVal) {
      setCustomStats({ ...selectedClass.recommendedBaseStats });
      setKeystoneId(selectedClass.recommendedKeystone);
      setWeaponIdx(0);
      setArmorIdx(0);
      setSelectedSpells(selectedClass.starterSpells);
      showToast(`Applied Recommended ${selectedClass.roleLabel} Build`);
    }
  };

  const baseStats: StatScores = recommendedBuild ? selectedClass.recommendedBaseStats : customStats;

  const finalStats: StatScores = useMemo(() => {
    const out: StatScores = { ...baseStats };
    STAT_KEYS.forEach(({ key }) => {
      out[key] =
        baseStats[key] +
        (selectedRegion.statBonuses[key] || 0) +
        (selectedAncestry.statBonuses[key] || 0);
    });
    return out;
  }, [baseStats, selectedRegion, selectedAncestry]);

  const pointsSpent = useMemo(
    () => STAT_KEYS.reduce((acc, s) => acc + getPointBuyCost(customStats[s.key]), 0),
    [customStats]
  );
  const pointsRemaining = POINT_BUY_BUDGET - pointsSpent;

  const activeWeapon = selectedClass.starterWeapons[weaponIdx] || selectedClass.starterWeapons[0];
  const activeArmor = selectedClass.starterArmors[armorIdx] || selectedClass.starterArmors[0];

  const derived = useMemo(() => {
    const conMod = Math.floor((finalStats.con - 10) / 2);
    const dexMod = Math.floor((finalStats.dex - 10) / 2);
    const intMod = Math.floor((finalStats.int - 10) / 2);
    const wisMod = Math.floor((finalStats.wis - 10) / 2);

    const ancestryHpBonus = selectedAncestry.id === 'iceborn' ? 2 : 0;
    const ancestryAcBonus = selectedAncestry.id === 'minotaur' ? 1 : 0;
    const regionMrBonus = selectedRegion.id === 'demacia' || selectedRegion.id === 'targon' ? 2 : 0;
    const regionManaBonus = selectedRegion.id === 'ixtal' ? 2 : 0;
    const regionInitBonus = selectedRegion.id === 'ionia' ? 1 : 0;
    const regionGoldBonus = selectedRegion.id === 'bilgewater' ? 20 : 0;

    const maxHp = Math.max(6, selectedClass.baseHp + conMod + ancestryHpBonus + (selectedKeystone.bonusHp || 0));
    const dexAcCap = activeArmor.category === 'Heavy' ? 0 : activeArmor.category === 'Medium' ? Math.min(2, dexMod) : dexMod;
    const ac = 10 + activeArmor.acBonus + dexAcCap + ancestryAcBonus + (selectedKeystone.bonusAc || 0);
    const magicResist = selectedClass.baseMr + activeArmor.mrBonus + Math.max(0, wisMod) + regionMrBonus + (selectedKeystone.bonusMr || 0);
    const initiative = dexMod + regionInitBonus + (selectedKeystone.bonusInit || 0);
    const maxMana = Math.max(
      4,
      selectedClass.baseMana + Math.max(intMod, wisMod) + regionManaBonus + (selectedKeystone.bonusMana || 0)
    );
    const startingGold = 30 + regionGoldBonus + (selectedKeystone.bonusGold || 0);

    return { maxHp, ac, magicResist, initiative, maxMana, startingGold };
  }, [finalStats, selectedClass, selectedAncestry, selectedRegion, selectedKeystone, activeArmor]);

  const generatedBackstory = useMemo(() => {
    return `Born in ${selectedRegion.name} (${selectedRegion.subtitle}), this ${selectedAncestry.name} trained as a ${selectedClass.roleLabel} (${selectedClass.className}). Guided by the ${selectedKeystone.path} Keystone (${selectedKeystone.name}) and carrying ${activeWeapon.name}, they embody ${selectedRegion.synergyName} as they venture across Runeterra.`;
  }, [selectedRegion, selectedAncestry, selectedClass, selectedKeystone, activeWeapon]);

  if (!isOpen) return null;

  const adjustStat = (key: keyof StatScores, delta: number) => {
    if (recommendedBuild) setRecommendedBuild(false);
    const curr = customStats[key];
    const next = curr + delta;
    if (next < 8 || next > 15) return;
    const nextCost = getPointBuyCost(next) - getPointBuyCost(curr);
    if (nextCost > pointsRemaining) return;
    setCustomStats((prev) => ({ ...prev, [key]: next }));
  };

  const handlePortraitSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const dataUrl = await compressPortrait(file);
      setPortrait(dataUrl);
      showToast('Champion portrait ready.');
    } catch {
      showToast('Failed to process portrait image.');
    }
  };

  const handleFinish = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 16, spread: 50, colors: ['#0ac8b9', '#c89b3c', '#f0e6d2'] });
    const finalBio = customBackstory.trim() || generatedBackstory;
    const finalMotto = motto.trim() || `${selectedRegion.synergyName}: forged in ${selectedRegion.name}.`;

    onComplete({
      name: characterName.trim() || `${selectedAncestry.name} ${selectedClass.roleLabel.split('/')[0].trim()}`,
      player: playerName.trim(),
      race: selectedAncestry.name,
      className: selectedClass.className,
      level: 1,
      currentLocationId: selectedRegion.locationId,
      portrait,
      motto: finalMotto,
      backstory: finalBio,
      notes: `Region: ${selectedRegion.name} (${selectedRegion.synergyName}: ${selectedRegion.synergyBonus})\nRune Keystone: ${selectedKeystone.path} — ${selectedKeystone.name} (${selectedKeystone.perk})\nMagic Resist: ${derived.magicResist} | Initiative: ${derived.initiative >= 0 ? '+' : ''}${derived.initiative}\nAncestry Traits: ${selectedAncestry.traits.join('; ')}`,
      stats: finalStats,
      hp: derived.maxHp,
      maxHp: derived.maxHp,
      ac: derived.ac,
      mana: derived.maxMana,
      maxMana: derived.maxMana,
      knownSpells: selectedSpells,
      equippedWeapons: [
        {
          name: activeWeapon.name,
          category: selectedClass.roleLabel,
          damageDice: activeWeapon.damageDice,
          damageType: activeWeapon.damageType,
          keyAbility: activeWeapon.keyAbility,
          properties: activeWeapon.properties,
          proficient: true,
        },
      ],
      equippedArmor: [
        {
          name: activeArmor.name,
          armorType: activeArmor.category === 'Arcane' ? 'Light' : activeArmor.category,
          baseAc: 10 + activeArmor.acBonus,
          dexCap: activeArmor.category === 'Heavy' ? 0 : activeArmor.category === 'Medium' ? 2 : null,
          description: `${activeArmor.note} (+${activeArmor.mrBonus} Magic Resist)`,
        },
      ],
      inventory: [...selectedClass.starterItems, `${selectedRegion.name} Wayfinder Seal`],
      wallet: {
        goldGears: derived.startingGold,
        silverSerpents: 10,
        bronzeCogs: 0,
        hexCrystals: 0,
        noxianMarks: 0,
      },
    });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[85] bg-[#010a13]/88 backdrop-blur-sm overflow-y-auto p-2 sm:p-5 flex justify-center items-start min-h-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-modal-title"
    >
      <div className="hextech-panel max-w-5xl w-full my-2 sm:my-4 overflow-hidden shadow-[0_0_60px_rgba(1,10,19,0.95)] flex flex-col">
        {/* Top Hextech Wizard Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#785a28]/60 bg-gradient-to-r from-[#091428] via-[#0e2240] to-[#091428] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 hextech-chamfer bg-[#010a13] border border-[#0ac8b9]/70 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#0ac8b9]" />
            </div>
            <div className="min-w-0">
              <h2 id="wizard-modal-title" className="font-display font-bold text-lg sm:text-xl text-[#f0e6d2] tracking-wide truncate">
                Runeterra Champion Creator
              </h2>
              <p className="text-xs text-[#a0b0c8] truncate">
                Step {step} of 6 · Build a lore-accurate hero ready for tabletop play
              </p>
            </div>
          </div>

          <button
            id="wizard-close-btn"
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] text-[#a0b0c8] hover:text-white transition-colors cursor-pointer"
            aria-label="Close Champion Creator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive 6-Step Progress Stepper */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#010a13]/95 border-b border-[#1e3550] overflow-x-auto no-scrollbar">
          <div className="flex items-center justify-between gap-1.5 min-w-[600px]">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isCurrent = step === s.id;
              const isDone = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`flex-1 px-2.5 py-2 rounded border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[#091428] border-[#0ac8b9] shadow-[0_0_12px_rgba(10,200,185,0.2)]'
                      : isDone
                      ? 'bg-[#091428]/50 border-[#785a28]/60 hover:border-[#c89b3c]'
                      : 'bg-transparent border-[#1e3550]/60 hover:border-[#1e3550]'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded flex items-center justify-center shrink-0 text-[11px] font-mono font-bold ${
                      isCurrent
                        ? 'bg-[#0ac8b9] text-[#010a13]'
                        : isDone
                        ? 'bg-[#c89b3c] text-[#010a13]'
                        : 'bg-[#091428] text-[#a0b0c8] border border-[#1e3550]'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold truncate ${isCurrent ? 'text-[#0ac8b9]' : 'text-[#f0e6d2]'}`}>
                      {s.title}
                    </div>
                    <div className="text-[10px] text-[#8a9cb5] truncate">{s.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Step Body */}
        <div className="p-4 sm:p-6 max-h-[65vh] overflow-y-auto space-y-5">
          {/* STEP 1: REGION / ORIGIN */}
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                    Step 1 · Choose Your Region &amp; Origin
                  </h3>
                  <p className="text-xs text-[#a0b0c8]">
                    Your homeland determines your starting location on the map, regional synergy perk, and +2 total ability points.
                  </p>
                </div>
                <span className="text-xs font-mono text-[#0ac8b9]">
                  Selected: {selectedRegion.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {WIZARD_REGIONS.map((reg) => {
                  const active = reg.id === regionId;
                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={(e) => {
                        triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24 });
                        setRegionId(reg.id);
                      }}
                      className={`p-3.5 rounded text-left border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.2)]'
                          : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70 hover:bg-[#0d1d36]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className={`font-display font-bold text-sm ${active ? 'text-[#0ac8b9]' : 'text-[#f0e6d2]'}`}>
                            {reg.name}
                          </span>
                          <span className={`text-[10px] font-mono ${reg.accent}`}>{reg.subtitle}</span>
                        </div>
                        <p className="text-[11px] text-[#a0b0c8] leading-relaxed mt-1.5">{reg.lore}</p>
                      </div>
                      <div className="pt-2 border-t border-[#1e3550]/70 text-[11px]">
                        <span className="font-semibold text-[#c89b3c]">{reg.synergyName}: </span>
                        <span className="text-[#f0e6d2]/85">{reg.synergyBonus}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: ANCESTRY */}
          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                    Step 2 · Choose Your Ancestry
                  </h3>
                  <p className="text-xs text-[#a0b0c8]">
                    Select your Runeterran heritage for balanced stat boosts, speed, and signature racial traits.
                  </p>
                </div>
                <span className="text-xs font-mono text-[#0ac8b9]">
                  Selected: {selectedAncestry.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {WIZARD_ANCESTRIES.map((anc) => {
                  const active = anc.id === ancestryId;
                  const bonusText = Object.entries(anc.statBonuses)
                    .map(([k, v]) => `+${v} ${k.toUpperCase()}`)
                    .join(', ');
                  return (
                    <button
                      key={anc.id}
                      type="button"
                      onClick={(e) => {
                        triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24 });
                        setAncestryId(anc.id);
                      }}
                      className={`p-3.5 rounded text-left border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.2)]'
                          : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70 hover:bg-[#0d1d36]'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className={`font-display font-bold text-sm ${active ? 'text-[#0ac8b9]' : 'text-[#f0e6d2]'}`}>
                            {anc.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#c89b3c] tabular-nums">
                            {bonusText}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#a0b0c8] mt-1 leading-relaxed">{anc.tagline}</p>
                        <div className="text-[10px] font-mono text-[#8a9cb5] mt-1.5">
                          Size: {anc.size} · Speed: {anc.speed}
                        </div>
                      </div>
                      <ul className="pt-2 border-t border-[#1e3550]/70 space-y-1 text-[11px] text-[#f0e6d2]/85">
                        {anc.traits.map((tr, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-[#0ac8b9]" aria-hidden="true">›</span>
                            <span>{tr}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: CLASS & ROLE */}
          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                    Step 3 · Choose Your League Role &amp; Class
                  </h3>
                  <p className="text-xs text-[#a0b0c8]">
                    Pick how you fight in a party. Beginners can keep Recommended Build enabled for an instant balanced setup.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleRecommended(!recommendedBuild)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold border flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    recommendedBuild
                      ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9] shadow-[0_0_12px_rgba(10,200,185,0.2)]'
                      : 'bg-[#010a13] border-[#785a28]/70 text-[#a0b0c8] hover:text-white'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Recommended Build: {recommendedBuild ? 'ON' : 'Custom'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {WIZARD_CLASSES.map((cls) => {
                  const active = cls.id === classId;
                  const diffColor =
                    cls.difficulty === 'Beginner'
                      ? 'text-emerald-400'
                      : cls.difficulty === 'Moderate'
                      ? 'text-[#c89b3c]'
                      : 'text-violet-300';
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={(e) => {
                        triggerBurst(e.clientX, e.clientY, { count: 6, spread: 24 });
                        handleSelectClass(cls.id);
                      }}
                      className={`p-4 rounded text-left border transition-all cursor-pointer space-y-2 ${
                        active
                          ? 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_16px_rgba(10,200,185,0.2)]'
                          : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70 hover:bg-[#0d1d36]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className={`font-display font-bold text-base ${active ? 'text-[#0ac8b9]' : 'text-[#f0e6d2]'}`}>
                            {cls.roleLabel}
                          </div>
                          <div className="text-xs text-[#c89b3c] font-medium">{cls.className}</div>
                        </div>
                        <div className="text-right font-mono text-[11px] shrink-0">
                          <div className={`font-semibold ${diffColor}`}>{cls.difficulty}</div>
                          <div className="text-[#8a9cb5] tabular-nums">Hit Die d{cls.hitDie}</div>
                        </div>
                      </div>
                      <p className="text-xs text-[#a0b0c8] leading-relaxed">{cls.playstyle}</p>
                      <div className="pt-2 border-t border-[#1e3550]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="text-[#f0e6d2]/85">
                          Primary: <strong className="text-[#0ac8b9] uppercase">{cls.primaryStats.join(' / ')}</strong>
                        </span>
                        <span className="text-[#8a9cb5] tabular-nums">
                          Base HP {cls.baseHp} · Mana {cls.baseMana}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: STATS & RUNES */}
          {step === 4 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                    Step 4 · Ability Scores &amp; Runeterra Keystone
                  </h3>
                  <p className="text-xs text-[#a0b0c8]">
                    Your {selectedRegion.name} and {selectedAncestry.name} bonuses are applied automatically below.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleRecommended(!recommendedBuild)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      recommendedBuild
                        ? 'bg-[#0f223d] border-[#0ac8b9] text-[#0ac8b9]'
                        : 'bg-[#010a13] border-[#785a28] text-[#f0e6d2]'
                    }`}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{recommendedBuild ? 'Using Recommended Array' : 'Use Recommended Build'}</span>
                  </button>
                  {!recommendedBuild && (
                    <span className="px-2.5 py-1.5 rounded bg-[#010a13] border border-[#c89b3c]/60 text-xs font-mono tabular-nums text-[#c89b3c]">
                      Points Left: {pointsRemaining}/{POINT_BUY_BUDGET}
                    </span>
                  )}
                </div>
              </div>

              {/* 6 Ability Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {STAT_KEYS.map(({ key, label, full }) => {
                  const base = baseStats[key];
                  const regBonus = selectedRegion.statBonuses[key] || 0;
                  const ancBonus = selectedAncestry.statBonuses[key] || 0;
                  const total = finalStats[key];
                  const isPrimary = selectedClass.primaryStats.includes(key);

                  return (
                    <div
                      key={key}
                      className={`p-3 rounded border text-center space-y-1.5 ${
                        isPrimary
                          ? 'bg-[#0f223d] border-[#0ac8b9]/70'
                          : 'bg-[#091428]/90 border-[#1e3550]'
                      }`}
                    >
                      <div className="text-[11px] font-mono font-bold text-[#c89b3c]">
                        {label} {isPrimary && <span className="text-[#0ac8b9]">★</span>}
                      </div>
                      <div className="text-[10px] text-[#8a9cb5]">{full}</div>
                      <div className="text-2xl font-mono font-bold tabular-nums text-[#f0e6d2]">
                        {total}
                      </div>
                      <div className="text-xs font-mono font-semibold tabular-nums text-[#0ac8b9]">
                        Mod {formatAbilityMod(total)}
                      </div>
                      <div className="text-[10px] font-mono text-[#8a9cb5] tabular-nums">
                        Base {base}
                        {regBonus + ancBonus > 0 ? ` +${regBonus + ancBonus}` : ''}
                      </div>
                      <div className="flex items-center justify-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => adjustStat(key, -1)}
                          disabled={base <= 8}
                          className="w-7 h-6 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#c89b3c] disabled:opacity-30 text-xs font-bold text-[#f0e6d2] cursor-pointer"
                          aria-label={`Decrease ${full}`}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStat(key, 1)}
                          disabled={base >= 15 || (!recommendedBuild && getPointBuyCost(base + 1) - getPointBuyCost(base) > pointsRemaining)}
                          className="w-7 h-6 rounded bg-[#010a13] border border-[#1e3550] hover:border-[#0ac8b9] disabled:opacity-30 text-xs font-bold text-[#f0e6d2] cursor-pointer"
                          aria-label={`Increase ${full}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Runeterra Rune Keystones */}
              <div className="space-y-2.5 pt-2 border-t border-[#785a28]/40">
                <div>
                  <h4 className="font-display text-sm font-bold text-[#c89b3c]">
                    Select Runeterra Rune Keystone
                  </h4>
                  <p className="text-xs text-[#a0b0c8]">
                    Choose a League-inspired Rune Path for a signature passive bonus.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {WIZARD_KEYSTONES.map((ks) => {
                    const active = ks.id === keystoneId;
                    const isRec = ks.id === selectedClass.recommendedKeystone;
                    return (
                      <button
                        key={ks.id}
                        type="button"
                        onClick={() => setKeystoneId(ks.id)}
                        className={`p-3 rounded border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                          active
                            ? 'bg-[#0f223d] border-[#0ac8b9] shadow-[0_0_12px_rgba(10,200,185,0.2)]'
                            : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-[10px] font-mono uppercase font-bold ${ks.color}`}>
                              {ks.path}
                            </span>
                            {isRec && (
                              <span className="text-[9px] font-mono text-[#0ac8b9]">Best Fit</span>
                            )}
                          </div>
                          <div className="font-display font-bold text-xs text-[#f0e6d2] mt-0.5">
                            {ks.name}
                          </div>
                          <p className="text-[11px] text-[#a0b0c8] mt-1 leading-snug">{ks.summary}</p>
                        </div>
                        <div className="text-[10px] font-mono text-[#c89b3c] pt-1.5 border-t border-[#1e3550]/60">
                          {ks.perk}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: STARTING ABILITIES & LEAGUE GEAR */}
          {step === 5 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                  Step 5 · Starting League Gear &amp; Calculated Combat Stats
                </h3>
                <p className="text-xs text-[#a0b0c8]">
                  All combat numbers are automatically calculated from your Region, Ancestry, Class, Stats, Rune Keystone, and Armor.
                </p>
              </div>

              {/* Live Auto-Calculated Combat Stat Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3.5 rounded bg-[#010a13] border border-[#c89b3c]/60">
                <div className="text-center">
                  <div className="text-[10px] font-mono uppercase text-[#a0b0c8] flex items-center justify-center gap-1">
                    <Heart className="w-3 h-3 text-red-400" /> Max HP
                  </div>
                  <div className="text-xl font-mono font-bold tabular-nums text-red-300 mt-0.5">
                    {derived.maxHp}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-mono uppercase text-[#a0b0c8] flex items-center justify-center gap-1">
                    <Shield className="w-3 h-3 text-[#c89b3c]" /> Armor (AC)
                  </div>
                  <div className="text-xl font-mono font-bold tabular-nums text-[#c89b3c] mt-0.5">
                    {derived.ac}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-mono uppercase text-[#a0b0c8]">Magic Resist</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-[#0ac8b9] mt-0.5">
                    {derived.magicResist}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] font-mono uppercase text-[#a0b0c8] flex items-center justify-center gap-1">
                    <Zap className="w-3 h-3 text-sky-400" /> Max Mana
                  </div>
                  <div className="text-xl font-mono font-bold tabular-nums text-sky-300 mt-0.5">
                    {derived.maxMana}
                  </div>
                </div>
                <div className="text-center col-span-2 sm:col-span-1">
                  <div className="text-[10px] font-mono uppercase text-[#a0b0c8]">Initiative</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-[#f0e6d2] mt-0.5">
                    {derived.initiative >= 0 ? `+${derived.initiative}` : derived.initiative}
                  </div>
                </div>
              </div>

              {/* Weapon & Armor Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#c89b3c]">Starting Weapon</h4>
                  {selectedClass.starterWeapons.map((w, idx) => {
                    const active = weaponIdx === idx;
                    return (
                      <button
                        key={w.name}
                        type="button"
                        onClick={() => setWeaponIdx(idx)}
                        className={`w-full p-3 rounded border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0f223d] border-[#0ac8b9]'
                            : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-sm text-[#f0e6d2]">{w.name}</span>
                          <span className="text-xs font-mono text-[#0ac8b9] tabular-nums">
                            {w.damageDice} {w.damageType}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#c89b3c] mt-0.5">{w.properties}</div>
                        <p className="text-xs text-[#a0b0c8] mt-1">{w.note}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#c89b3c]">Starting Armor</h4>
                  {selectedClass.starterArmors.map((a, idx) => {
                    const active = armorIdx === idx;
                    return (
                      <button
                        key={a.name}
                        type="button"
                        onClick={() => setArmorIdx(idx)}
                        className={`w-full p-3 rounded border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0f223d] border-[#0ac8b9]'
                            : 'bg-[#091428]/80 border-[#1e3550] hover:border-[#c89b3c]/70'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-sm text-[#f0e6d2]">{a.name}</span>
                          <span className="text-xs font-mono text-[#c89b3c] tabular-nums">
                            +{a.acBonus} AC · +{a.mrBonus} MR
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#0ac8b9] mt-0.5">{a.category} Armor</div>
                        <p className="text-xs text-[#a0b0c8] mt-1">{a.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Included Starting Abilities & Kit */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#785a28]/40">
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-[#c89b3c] mb-1.5">
                    Starting Signature Abilities
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSpells.map((sp) => (
                      <span
                        key={sp}
                        className="px-2.5 py-1 rounded bg-[#091428] border border-[#0ac8b9]/50 text-xs text-[#f0e6d2]"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-[#c89b3c] mb-1.5">
                    Starting League Supplies &amp; Coin
                  </h4>
                  <p className="text-xs text-[#a0b0c8] leading-relaxed">
                    {selectedClass.starterItems.join(' · ')} ·{' '}
                    <strong className="text-[#c89b3c] font-mono tabular-nums">
                      {derived.startingGold} Gold Gears
                    </strong>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW & FINISH */}
          {step === 6 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h3 className="font-display text-lg font-bold text-[#f0e6d2]">
                  Step 6 · Name Your Champion &amp; Lock In
                </h3>
                <p className="text-xs text-[#a0b0c8]">
                  Give your champion a name, player tag, and optional portrait — then save directly to your party roster.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Identity Form */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      ref={portraitRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePortraitSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => portraitRef.current?.click()}
                      className="w-16 h-16 rounded-lg bg-[#010a13] border-2 border-[#c89b3c]/70 hover:border-[#0ac8b9] overflow-hidden flex flex-col items-center justify-center shrink-0 cursor-pointer transition-colors"
                      title="Upload optional champion portrait"
                    >
                      {portrait ? (
                        <img src={portrait} alt="Champion Portrait" className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <ImagePlus className="w-5 h-5 text-[#0ac8b9]" />
                          <span className="text-[9px] text-[#a0b0c8] mt-0.5">Portrait</span>
                        </>
                      )}
                    </button>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">
                          Champion Name
                        </label>
                        <input
                          id="wiz-char-name"
                          type="text"
                          value={characterName}
                          onChange={(e) => setCharacterName(e.target.value)}
                          placeholder="e.g. Kaelen of Piltover"
                          className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-sm text-[#f0e6d2] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">
                          Player Name
                        </label>
                        <input
                          type="text"
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          placeholder="Your name (optional)"
                          className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-sm text-[#f0e6d2] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">
                      Personal Motto or Battle Cry
                    </label>
                    <input
                      type="text"
                      value={motto}
                      onChange={(e) => setMotto(e.target.value)}
                      placeholder="e.g. Progress demands courage."
                      className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-sm text-[#f0e6d2] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#c89b3c] mb-1">
                      Backstory (Auto-drafted — edit freely)
                    </label>
                    <textarea
                      id="wiz-custom-goal"
                      value={customBackstory}
                      onChange={(e) => setCustomBackstory(e.target.value)}
                      placeholder={generatedBackstory}
                      className="w-full bg-[#010a13] border border-[#1e3550] focus:border-[#0ac8b9] rounded px-3 py-2 text-xs text-[#f0e6d2] min-h-[88px] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Champion Lock-In Preview Card */}
                <div className="lg:col-span-5 p-4 rounded bg-[#010a13] border-2 border-[#c89b3c]/70 space-y-3">
                  <div className="border-b border-[#785a28]/40 pb-2.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#0ac8b9]">
                      Champion Ready · Level 1
                    </div>
                    <div className="font-display font-bold text-lg text-[#f0e6d2] truncate">
                      {characterName.trim() || `${selectedAncestry.name} ${selectedClass.roleLabel.split('/')[0].trim()}`}
                    </div>
                    <div className="text-xs text-[#c89b3c]">
                      {selectedRegion.name} · {selectedAncestry.name} · {selectedClass.className}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center font-mono">
                    <div className="p-1.5 rounded bg-[#091428] border border-[#1e3550]">
                      <div className="text-[9px] text-[#a0b0c8]">HP</div>
                      <div className="text-sm font-bold tabular-nums text-red-300">{derived.maxHp}</div>
                    </div>
                    <div className="p-1.5 rounded bg-[#091428] border border-[#1e3550]">
                      <div className="text-[9px] text-[#a0b0c8]">AC</div>
                      <div className="text-sm font-bold tabular-nums text-[#c89b3c]">{derived.ac}</div>
                    </div>
                    <div className="p-1.5 rounded bg-[#091428] border border-[#1e3550]">
                      <div className="text-[9px] text-[#a0b0c8]">MR</div>
                      <div className="text-sm font-bold tabular-nums text-[#0ac8b9]">{derived.magicResist}</div>
                    </div>
                    <div className="p-1.5 rounded bg-[#091428] border border-[#1e3550]">
                      <div className="text-[9px] text-[#a0b0c8]">MANA</div>
                      <div className="text-sm font-bold tabular-nums text-sky-300">{derived.maxMana}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-6 gap-1 text-center font-mono text-[11px] bg-[#091428] p-2 rounded border border-[#1e3550] tabular-nums">
                    {STAT_KEYS.map(({ key, label }) => (
                      <div key={key}>
                        <div className="text-[9px] text-[#8a9cb5]">{label}</div>
                        <div className="font-bold text-[#f0e6d2]">{finalStats[key]}</div>
                        <div className="text-[9px] text-[#0ac8b9]">{formatAbilityMod(finalStats[key])}</div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] text-[#a0b0c8] space-y-1">
                    <div>
                      <strong className="text-[#f0e6d2]">Rune:</strong> {selectedKeystone.path} — {selectedKeystone.name}
                    </div>
                    <div>
                      <strong className="text-[#f0e6d2]">Gear:</strong> {activeWeapon.name} &amp; {activeArmor.name}
                    </div>
                    <div>
                      <strong className="text-[#f0e6d2]">Gold:</strong>{' '}
                      <span className="font-mono text-[#c89b3c] tabular-nums">{derived.startingGold} Gold Gears</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Wizard Footer Navigation */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[#785a28]/60 bg-[#010a13]/95 flex items-center justify-between gap-3">
          <button
            id="wiz-back-btn"
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : onClose())}
            className="px-3.5 py-2 rounded bg-[#091428] hover:bg-[#102642] border border-[#1e3550] hover:border-[#c89b3c] text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{step > 1 ? 'Back' : 'Cancel'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[#a0b0c8] font-mono">
            <span>{selectedRegion.name}</span>
            <span className="text-[#785a28]">·</span>
            <span>{selectedAncestry.name}</span>
            <span className="text-[#785a28]">·</span>
            <span className="text-[#0ac8b9]">{selectedClass.roleLabel}</span>
          </div>

          {step < 6 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="hextech-btn-gold px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Next: {STEPS[step].title}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              id="wiz-finish-btn"
              type="button"
              onClick={handleFinish}
              className="hextech-btn-play px-6 py-2 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#0ac8b9]" />
              <span>Lock In &amp; Create Champion</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
