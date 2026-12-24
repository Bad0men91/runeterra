import React, { useState } from 'react';
import { 
  DICE_SETS, DiceSetDef, DiceCustomizationSettings, 
  DiceVfxEffect, DiceSoundProfile 
} from '../data/diceSetsData';
import { playDiceImpactSound, playNat20Celebration } from '../utils/diceAudio';
import { 
  Sparkles, Check, Volume2, VolumeX, Eye, X, Flame, 
  Zap, Star, Shield, Crown, Skull, RefreshCw, Palette, Box, Sliders
} from 'lucide-react';

interface DiceShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: DiceCustomizationSettings;
  onUpdateSettings: (newSettings: DiceCustomizationSettings) => void;
  triggerBurst?: (x: number, y: number, opts?: any) => void;
  onSelectSides?: (sides: number) => void;
}

export const DiceShopModal: React.FC<DiceShopModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onUpdateSettings,
  triggerBurst,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'customizer'>('shop');
  const [filterCategory, setFilterCategory] = useState<'all' | 'featured' | 'limited' | 'legendary' | 'epic'>('all');
  const [previewingSet, setPreviewingSet] = useState<DiceSetDef | null>(null);

  if (!isOpen) return null;

  const filteredSets = DICE_SETS.filter((set) => {
    if (filterCategory === 'limited') return !!set.isLimitedEdition;
    if (filterCategory === 'featured') return !!set.isFeatured;
    if (filterCategory === 'legendary') return set.rarity === 'Legendary';
    if (filterCategory === 'epic') return set.rarity === 'Epic';
    return true;
  });

  const activeSet = DICE_SETS.find((s) => s.id === currentSettings.setId) || DICE_SETS[0];

  const handleEquip = (set: DiceSetDef, e: React.MouseEvent) => {
    e.stopPropagation();
    if (triggerBurst) {
      triggerBurst(e.clientX, e.clientY, {
        count: set.isLimitedEdition ? 36 : 20,
        colors: set.isLimitedEdition 
          ? ['#ec4899', '#facc15', '#38bdf8', '#a855f7', '#22c55e'] 
          : ['#ffd700', '#f59e0b', '#ffffff'],
      });
    }

    if (currentSettings.soundEnabled) {
      playDiceImpactSound(1.4, set.soundProfile, currentSettings.soundVolume);
      if (set.isLimitedEdition) {
        playNat20Celebration('starlight_magic', currentSettings.soundVolume);
      }
    }

    onUpdateSettings({
      ...currentSettings,
      setId: set.id,
      customVfx: set.vfxEffect,
      customSound: set.soundProfile,
    });
  };

  const handleTestSound = (profile: DiceSoundProfile) => {
    playDiceImpactSound(1.2, profile, currentSettings.soundVolume);
  };

  const handleTestNat20 = (profile: DiceSoundProfile) => {
    playNat20Celebration(profile, currentSettings.soundVolume);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="bg-[#0f141f] border-2 border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden relative text-slate-100">
        {/* Top Header Banner */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950/70 to-slate-900 border-b border-slate-800 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-32 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -mr-16"></div>

          <div className="space-y-1 relative z-10">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 shadow-sm">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>RUNETERRAN HEXTECH FORGE</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-pink-500/20 text-pink-300 border border-pink-500/40 animate-pulse">
                ✨ New Sets Rolled Out!
              </span>
            </div>

            <h2 className="font-display font-black text-xl sm:text-2xl text-white tracking-wide flex items-center gap-2">
              <span>Pro 3D Dice Armory & Shop</span>
            </h2>
            <p className="text-xs text-slate-400 max-w-xl">
              Equip textured polyhedral dice sets, unlock custom Nat 20 emblems, and personalize real physical impact VFX and table hit sounds.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* New Rollout Notification Alert */}
        <div className="bg-gradient-to-r from-pink-950/70 via-purple-950/60 to-slate-900 px-4 py-2.5 border-b border-pink-500/30 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2 text-pink-200">
            <Star className="w-4 h-4 text-pink-400 animate-spin" style={{ animationDuration: '6s' }} />
            <span>
              <strong>Drop Alert:</strong> Starlight Comet Rainbow is now live as our <strong>Limited Edition</strong> set!
            </span>
          </div>
          <button
            onClick={() => {
              const rainbow = DICE_SETS.find(s => s.id === 'starlight_rainbow');
              if (rainbow) setPreviewingSet(rainbow);
            }}
            className="text-[11px] underline text-pink-300 hover:text-white"
          >
            Inspect Rainbow Star →
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 px-4 sm:px-6 pt-2 text-xs font-display uppercase tracking-wider">
          <button
            onClick={() => setActiveTab('shop')}
            className={`py-3 px-4 border-b-2 font-bold transition-all flex items-center gap-2 ${
              activeTab === 'shop'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-950/20'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>Dice Catalog ({DICE_SETS.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('customizer')}
            className={`py-3 px-4 border-b-2 font-bold transition-all flex items-center gap-2 ${
              activeTab === 'customizer'
                ? 'border-amber-400 text-amber-300 bg-amber-950/20'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>VFX & Sound Customizer</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {activeTab === 'shop' ? (
            <>
              {/* Category Filter Pills */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono">
                  {(['all', 'featured', 'limited', 'legendary', 'epic'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilterCategory(cat)}
                      className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                        filterCategory === cat
                          ? 'bg-slate-200 text-slate-950 font-bold shadow'
                          : 'bg-slate-900 border border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {cat === 'limited' ? '⭐ Limited Edition' : cat === 'featured' ? '🔥 Featured' : cat}
                    </button>
                  ))}
                </div>

                <div className="text-xs font-mono text-slate-400">
                  Currently Equipped: <strong className="text-cyan-400">{activeSet.name}</strong>
                </div>
              </div>

              {/* Highlighted Limited Edition Spotlight */}
              {filterCategory === 'all' || filterCategory === 'limited' ? (
                <div className="relative rounded-2xl p-5 border-2 border-pink-500/80 bg-gradient-to-r from-pink-950/40 via-purple-950/30 to-indigo-950/40 shadow-2xl overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl pointer-events-none"></div>

                  <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      {/* Nat 20 Emblem Preview */}
                      <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-pink-400/90 shadow-[0_0_20px_rgba(244,114,182,0.4)] bg-black shrink-0">
                        <img
                          src="/assets/aistudio/cc0f442c-0f3d-4d2c-8985-2bce9a339b73_1c20fda0.jpg"
                          alt="Limited Edition Cartoon Star"
                          className="w-full h-full object-contain p-1 group-hover:scale-110 transition-transform duration-300"
                        />
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[8px] font-mono text-pink-300 border border-pink-400/60 font-bold">
                          NAT 20
                        </span>
                      </div>

                      {/* Body Texture Thumbnail */}
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-pink-400/60 shadow shrink-0">
                        <img
                          src="/assets/aistudio/4d50bfb0-af66-4c26-a470-fb4af56ba078_e965020c.jpg"
                          alt="Rainbow Texture"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-pink-500 text-white shadow-lg shadow-pink-500/40">
                            ⭐ LIMITED EDITION ⭐
                          </span>
                          <span className="text-[10px] font-mono text-pink-300">
                            Prismatic Starfall Audio & VFX
                          </span>
                        </div>
                        <h3 className="font-display font-black text-xl text-white">
                          Starlight Comet Rainbow
                        </h3>
                        <p className="text-xs text-slate-300 max-w-lg leading-relaxed">
                          Cascading rainbow ribbons studded with silver stars. Crowned by the smiling shooting star Nat 20 crest with joyful celestial chime harp audio!
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          const rainbow = DICE_SETS.find(s => s.id === 'starlight_rainbow')!;
                          handleEquip(rainbow, e);
                        }}
                        className={`px-5 py-2.5 rounded-xl text-xs font-display font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all ${
                          currentSettings.setId === 'starlight_rainbow'
                            ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30'
                            : 'bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white hover:brightness-110 shadow-pink-500/30'
                        }`}
                      >
                        {currentSettings.setId === 'starlight_rainbow' ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Equipped</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Equip Limited Set</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Sets Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSets.map((set) => {
                  const isEquipped = currentSettings.setId === set.id;

                  return (
                    <div
                      key={set.id}
                      className={`bg-slate-900/90 border-2 rounded-2xl p-4 sm:p-5 space-y-3.5 transition-all shadow-md relative overflow-hidden group ${
                        isEquipped
                          ? 'border-cyan-400 bg-cyan-950/20 shadow-cyan-950/60'
                          : set.isLimitedEdition
                          ? 'border-pink-500/70 hover:border-pink-400'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {/* Top Badges & Title */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase border ${
                              set.rarity === 'Limited Edition'
                                ? 'bg-pink-950 text-pink-300 border-pink-500'
                                : set.rarity === 'Legendary'
                                ? 'bg-amber-950 text-amber-300 border-amber-500'
                                : set.rarity === 'Epic'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}>
                              {set.badge || set.rarity}
                            </span>

                            {set.isFeatured && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                Featured
                              </span>
                            )}
                          </div>

                          <h4 className="font-display font-bold text-base text-white group-hover:text-cyan-300 transition-colors">
                            {set.name}
                          </h4>
                          <span className="text-[11px] font-mono text-slate-400 block">
                            {set.subtitle}
                          </span>
                        </div>

                        {/* Texture / Emblem Previews */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {set.bodyTexture && (
                            <div className="w-11 h-11 rounded-lg overflow-hidden border border-slate-700 shadow" title="Body Facet Texture">
                              <img src={set.bodyTexture} alt={set.name} className="w-full h-full object-cover" />
                            </div>
                          )}
                          {set.nat20Emblem && (
                            <div className="w-11 h-11 rounded-lg overflow-hidden border border-amber-500/50 bg-black shadow" title="Nat 20 Custom Emblem">
                              <img src={set.nat20Emblem} alt="Nat 20 Emblem" className="w-full h-full object-contain p-0.5" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-slate-300 leading-relaxed font-sans line-clamp-2">
                        {set.description}
                      </p>

                      {/* Technical Specs & FX tags */}
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1 text-slate-300">
                            <Sparkles className="w-3 h-3 text-cyan-400" />
                            <span>VFX: {set.vfxEffect.replace('_', ' ')}</span>
                          </span>
                          <span className="flex items-center gap-1 text-slate-300">
                            <Volume2 className="w-3 h-3 text-amber-400" />
                            <span>SFX: {set.soundProfile.replace('_', ' ')}</span>
                          </span>
                        </div>

                        {/* Audio Test Button */}
                        <button
                          type="button"
                          onClick={() => handleTestSound(set.soundProfile)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
                          title="Preview impact hit sound"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>Preview SFX</span>
                        </button>
                      </div>

                      {/* Equip Button */}
                      <button
                        type="button"
                        onClick={(e) => handleEquip(set, e)}
                        className={`w-full py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow ${
                          isEquipped
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Currently Equipped</span>
                          </>
                        ) : (
                          <>
                            <Box className="w-4 h-4" />
                            <span>Equip {set.name}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* ============================================================ */
            /* CUSTOMIZER STUDIO VIEW                                       */
            /* ============================================================ */
            <div className="space-y-6">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="font-display font-bold text-base text-white">
                      Physical Sound Effects on Table Hit
                    </h3>
                    <p className="text-xs text-slate-400">
                      High-fidelity procedural impact thuds, tabletop rattles, and Nat 20 celebratory fanfares.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...currentSettings, soundEnabled: !currentSettings.soundEnabled })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition-all ${
                      currentSettings.soundEnabled
                        ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {currentSettings.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
                    <span>Sound: {currentSettings.soundEnabled ? 'ON' : 'MUTED'}</span>
                  </button>
                </div>

                {/* Sound Volume Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Master Impact Volume:</span>
                    <span className="font-bold text-white">{Math.round(currentSettings.soundVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={currentSettings.soundVolume}
                    onChange={(e) => onUpdateSettings({ ...currentSettings, soundVolume: parseFloat(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>

                {/* Sound Profiles */}
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">
                    Select Collision Acoustic Profile:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'starlight_magic', label: '✨ Starlight Magic', desc: 'Cosmic bell chime' },
                      { id: 'heavy_dragon', label: '🐉 Elder Drake', desc: 'Heavy bass thud' },
                      { id: 'ancient_stone', label: '🗿 Ancient Stone', desc: 'Granite crack' },
                      { id: 'crystal_harp', label: '🦄 Crystal Harp', desc: 'High chime resonance' },
                      { id: 'volcanic_blast', label: '🌋 Volcanic Lava', desc: 'Molten rock blast' },
                      { id: 'spectral_chime', label: '💀 Shadow Isles Mist', desc: 'Eerie arcane harmonic' },
                      { id: 'iron_clang', label: '⚔️ Iron Clang', desc: 'Heavy metal armor' },
                      { id: 'resin_classic', label: '⚪ Tabletop Resin', desc: 'Felt tray bounce' },
                    ].map((snd) => (
                      <button
                        key={snd.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ ...currentSettings, customSound: snd.id as DiceSoundProfile });
                          handleTestSound(snd.id as DiceSoundProfile);
                        }}
                        className={`p-2.5 rounded-xl text-left border text-xs transition-all ${
                          (currentSettings.customSound || activeSet.soundProfile) === snd.id
                            ? 'bg-cyan-950/80 border-cyan-400 text-white font-bold shadow'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="block">{snd.label}</span>
                        <span className="text-[10px] text-slate-500 font-normal">{snd.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fanfare Preview */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                  <span className="text-slate-400 font-mono">Test Critical Fanfare:</span>
                  <button
                    type="button"
                    onClick={() => handleTestNat20(currentSettings.customSound || activeSet.soundProfile)}
                    className="btn solid text-xs py-1.5 px-3 flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>Play Nat 20 Victory Chime</span>
                  </button>
                </div>
              </div>

              {/* Tabletop Impact VFX */}
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                <div>
                  <h3 className="font-display font-bold text-base text-white">
                    3D Tabletop Hit VFX & Particle Shockwave
                  </h3>
                  <p className="text-xs text-slate-400">
                    Sparks, shockwaves, and magical auras emitted on physical impact.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'rainbow_stardust', label: '🌈 Rainbow Stardust', desc: 'Multi-hue star sparkles' },
                    { id: 'dragon_embers', label: '✨ Dragon Embers', desc: 'Golden molten sparks' },
                    { id: 'golden_shockwave', label: '⚔️ Golden Shockwave', desc: 'Imperial radiant blast' },
                    { id: 'lich_lightning', label: '⚡ Black Mist Soul-Arc', desc: 'Spectral teal arcs' },
                    { id: 'celestial_glitter', label: '🦄 Celestial Glitter', desc: 'Moonlit diamond dust' },
                    { id: 'infernal_fire', label: '🔥 Infernal Pyre', desc: 'Blazing embers' },
                    { id: 'hellfire_void', label: '😈 Abyssal Hellfire', desc: 'Crimson dark embers' },
                    { id: 'clean_sparks', label: '⚪ Tabletop Sparks', desc: 'Subtle clean clicks' },
                  ].map((vfx) => (
                    <button
                      key={vfx.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...currentSettings, customVfx: vfx.id as DiceVfxEffect })}
                      className={`p-2.5 rounded-xl text-left border text-xs transition-all ${
                        (currentSettings.customVfx || activeSet.vfxEffect) === vfx.id
                          ? 'bg-amber-950/80 border-amber-400 text-white font-bold shadow'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block">{vfx.label}</span>
                      <span className="text-[10px] text-slate-500 font-normal">{vfx.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs font-mono text-slate-400">
            Active: <span className="text-white font-bold">{activeSet.name}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn solid text-xs py-2 px-6 bg-slate-100 hover:bg-white text-slate-950 font-bold"
          >
            Done & Roll Dice
          </button>
        </div>
      </div>
    </div>
  );
};
