import React from 'react';
import { useCampaign } from '../context/CampaignContext';
import { UiThemeColor, ParticleDensity, ParticleTypeOption } from '../types';

interface ThemeOption {
  id: UiThemeColor;
  name: string;
  gradient: string;
  badgeBg: string;
  desc: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'Silver',
    name: 'Mithril Silver & White (Default)',
    gradient: 'from-[#cbd5e1] via-[#ffffff] to-[#94a3b8]',
    badgeBg: 'bg-white text-slate-900',
    desc: 'Polished mithril silver and pure white radiance with subtle slate shadows.',
  },
  {
    id: 'Gold',
    name: 'Champagne Platinum',
    gradient: 'from-[#e2e8f0] via-[#ffffff] to-[#cbd5e1]',
    badgeBg: 'bg-[#e2e8f0] text-slate-900',
    desc: 'Luminous moonlight platinum with gleaming silver accents.',
  },
  {
    id: 'Red',
    name: 'Crimson Flame',
    gradient: 'from-[#e11d48] via-[#f43f5e] to-[#9f1239]',
    badgeBg: 'bg-[#f43f5e] text-white',
    desc: 'Fiery dragon crimson with blood-ruby highlights.',
  },
  {
    id: 'Blue',
    name: 'Arcane Sapphire',
    gradient: 'from-[#0284c7] via-[#38bdf8] to-[#0369a1]',
    badgeBg: 'bg-[#38bdf8] text-black',
    desc: 'Deep ocean blue with glowing sapphire arcane aura.',
  },
  {
    id: 'Green',
    name: 'Sylvan Emerald',
    gradient: 'from-[#10b981] via-[#34d399] to-[#047857]',
    badgeBg: 'bg-[#34d399] text-black',
    desc: 'Lush forest emerald with radiant nature vitality.',
  },
  {
    id: 'Purple',
    name: 'Void Amethyst',
    gradient: 'from-[#9333ea] via-[#c084fc] to-[#7e22ce]',
    badgeBg: 'bg-[#c084fc] text-black',
    desc: 'Mystical nether purple with shimmering shadow arcana.',
  },
  {
    id: 'Pink',
    name: 'Blossom Rose',
    gradient: 'from-[#ec4899] via-[#f472b6] to-[#be185d]',
    badgeBg: 'bg-[#f472b6] text-black',
    desc: 'Charming cherry blossom pink with rose quartz elegance.',
  },
  {
    id: 'Yellow',
    name: 'Sunfire Solar',
    gradient: 'from-[#ca8a04] via-[#facc15] to-[#a16207]',
    badgeBg: 'bg-[#facc15] text-black',
    desc: 'Radiant desert solar yellow with warm sunfire brilliance.',
  },
];

interface DensityOption {
  id: ParticleDensity;
  label: string;
  icon: string;
  desc: string;
}

const DENSITY_OPTIONS: DensityOption[] = [
  { id: 'none', label: 'Off', icon: '🚫', desc: 'No particles. Clean, static interface.' },
  { id: 'minimal', label: 'Minimal (Default)', icon: '✨', desc: 'Subtle, relaxing low particle count.' },
  { id: 'moderate', label: 'Moderate', icon: '🌟', desc: 'Balanced ambient particle density.' },
  { id: 'heavy', label: 'Heavy Storm', icon: '🎆', desc: 'Dense, energetic particle storm.' },
];

interface TypeOption {
  id: ParticleTypeOption;
  label: string;
  icon: string;
  desc: string;
}

const PARTICLE_TYPES: TypeOption[] = [
  { id: 'weather', label: 'Regional Weather', icon: '🌤️', desc: 'Auto-syncs with current World Clock season & weather' },
  { id: 'petals', label: 'Cherry Blossoms', icon: '🌸', desc: 'Drifting pink petals & green leaves' },
  { id: 'snow', label: 'Frost Flurries', icon: '❄️', desc: 'Falling ice crystals & snowflakes' },
  { id: 'leaves', label: 'Autumn Foliage', icon: '🍁', desc: 'Rustling orange & red autumn leaves' },
  { id: 'rain', label: 'Storm Rain', icon: '🌧️', desc: 'Falling rain streaks & thunder flashes' },
  { id: 'dust', label: 'Starlight Dust', icon: '⭐', desc: 'Floating cosmic starlight particles' },
  { id: 'embers', label: 'Solar Embers', icon: '🔥', desc: 'Rising fiery dragon sparks' },
  { id: 'runes', label: 'Arcane Runes', icon: '🔮', desc: 'Floating glowing elder runes' },
  { id: 'coins', label: 'Gold Coins', icon: '🪙', desc: 'Floating gold coin treasures' },
];

export const UiCustomizerTab: React.FC = () => {
  const { uiConfig, updateUiConfig, resetUiConfigToWeather } = useCampaign();

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header Banner */}
      <div className="bg-[var(--bg-elev)] border border-[var(--line-gold)] rounded-xl p-6 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-3.5 h-3.5 border border-[var(--gold)] transform rotate-45 shrink-0 bg-[var(--gold)]"></span>
            <h1 className="font-display font-bold text-2xl text-[var(--gold-bright)]">
              🎨 UI Theme & VFX Customizer
            </h1>
          </div>
          <p className="text-sm text-[var(--parchment-dim)]">
            Customize your interface color palette and control on-screen particle effects.
          </p>
        </div>

        <button
          onClick={resetUiConfigToWeather}
          className="px-4 py-2 bg-[var(--bg-elev-2)] hover:bg-[var(--line)] border border-[var(--gold)] text-[var(--gold-bright)] font-display text-xs font-bold uppercase tracking-wider rounded-lg shadow transition-transform hover:scale-105 flex items-center gap-2 shrink-0"
        >
          <span>🔄 Reset to Weather Defaults</span>
        </button>
      </div>

      {/* SECTION 1: UI Theme Color Palette */}
      <div className="bg-[var(--bg-elev)] border border-[var(--line)] rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[var(--gold)] flex items-center gap-2">
            <span>🎨 Interface Color Theme</span>
          </h2>
          <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
            Choose your preferred color theme. Applies instantly across all panels, borders, and buttons.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {THEME_OPTIONS.map((t) => {
            const isActive = uiConfig.themeColor === t.id;
            return (
              <button
                key={t.id}
                onClick={() => updateUiConfig({ themeColor: t.id })}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 relative overflow-hidden group ${
                  isActive
                    ? 'bg-[var(--bg-elev-2)] border-[var(--gold-bright)] shadow-[0_0_15px_rgba(212,175,55,0.25)] ring-1 ring-[var(--gold-bright)]'
                    : 'bg-[var(--bg)] border-[var(--line)] hover:border-[var(--gold-dim)] hover:bg-[var(--bg-elev-2)]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-full bg-gradient-to-tr ${t.gradient} shadow-md shrink-0 border border-white/20`} />
                    <span className={`font-display font-bold text-sm ${isActive ? 'text-[var(--gold-bright)]' : 'text-[var(--parchment)]'}`}>
                      {t.name}
                    </span>
                  </div>
                  {isActive && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${t.badgeBg}`}>
                      Active
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                  {t.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: VFX Particle Density */}
      <div className="bg-[var(--bg-elev)] border border-[var(--line)] rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[var(--gold)] flex items-center gap-2">
            <span>✨ Ambient Particle Density</span>
          </h2>
          <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
            Adjust or turn off falling ambient particles for a cleaner or more dramatic screen experience.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {DENSITY_OPTIONS.map((d) => {
            const isActive = uiConfig.particleDensity === d.id;
            return (
              <button
                key={d.id}
                onClick={() => updateUiConfig({ particleDensity: d.id })}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'bg-[var(--bg-elev-2)] border-[var(--gold-bright)] shadow-[0_0_12px_rgba(212,175,55,0.2)]'
                    : 'bg-[var(--bg)] border-[var(--line)] hover:border-[var(--gold-dim)] hover:bg-[var(--bg-elev-2)]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{d.icon}</span>
                    <span className={`font-display font-bold text-xs uppercase tracking-wider ${isActive ? 'text-[var(--gold-bright)]' : 'text-[var(--parchment)]'}`}>
                      {d.label}
                    </span>
                  </div>
                  {isActive && (
                    <span className="text-xs text-[var(--gold)]">✓</span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--parchment-dim)]">{d.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: Custom VFX Particle Style */}
      <div className="bg-[var(--bg-elev)] border border-[var(--line)] rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[var(--gold)] flex items-center gap-2">
            <span>🔮 Particle Style Selection</span>
          </h2>
          <p className="text-xs text-[var(--parchment-dim)] mt-0.5">
            Choose a specific particle effect or keep it on Regional Weather to sync with in-game seasons.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PARTICLE_TYPES.map((pt) => {
            const isActive = uiConfig.particleType === pt.id;
            return (
              <button
                key={pt.id}
                onClick={() => updateUiConfig({ particleType: pt.id })}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                  isActive
                    ? 'bg-[var(--bg-elev-2)] border-[var(--gold-bright)] shadow-[0_0_10px_rgba(212,175,55,0.2)]'
                    : 'bg-[var(--bg)] border-[var(--line)] hover:border-[var(--gold-dim)] hover:bg-[var(--bg-elev-2)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl shrink-0 p-1 bg-[var(--bg-elev)] rounded-lg border border-[var(--line)]">{pt.icon}</span>
                  <div>
                    <div className={`font-display font-bold text-xs ${isActive ? 'text-[var(--gold-bright)]' : 'text-[var(--parchment)]'}`}>
                      {pt.label}
                    </div>
                    <div className="text-[10px] text-[var(--parchment-dim)] line-clamp-1">
                      {pt.desc}
                    </div>
                  </div>
                </div>
                {isActive && (
                  <span className="px-2 py-0.5 bg-[var(--gold)] text-[var(--ink)] text-[10px] font-bold rounded uppercase">Active</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset Footer */}
      <div className="pt-4 flex justify-center">
        <button
          onClick={resetUiConfigToWeather}
          className="px-6 py-3 bg-gradient-to-r from-amber-800 to-[var(--gold)] hover:from-amber-700 hover:to-[var(--gold-bright)] text-[var(--ink)] font-display font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-transform hover:scale-105 flex items-center gap-2"
        >
          <span>🔄 Reset All Settings to Weather Defaults</span>
        </button>
      </div>
    </div>
  );
};
