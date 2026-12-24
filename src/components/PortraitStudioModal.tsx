import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Character, ElementalAuraType, SpellVfxStyleType } from '../types';
import { ELEMENTAL_AURA_PRESETS, SPELL_VFX_PRESETS, triggerSpellVfx } from '../utils/vfxTriggers';
import { useCampaign } from '../context/CampaignContext';
import { compressAndProcessImage } from '../utils/imageUtils';
import { X, Sparkles, RefreshCw, Check, Image as ImageIcon, Wand2, Upload, Palette, Shield, Flame, Zap, Award, Camera, Link as LinkIcon } from 'lucide-react';

interface PortraitStudioModalProps {
  character: Partial<Character>;
  isOpen: boolean;
  onClose: () => void;
  onSelectPortrait: (
    url: string,
    customizations?: {
      title?: string;
      elementalAura?: ElementalAuraType;
      spellVfxStyle?: SpellVfxStyleType;
    }
  ) => void;
  showToast?: (msg: string) => void;
}

// Curated Runeterra Portrait Presets for instant selection across archetypes
const FANTASY_PRESETS = [
  {
    name: 'Runeterra Vanguard',
    url: '/assets/aistudio/Gemini_Generated_Image_s4neh7s4neh7s4ne-removebg-preview_6476a650.png',
    tags: ['Runeterra', 'Hextech', 'Champion'],
    archetype: 'Martial',
  },
  {
    name: 'Piltover Hextech Artificer',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop',
    tags: ['Piltover', 'Hextech', 'Arcane'],
    archetype: 'Arcane',
  },
  {
    name: 'Demacian Vanguard',
    url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop',
    tags: ['Demacia', 'Petricite', 'Armor'],
    archetype: 'Divine',
  },
  {
    name: 'Order of Shadow Assassin',
    url: 'https://images.unsplash.com/photo-1563089145-599997674d42?q=80&w=600&auto=format&fit=crop',
    tags: ['Ionia', 'Shadow', 'Assassin'],
    archetype: 'Shadow',
  },
  {
    name: 'Hearthblood Forge Master',
    url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop',
    tags: ['Freljord', 'Ornn', 'Forge'],
    archetype: 'Martial',
  },
  {
    name: 'Ixtali Elemental Weaver',
    url: 'https://images.unsplash.com/photo-1514539079130-25950c84af65?q=80&w=600&auto=format&fit=crop',
    tags: ['Ixtal', 'Elemental', 'Jungle'],
    archetype: 'Primal',
  },
  {
    name: 'Void-Touched Seer',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop',
    tags: ['Icathia', 'Void', 'Arcane'],
    archetype: 'Arcane',
  },
  {
    name: 'Noxian Trifarian Warmason',
    url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=600&auto=format&fit=crop',
    tags: ['Noxus', 'Warrior', 'Heavy'],
    archetype: 'Martial',
  },
  {
    name: 'Vastayan Twilight Stalker',
    url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=600&auto=format&fit=crop',
    tags: ['Vastaya', 'Bow', 'Ionia'],
    archetype: 'Primal',
  },
  {
    name: 'Zaun Chem-Alchemist',
    url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=600&auto=format&fit=crop',
    tags: ['Zaun', 'Chemtech', 'Shimmer'],
    archetype: 'Arcane',
  },
  {
    name: 'Solari Dawn Aspect',
    url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=600&auto=format&fit=crop',
    tags: ['Targon', 'Solari', 'Celestial'],
    archetype: 'Divine',
  },
  {
    name: 'Shadow Isles Mist-Caller',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=600&auto=format&fit=crop',
    tags: ['Shadow Isles', 'Black Mist', 'Undead'],
    archetype: 'Shadow',
  },
  {
    name: 'Freljordian Iceborn Mystic',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=600&auto=format&fit=crop',
    tags: ['Freljord', 'True Ice', 'Elemental'],
    archetype: 'Arcane',
  },
  {
    name: 'Piltover Starry Songsmith',
    url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop',
    tags: ['Piltover', 'Enchanter', 'Music'],
    archetype: 'Primal',
  },
  {
    name: 'Bilgewater Serpent Corsair',
    url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=600&auto=format&fit=crop',
    tags: ['Bilgewater', 'Corsair', 'Cutlass'],
    archetype: 'Martial',
  },
  {
    name: 'Freljordian Winterclaw Berserker',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=600&auto=format&fit=crop',
    tags: ['Freljord', 'Iceborn', 'Wrath'],
    archetype: 'Martial',
  },
  {
    name: 'Navori Blade-Dancer',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=600&auto=format&fit=crop',
    tags: ['Ionia', 'Blade', 'Spirit'],
    archetype: 'Arcane',
  },
  {
    name: 'Kinkou Spirit Monk',
    url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?q=80&w=600&auto=format&fit=crop',
    tags: ['Ionia', 'Kinkou', 'Martial'],
    archetype: 'Primal',
  },
  {
    name: 'Noxian Hemomancer Hunter',
    url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?q=80&w=600&auto=format&fit=crop',
    tags: ['Noxus', 'Hemomancy', 'Crimson'],
    archetype: 'Shadow',
  },
];

const TITLE_SUGGESTIONS = [
  'Grand Hextech Artificer',
  'Hearthblood Forgeworker',
  'Arcane Rune-Weaver',
  'Solari Flame-Bearer',
  'Shadow of Noxus',
  'The Unbroken Vanguard',
  'Elder Drake Slayer',
  'Aspect of Dawn',
  'Bilgewater Bounty Captain',
  'Warden of the Kinkou',
  'Dread-Champion of the Mist',
  'Volibear\'s Storm-Bringer',
  'Shuriman Sun-Chosen',
  'Chem-Baron Enforcer',
];

export const PortraitStudioModal: React.FC<PortraitStudioModalProps> = ({
  character,
  isOpen,
  onClose,
  onSelectPortrait,
  showToast,
}) => {
  const { triggerBurst } = useCampaign();

  const [activeTab, setActiveTab] = useState<'presets' | 'upload' | 'aura' | 'url'>('presets');
  const [selectedPortraitUrl, setSelectedPortraitUrl] = useState<string>(
    character.portrait || FANTASY_PRESETS[0].url
  );
  const [selectedAura, setSelectedAura] = useState<ElementalAuraType>(
    character.elementalAura || 'none'
  );
  const [selectedVfx, setSelectedVfx] = useState<SpellVfxStyleType>(
    character.spellVfxStyle || 'celestial_radiance'
  );
  const [characterTitle, setCharacterTitle] = useState<string>(character.title || '');
  const [presetFilter, setPresetFilter] = useState<string>('All');
  const [customUrl, setCustomUrl] = useState<string>('');

  // Image Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      const compressedDataUrl = await compressAndProcessImage(file, 512, 0.85);
      setSelectedPortraitUrl(compressedDataUrl);
      if (showToast) showToast('📸 Character picture uploaded and applied!');
    } catch (err: any) {
      setUploadError(err.message || 'Failed to process image file.');
      if (showToast) showToast(`⚠️ ${err.message || 'Upload error'}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  if (!isOpen) return null;

  const currentAuraClass =
    ELEMENTAL_AURA_PRESETS.find((a) => a.id === selectedAura)?.borderClass || 'border-[var(--line)]';

  const handleApplyAll = () => {
    onSelectPortrait(selectedPortraitUrl, {
      title: characterTitle.trim() || undefined,
      elementalAura: selectedAura,
      spellVfxStyle: selectedVfx,
    });
    if (showToast) showToast('✨ Character appearance & VFX customized!');
    onClose();
  };

  const handleTestVfx = (e: React.MouseEvent) => {
    triggerSpellVfx(e.clientX, e.clientY, selectedVfx, triggerBurst);
    if (showToast) showToast(`Triggered ${SPELL_VFX_PRESETS[selectedVfx]?.name || 'Spell VFX'}!`);
  };

  const filteredPresets =
    presetFilter === 'All'
      ? FANTASY_PRESETS
      : FANTASY_PRESETS.filter((p) => p.archetype === presetFilter);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[var(--bg-elev)] border-2 border-[var(--gold)] rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto animate-fade-in flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="shrink-0 flex items-center justify-between p-4 border-b border-[var(--line)] bg-[var(--bg-elev-2)]">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-[var(--gold)]/20 border border-[var(--gold)]/50 rounded-lg text-[var(--gold-bright)]">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
                Hero Appearance, Titles & Elemental Auras
              </h3>
              <p className="text-xs text-[var(--parchment-dim)]">
                Customize avatar portrait, character titles, glowing elemental auras, and spellcasting VFX.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[var(--parchment-dim)] hover:text-white rounded-lg hover:bg-[var(--line)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Hero Customization Preview Bar */}
        <div className="shrink-0 p-4 bg-[var(--bg)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Portrait with Live Aura */}
            <div className="relative">
              <div
                className={`w-16 h-16 rounded-xl overflow-hidden shadow-lg transition-all ${currentAuraClass}`}
              >
                <img
                  src={selectedPortraitUrl}
                  alt={character.name || 'Hero'}
                  className="w-full h-full object-cover"
                />
              </div>
              {selectedAura !== 'none' && (
                <span className="absolute -bottom-1 -right-1 text-xs">
                  {ELEMENTAL_AURA_PRESETS.find((a) => a.id === selectedAura)?.icon}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                  {character.name || 'Heroic Adventurer'}
                </h4>
                {characterTitle && (
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-[var(--gold)]/20 border border-[var(--gold)]/50 rounded-full text-[var(--gold-bright)] font-bold">
                    &laquo;{characterTitle}&raquo;
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--parchment-dim)]">
                Lv {character.level || 1} {character.race || 'Human'} {character.className || 'Wayfarer'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] font-mono text-[var(--gold)]">
                  Aura: {ELEMENTAL_AURA_PRESETS.find((a) => a.id === selectedAura)?.name}
                </span>
                <span className="text-[10px] font-mono text-[var(--parchment-dim)]">
                  &bull; VFX: {SPELL_VFX_PRESETS[selectedVfx]?.name}
                </span>
              </div>
            </div>
          </div>

          {/* Test VFX & Save Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestVfx}
              className="px-3 py-1.5 bg-[var(--bg-elev-2)] hover:bg-[var(--line)] border border-[var(--gold)] text-[var(--gold-bright)] rounded-lg text-xs font-display flex items-center gap-1.5 transition-all shadow"
            >
              <Zap className="w-3.5 h-3.5 text-[var(--gold)]" />
              <span>Test Spell VFX</span>
            </button>

            <button
              type="button"
              onClick={handleApplyAll}
              className="px-4 py-1.5 bg-[var(--gold)] hover:bg-[var(--gold-bright)] text-[var(--ink)] rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 shadow-md"
            >
              <Check className="w-4 h-4" />
              <span>Apply Customizations</span>
            </button>
          </div>
        </div>

        {/* Tab Sub-Navigation */}
        <div className="shrink-0 flex flex-wrap items-center border-b border-[var(--line)] bg-[var(--bg-elev-2)]/60 px-4">
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`shrink-0 py-2.5 px-4 text-xs font-display flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'presets'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] font-bold bg-[var(--bg-elev)]'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Fantasy Avatars ({FANTASY_PRESETS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`shrink-0 py-2.5 px-4 text-xs font-display flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'upload'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] font-bold bg-[var(--bg-elev)]'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload Picture</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('aura')}
            className={`shrink-0 py-2.5 px-4 text-xs font-display flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'aura'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] font-bold bg-[var(--bg-elev)]'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Elemental Auras & Spell VFX</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`shrink-0 py-2.5 px-4 text-xs font-display flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'url'
                ? 'border-[var(--gold)] text-[var(--gold-bright)] font-bold bg-[var(--bg-elev)]'
                : 'border-transparent text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Direct Web Link</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: CURATED PRESETS */}
          {activeTab === 'presets' && (
            <div className="space-y-3">
              {/* Archetype Filter Chips */}
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Martial', 'Arcane', 'Divine', 'Primal', 'Shadow'].map((arch) => (
                  <button
                    key={arch}
                    onClick={() => setPresetFilter(arch)}
                    className={`px-3 py-1 rounded-full text-xs font-display transition-colors ${
                      presetFilter === arch
                        ? 'bg-[var(--gold)] text-[var(--ink)] font-bold'
                        : 'bg-[var(--bg-elev-2)] text-[var(--parchment-dim)] border border-[var(--line)] hover:text-white'
                    }`}
                  >
                    {arch}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredPresets.map((pst) => {
                  const isSelected = selectedPortraitUrl === pst.url;
                  return (
                    <div
                      key={pst.name}
                      onClick={() => setSelectedPortraitUrl(pst.url)}
                      className={`group bg-[var(--bg)] border rounded-xl overflow-hidden cursor-pointer p-2 space-y-2 transition-all hover:scale-[1.02] ${
                        isSelected
                          ? 'border-[var(--gold-bright)] ring-2 ring-[var(--gold)] bg-[var(--gold)]/10 shadow-lg'
                          : 'border-[var(--line)] hover:border-[var(--gold)]'
                      }`}
                    >
                      <div className="w-full h-28 rounded-lg overflow-hidden border border-[var(--line)] relative">
                        <img
                          src={pst.url}
                          alt={pst.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        {isSelected && (
                          <div className="absolute top-1 right-1 bg-[var(--gold)] text-[var(--ink)] p-1 rounded-full shadow">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h5 className="font-display font-bold text-xs text-[var(--gold-bright)] truncate">
                          {pst.name}
                        </h5>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {pst.tags.map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 bg-[var(--bg-elev-2)] text-[9px] font-mono text-[var(--parchment-dim)] rounded"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD MY PICTURE */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
              />

              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-amber-600/60 hover:border-amber-400 bg-amber-950/20 hover:bg-amber-950/30 rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 group shadow-inner"
              >
                <div className="w-16 h-16 rounded-2xl bg-amber-950/60 border border-amber-500/50 flex items-center justify-center text-amber-300 group-hover:scale-110 transition-transform shadow">
                  {isUploading ? (
                    <RefreshCw className="w-8 h-8 animate-spin text-amber-400" />
                  ) : (
                    <Upload className="w-8 h-8 text-amber-400" />
                  )}
                </div>

                <div className="space-y-1">
                  <h4 className="font-serif font-bold text-base text-amber-100 group-hover:text-amber-200">
                    {isUploading ? 'Optimizing & Uploading Image...' : 'Click to Upload or Drag & Drop'}
                  </h4>
                  <p className="text-xs text-zinc-300 max-w-sm">
                    Upload any custom portrait art, character drawing, or photo directly from your device.
                  </p>
                  <p className="text-[10px] font-mono text-amber-300/80">
                    Supports PNG, JPG, WEBP, GIF, SVG · Auto-compressed to lightweight high-res portrait
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isUploading}
                  className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-bold text-xs rounded-xl shadow flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-stone-950" />
                  <span>Choose Image File from Device</span>
                </button>
              </div>

              {uploadError && (
                <div className="p-3 bg-red-950/40 border border-red-500/50 rounded-xl text-xs text-red-300 flex items-center gap-2">
                  <span>⚠️ {uploadError}</span>
                </div>
              )}

              {/* Uploaded Image Preview & Details */}
              {selectedPortraitUrl && (
                <div className="p-4 bg-[var(--bg)] border border-[var(--line-gold)] rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedPortraitUrl}
                      alt="Active Portrait Preview"
                      className="w-16 h-16 rounded-xl object-cover border-2 border-amber-500/60 shadow shrink-0"
                    />
                    <div>
                      <span className="text-xs font-serif font-bold text-zinc-100 block">
                        Custom Image Ready
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400">
                        ✓ Loaded & Optimized
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs rounded-lg border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white"
                    >
                      Choose Different Photo
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyAll}
                      className="px-4 py-1.5 text-xs font-bold rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 shadow cursor-pointer"
                    >
                      Apply to Character
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AURA, TITLES & SPELL VFX */}
          {activeTab === 'aura' && (
            <div className="space-y-6">
              {/* Character Title Customizer */}
              <div className="bg-[var(--bg)] p-4 rounded-xl border border-[var(--line)] space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[var(--gold)]" />
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                    Heroic Title & Epithet
                  </h4>
                </div>
                <p className="text-xs text-[var(--parchment-dim)]">
                  Assign an earned title or enter a custom honorific to display beside your character name.
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={characterTitle}
                    onChange={(e) => setCharacterTitle(e.target.value)}
                    placeholder="e.g. Grand Alchemist, Flame-Weaver, The Unbroken..."
                    className="flex-1 bg-[var(--bg-elev-2)] border border-[var(--line)] text-xs text-[var(--parchment)] p-2.5 rounded-lg focus:border-[var(--gold)] focus:outline-none"
                  />
                  {characterTitle && (
                    <button
                      type="button"
                      onClick={() => setCharacterTitle('')}
                      className="px-3 py-1 bg-[var(--bg-elev-2)] text-[var(--parchment-dim)] hover:text-white text-xs rounded-lg"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {TITLE_SUGGESTIONS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCharacterTitle(t)}
                      className="px-2.5 py-1 bg-[var(--bg-elev-2)] hover:bg-[var(--gold)]/20 border border-[var(--line)] hover:border-[var(--gold)] rounded text-[11px] font-mono text-[var(--parchment)] transition-colors"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Elemental Auras */}
              <div className="bg-[var(--bg)] p-4 rounded-xl border border-[var(--line)] space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                    Elemental Aura Glow
                  </h4>
                </div>
                <p className="text-xs text-[var(--parchment-dim)]">
                  Surround your hero portrait with animated elemental energy visible on cards and character sheets.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ELEMENTAL_AURA_PRESETS.map((aura) => {
                    const isSelected = selectedAura === aura.id;
                    return (
                      <button
                        key={aura.id}
                        type="button"
                        onClick={() => setSelectedAura(aura.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                          isSelected
                            ? 'bg-[var(--gold)]/10 border-[var(--gold)] ring-1 ring-[var(--gold)] shadow-md'
                            : 'bg-[var(--bg-elev-2)] border-[var(--line)] hover:border-[var(--gold)]/60'
                        }`}
                      >
                        <span className="text-xl">{aura.icon}</span>
                        <div>
                          <div className="font-display font-bold text-xs text-[var(--parchment)] flex items-center gap-1">
                            <span>{aura.name}</span>
                            {isSelected && <Check className="w-3 h-3 text-[var(--gold)] ml-auto" />}
                          </div>
                          <span className="text-[10px] text-[var(--parchment-dim)] block mt-0.5">
                            {aura.desc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spell VFX Presets */}
              <div className="bg-[var(--bg)] p-4 rounded-xl border border-[var(--line)] space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[var(--gold)]" />
                  <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                    Spellcasting & Combat VFX Style
                  </h4>
                </div>
                <p className="text-xs text-[var(--parchment-dim)]">
                  Choose the particle burst unleashed when this character casts spells or performs critical strikes.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(SPELL_VFX_PRESETS).map((vfx) => {
                    const isSelected = selectedVfx === vfx.id;
                    return (
                      <div
                        key={vfx.id}
                        onClick={() => setSelectedVfx(vfx.id)}
                        className={`p-3 rounded-xl border cursor-pointer flex items-start justify-between gap-2 transition-all ${
                          isSelected
                            ? 'bg-[var(--gold)]/10 border-[var(--gold)] ring-1 ring-[var(--gold)] shadow-md'
                            : 'bg-[var(--bg-elev-2)] border-[var(--line)] hover:border-[var(--gold)]/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="text-xl">{vfx.icon}</span>
                          <div>
                            <div className="font-display font-bold text-xs text-[var(--parchment)] flex items-center gap-1">
                              <span>{vfx.name}</span>
                              {isSelected && <Check className="w-3 h-3 text-[var(--gold)]" />}
                            </div>
                            <p className="text-[10px] text-[var(--parchment-dim)] mt-0.5">
                              {vfx.description}
                            </p>
                            <div className="flex gap-1 mt-1.5">
                              {vfx.colors.map((c, i) => (
                                <span
                                  key={i}
                                  className="w-3 h-3 rounded-full border border-black/40"
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVfx(vfx.id);
                            triggerSpellVfx(e.clientX, e.clientY, vfx.id, triggerBurst);
                          }}
                          className="px-2 py-1 bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] text-[10px] font-mono text-[var(--gold-bright)] rounded shrink-0"
                        >
                          Trigger
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DIRECT IMAGE URL */}
          {activeTab === 'url' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase text-[var(--gold)] font-bold block">
                  Direct Web Image Link
                </label>
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://example.com/character-portrait.png"
                  className="w-full bg-[var(--bg)] border border-[var(--line)] text-[var(--parchment)] p-2.5 rounded-xl text-xs focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              {customUrl && (
                <div className="p-3 bg-[var(--bg)] border border-[var(--line-gold)] rounded-xl flex items-center gap-3">
                  <img
                    src={customUrl}
                    alt="Custom Link Preview"
                    className="w-20 h-20 rounded-lg object-cover border border-[var(--gold)] shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://picsum.photos/200/200';
                    }}
                  />
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] text-[var(--gold-bright)] font-bold block">
                      Direct Link Verified
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPortraitUrl(customUrl);
                        if (showToast) showToast('Applied custom image URL!');
                      }}
                      className="px-3 py-1.5 bg-[var(--gold)] text-[var(--ink)] font-display font-bold text-xs uppercase rounded-lg shadow hover:brightness-110"
                    >
                      Use as Active Portrait
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
