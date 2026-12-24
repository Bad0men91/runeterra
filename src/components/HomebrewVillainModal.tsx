import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, Upload, Shield, BookOpen, Flame, Save } from 'lucide-react';
import { Villain, VillainAbility, VillainAbilitySlot, VillainThreatTier } from '../types';
import {
  VILLAIN_REGIONS,
  VILLAIN_THREAT_TIERS,
  VILLAIN_ALIGNMENTS,
  VILLAIN_ABILITY_SLOTS,
} from '../data/villainsData';

interface HomebrewVillainModalProps {
  initialVillain?: Villain | null;
  onSave: (villain: Villain) => Promise<void> | void;
  onClose: () => void;
}

const ACCENT_OPTIONS: Array<{ value: NonNullable<Villain['accentColor']>; label: string }> = [
  { value: 'crimson', label: 'Noxian Crimson' },
  { value: 'emerald', label: 'Shadow Mist Emerald' },
  { value: 'violet', label: 'Void Amethyst' },
  { value: 'cyan', label: 'True Ice / Hextech Cyan' },
  { value: 'amber', label: 'Bilgewater Gold' },
  { value: 'rose', label: 'Demon Rose' },
];

const createEmptyAbility = (slot: VillainAbilitySlot = 'Q'): VillainAbility => ({
  id: 'ab_' + Math.random().toString(36).substring(2, 9),
  slot,
  name: '',
  type: '',
  mechanics: '',
  description: '',
});

const createBlankVillain = (): Villain => ({
  id: 'hb_villain_' + Math.random().toString(36).substring(2, 10),
  name: '',
  epithet: '',
  region: 'Noxus',
  faction: '',
  archetype: '',
  threatTier: 'High Warlord',
  threatLevel: 60,
  alignment: 'Neutral Evil',
  cr: 'CR 14',
  hp: 240,
  ac: 18,
  speed: '35 ft.',
  stats: { str: 16, dex: 16, con: 18, int: 18, wis: 16, cha: 18 },
  resistances: '',
  weaknesses: '',
  lair: '',
  quote: '',
  summary: '',
  backstory: '',
  motivesAndSchemes: '',
  alliesAndRivals: '',
  powersSummary: '',
  abilities: [
    createEmptyAbility('Passive'),
    createEmptyAbility('Q'),
    createEmptyAbility('R (Ultimate)'),
  ],
  signatureItems: [],
  lootDrops: [],
  accentColor: 'crimson',
  isHomebrew: true,
  createdBy: 'DM / Party',
  createdAt: new Date().toISOString().slice(0, 10),
});

export const HomebrewVillainModal: React.FC<HomebrewVillainModalProps> = ({
  initialVillain,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<Villain>(() => {
    if (initialVillain) {
      return {
        ...initialVillain,
        stats: { ...initialVillain.stats },
        abilities: (initialVillain.abilities || []).map((a) => ({ ...a })),
        signatureItems: [...(initialVillain.signatureItems || [])],
        lootDrops: [...(initialVillain.lootDrops || [])],
        isHomebrew: true,
      };
    }
    return createBlankVillain();
  });

  const [signatureItemsText, setSignatureItemsText] = useState(
    (initialVillain?.signatureItems || []).join(', ')
  );
  const [lootDropsText, setLootDropsText] = useState(
    (initialVillain?.lootDrops || []).join(', ')
  );
  const [activeStep, setActiveStep] = useState<'identity' | 'lore' | 'abilities' | 'stats'>('identity');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Compress & resize to max 360px so Firestore document stays fast and well under 1MB
        const maxDim = 360;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setForm((prev) => ({ ...prev, portraitImage: dataUrl }));
          setErrorMsg(null);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const updateStat = (key: keyof Villain['stats'], val: string) => {
    const num = Math.max(1, Math.min(30, parseInt(val, 10) || 10));
    setForm((prev) => ({ ...prev, stats: { ...prev.stats, [key]: num } }));
  };

  const updateAbility = (idx: number, patch: Partial<VillainAbility>) => {
    setForm((prev) => ({
      ...prev,
      abilities: prev.abilities.map((ab, i) => (i === idx ? { ...ab, ...patch } : ab)),
    }));
  };

  const addAbility = () => {
    const usedSlots = new Set(form.abilities.map((a) => a.slot));
    const nextSlot = VILLAIN_ABILITY_SLOTS.find((s) => !usedSlots.has(s)) || 'Q';
    setForm((prev) => ({
      ...prev,
      abilities: [...prev.abilities, createEmptyAbility(nextSlot)],
    }));
  };

  const removeAbility = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      abilities: prev.abilities.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrorMsg('Please enter a name for your villain.');
      setActiveStep('identity');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    const cleanedAbilities = form.abilities
      .filter((a) => a.name.trim() || a.description.trim() || a.mechanics.trim())
      .map((a) => ({
        ...a,
        name: a.name.trim() || 'Unnamed Dark Power',
        type: a.type.trim() || 'Dark Magic',
        mechanics: a.mechanics.trim() || 'DM discretion',
        description: a.description.trim() || 'A sinister signature technique.',
      }));

    const finalVillain: Villain = {
      ...form,
      id: form.id || 'hb_villain_' + Math.random().toString(36).substring(2, 10),
      name: form.name.trim(),
      epithet: form.epithet.trim() || 'Scourge of Runeterra',
      faction: form.faction.trim() || 'Independent',
      archetype: form.archetype.trim() || 'Custom Antagonist',
      cr: form.cr.trim() || 'CR 14',
      hp: Math.max(1, Number(form.hp) || 150),
      ac: Math.max(5, Number(form.ac) || 16),
      speed: form.speed.trim() || '30 ft.',
      lair: form.lair.trim() || 'Unknown Stronghold',
      quote: form.quote.trim() || 'Runeterra will kneel before the dark.',
      summary: form.summary.trim() || 'A custom Runeterra antagonist forged for this campaign.',
      backstory: form.backstory.trim() || 'Their dark history has only begun to be uncovered by the party.',
      motivesAndSchemes: form.motivesAndSchemes.trim() || 'Plots in the shadows against the party and their allies.',
      alliesAndRivals: form.alliesAndRivals.trim() || 'Unknown conspirators and sworn enemies.',
      powersSummary: form.powersSummary.trim() || 'Wields dangerous arcane, chemtech, or martial arts.',
      resistances: form.resistances.trim() || 'None specified',
      weaknesses: form.weaknesses.trim() || 'None discovered yet',
      abilities: cleanedAbilities.length > 0 ? cleanedAbilities : [createEmptyAbility('Q')],
      signatureItems: signatureItemsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      lootDrops: lootDropsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isHomebrew: true,
      createdAt: form.createdAt || new Date().toISOString().slice(0, 10),
    };

    try {
      await onSave(finalVillain);
    } finally {
      setIsSaving(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0d111a] border border-[var(--line)] rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--line)] bg-[#0a0e16]">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg sm:text-xl text-[var(--gold-bright)] truncate">
              {initialVillain?.id && initialVillain.isHomebrew
                ? `Edit Homebrew Villain: ${initialVillain.name}`
                : initialVillain?.name
                ? `Clone & Customize: ${initialVillain.name}`
                : 'Create Homebrew Villain'}
            </h2>
            <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
              Saved straight to your party’s live campaign database so everyone sees your custom antagonist.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--parchment-dim)] hover:text-white hover:bg-white/5 transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-[var(--line)] bg-[#0b1019] overflow-x-auto">
          {[
            { id: 'identity', label: '1. Identity & Portrait', icon: Shield },
            { id: 'lore', label: '2. Backstory & Lore', icon: BookOpen },
            { id: 'abilities', label: `3. Powers & Abilities (${form.abilities.length})`, icon: Flame },
            { id: 'stats', label: '4. Combat Stat Block', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeStep === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveStep(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#c89b3c]/20 text-[#f0e6d2] border border-[#c89b3c]/60'
                    : 'text-[var(--parchment-dim)] hover:text-[#f0e6d2] hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-lg bg-red-950/60 border border-red-700/60 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* STEP 1: IDENTITY */}
          {activeStep === 'identity' && (
            <div className="space-y-5">
              {/* Portrait Upload Row */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-5 border-b border-[var(--line)]">
                <div className="w-20 h-20 rounded-xl border border-[var(--line)] bg-[#131926] overflow-hidden flex items-center justify-center shrink-0">
                  {form.portraitImage ? (
                    <img
                      src={form.portraitImage}
                      alt={form.name || 'Villain portrait'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display font-bold text-2xl text-[#c89b3c]/70">
                      {(form.name || 'V').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="space-y-1.5 flex-1">
                  <p className="text-sm font-medium text-[#f0e6d2]">Villain Portrait (Optional)</p>
                  <p className="text-xs text-[var(--parchment-dim)]">
                    Upload custom artwork for your homebrew antagonist. Automatically resized for fast cloud sync.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePortraitUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#171f2e] hover:bg-[#1e293d] border border-[var(--line)] text-[#f0e6d2] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image</span>
                    </button>
                    {form.portraitImage && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, portraitImage: undefined }))}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-300 hover:text-red-200 hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Villain Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Chem-Baron Silco Vane"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Title / Epithet
                  </label>
                  <input
                    type="text"
                    value={form.epithet}
                    onChange={(e) => setForm({ ...form, epithet: e.target.value })}
                    placeholder="e.g., The Hollow Alchemist"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Runeterra Region
                  </label>
                  <select
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  >
                    {VILLAIN_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Faction / Cult / Affiliation
                  </label>
                  <input
                    type="text"
                    value={form.faction}
                    onChange={(e) => setForm({ ...form, faction: e.target.value })}
                    placeholder="e.g., The Black Rose, Sump Syndicate, Rogue Darkin"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Villain Archetype
                  </label>
                  <input
                    type="text"
                    value={form.archetype}
                    onChange={(e) => setForm({ ...form, archetype: e.target.value })}
                    placeholder="e.g., Void Cultist, Chem-Baron, Blood Mage"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Threat Tier
                  </label>
                  <select
                    value={form.threatTier}
                    onChange={(e) => setForm({ ...form, threatTier: e.target.value as VillainThreatTier })}
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  >
                    {VILLAIN_THREAT_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {tier}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Campaign Threat Level ({form.threatLevel ?? 60}%)
                  </label>
                  <div className="flex items-center gap-3 bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={form.threatLevel ?? 60}
                      onChange={(e) => setForm({ ...form, threatLevel: Number(e.target.value) })}
                      className="flex-1 accent-[#c89b3c] cursor-pointer"
                    />
                    <span className="text-xs font-mono text-[#c89b3c] w-9 text-right tabular-nums">
                      {form.threatLevel ?? 60}%
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Alignment
                  </label>
                  <select
                    value={form.alignment}
                    onChange={(e) => setForm({ ...form, alignment: e.target.value })}
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  >
                    {VILLAIN_ALIGNMENTS.map((al) => (
                      <option key={al} value={al}>
                        {al}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Crest Accent Theme
                  </label>
                  <select
                    value={form.accentColor || 'crimson'}
                    onChange={(e) =>
                      setForm({ ...form, accentColor: e.target.value as Villain['accentColor'] })
                    }
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  >
                    {ACCENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Stronghold / Lair
                  </label>
                  <input
                    type="text"
                    value={form.lair}
                    onChange={(e) => setForm({ ...form, lair: e.target.value })}
                    placeholder="e.g., Sunken Hextech Foundry beneath Zaun"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Creator Name
                  </label>
                  <input
                    type="text"
                    value={form.createdBy || ''}
                    onChange={(e) => setForm({ ...form, createdBy: e.target.value })}
                    placeholder="e.g., DM / Your Name"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                  Iconic Quote
                </label>
                <input
                  type="text"
                  value={form.quote}
                  onChange={(e) => setForm({ ...form, quote: e.target.value })}
                  placeholder="e.g., Every empire is just rust waiting for a spark."
                  className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 2: LORE & BACKSTORY */}
          {activeStep === 'lore' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                  Short Summary (1–2 sentences)
                </label>
                <textarea
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="Brief hook summarizing who this villain is and why they are feared across Runeterra..."
                  className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                  Full Backstory & Runeterra Lore
                </label>
                <textarea
                  rows={6}
                  value={form.backstory}
                  onChange={(e) => setForm({ ...form, backstory: e.target.value })}
                  placeholder="Write their complete origin story, fall into darkness, connections to Runeterra history, and defining atrocities..."
                  className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] leading-relaxed focus:border-[#c89b3c] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Motives, Schemes & Campaign Hooks
                  </label>
                  <textarea
                    rows={3}
                    value={form.motivesAndSchemes}
                    onChange={(e) => setForm({ ...form, motivesAndSchemes: e.target.value })}
                    placeholder="What are they actively plotting? How might the party cross paths with them?"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Allies, Minions & Sworn Rivals
                  </label>
                  <textarea
                    rows={3}
                    value={form.alliesAndRivals}
                    onChange={(e) => setForm({ ...form, alliesAndRivals: e.target.value })}
                    placeholder="List known lieutenants, cults, canon champions they work with or oppose..."
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Signature Weapons / Artifacts (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={signatureItemsText}
                    onChange={(e) => setSignatureItemsText(e.target.value)}
                    placeholder="e.g., Soul-Burner Staff, Black Rose Mask"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Defeat Loot Drops (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={lootDropsText}
                    onChange={(e) => setLootDropsText(e.target.value)}
                    placeholder="e.g., Corrupted Hex-Core, 1,200 Gold Gears"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: POWERS & ABILITIES */}
          {activeStep === 'abilities' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                  Powers & Combat Style Overview
                </label>
                <textarea
                  rows={2}
                  value={form.powersSummary}
                  onChange={(e) => setForm({ ...form, powersSummary: e.target.value })}
                  placeholder="Describe their source of dark magic, martial fighting style, or chemtech augmentations..."
                  className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                <div>
                  <h3 className="text-sm font-semibold text-[#f0e6d2]">Ability Kit (Passive, Q, W, E, R, Lair)</h3>
                  <p className="text-xs text-[var(--parchment-dim)]">
                    Define each signature power with tabletop damage dice, save DCs, and narrative flavor.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addAbility}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#c89b3c]/20 hover:bg-[#c89b3c]/30 border border-[#c89b3c]/50 text-[#f0e6d2] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Ability</span>
                </button>
              </div>

              <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {form.abilities.map((ab, idx) => (
                  <div key={ab.id} className="py-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <select
                          value={ab.slot}
                          onChange={(e) =>
                            updateAbility(idx, { slot: e.target.value as VillainAbilitySlot })
                          }
                          className="bg-[#090d14] border border-[var(--line)] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#c89b3c] focus:border-[#c89b3c] focus:outline-none"
                        >
                          {VILLAIN_ABILITY_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={ab.name}
                          onChange={(e) => updateAbility(idx, { name: e.target.value })}
                          placeholder="Ability Name"
                          className="flex-1 min-w-[160px] bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={ab.type}
                          onChange={(e) => updateAbility(idx, { type: e.target.value })}
                          placeholder="School / Type (e.g., Blood Magic)"
                          className="w-44 bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-1.5 text-xs text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                        />
                      </div>
                      {form.abilities.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeAbility(idx)}
                          className="p-1.5 rounded-lg text-red-300/80 hover:text-red-200 hover:bg-red-950/40 transition-colors cursor-pointer"
                          title="Remove ability"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div>
                      <input
                        type="text"
                        value={ab.mechanics}
                        onChange={(e) => updateAbility(idx, { mechanics: e.target.value })}
                        placeholder="Tabletop Mechanics (e.g., 40 ft. cone, DC 18 DEX save or 6d8 necrotic damage and slowed)"
                        className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-1.5 text-xs font-mono text-amber-200/90 focus:border-[#c89b3c] focus:outline-none"
                      />
                    </div>
                    <div>
                      <textarea
                        rows={2}
                        value={ab.description}
                        onChange={(e) => updateAbility(idx, { description: e.target.value })}
                        placeholder="Visual flavor and tactical notes for how this power works in combat..."
                        className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-1.5 text-xs text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: COMBAT STATS */}
          {activeStep === 'stats' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Challenge Rating
                  </label>
                  <input
                    type="text"
                    value={form.cr}
                    onChange={(e) => setForm({ ...form, cr: e.target.value })}
                    placeholder="CR 15"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Hit Points (HP)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={form.hp}
                    onChange={(e) => setForm({ ...form, hp: parseInt(e.target.value, 10) || 1 })}
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Armor Class (AC)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={35}
                    value={form.ac}
                    onChange={(e) => setForm({ ...form, ac: parseInt(e.target.value, 10) || 10 })}
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Speed
                  </label>
                  <input
                    type="text"
                    value={form.speed}
                    onChange={(e) => setForm({ ...form, speed: e.target.value })}
                    placeholder="35 ft., Fly 40 ft."
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[var(--parchment-dim)] mb-2">
                  Ability Scores (1–30)
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map((statKey) => {
                    const val = form.stats[statKey];
                    const mod = Math.floor((val - 10) / 2);
                    return (
                      <div
                        key={statKey}
                        className="bg-[#090d14] border border-[var(--line)] rounded-lg p-2.5 text-center"
                      >
                        <label className="block text-[11px] font-mono text-[var(--parchment-dim)] uppercase mb-1">
                          {statKey}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={val}
                          onChange={(e) => updateStat(statKey, e.target.value)}
                          className="w-full text-center bg-transparent text-base font-mono font-bold tabular-nums text-[#f0e6d2] focus:outline-none"
                        />
                        <div className="text-[11px] font-mono tabular-nums text-[#c89b3c] mt-0.5">
                          {mod >= 0 ? `+${mod}` : mod}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Resistances & Immunities
                  </label>
                  <textarea
                    rows={3}
                    value={form.resistances}
                    onChange={(e) => setForm({ ...form, resistances: e.target.value })}
                    placeholder="e.g., Immune to poison and frightened; Resistant to necrotic and non-magical weapons"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--parchment-dim)] mb-1">
                    Weaknesses & Counterplay
                  </label>
                  <textarea
                    rows={3}
                    value={form.weaknesses}
                    onChange={(e) => setForm({ ...form, weaknesses: e.target.value })}
                    placeholder="e.g., Radiant magic disrupts their shadow cloak; shattering their relic core strips immunity"
                    className="w-full bg-[#090d14] border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[#f0e6d2] focus:border-[#c89b3c] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[var(--line)] bg-[#0a0e16]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--parchment-dim)] hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            {activeStep !== 'stats' && (
              <button
                type="button"
                onClick={() => {
                  const order: Array<'identity' | 'lore' | 'abilities' | 'stats'> = [
                    'identity',
                    'lore',
                    'abilities',
                    'stats',
                  ];
                  const next = order[order.indexOf(activeStep) + 1];
                  if (next) setActiveStep(next);
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#171f2e] hover:bg-[#1f2a3e] border border-[var(--line)] text-[#f0e6d2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Next Section
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#c89b3c] hover:bg-[#d8ac4d] text-[#090d14] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Villain'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body
  );
};
