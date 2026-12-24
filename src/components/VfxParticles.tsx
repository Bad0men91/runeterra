import React, { useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { useTheme } from '../context/ThemeContext';
import { Sparkles, Crown, Zap } from 'lucide-react';

export const VfxParticles: React.FC = () => {
  const { particles, toastMessage, campaign, uiConfig, uiFlash } = useCampaign();
  const { theme, vfxDisabled } = useTheme();
  const weather = campaign?.worldClock?.weather || 'Clear';

  const density = uiConfig?.particleDensity || 'minimal';
  const particleType = uiConfig?.particleType || 'weather';

  // Subtle floating Hextech arcane motes (lightweight, compositor-only)
  const arcaneMotes = useMemo(() => {
    if (vfxDisabled || density === 'none' || theme === 'light') return [];
    const count = density === 'heavy' ? 16 : density === 'moderate' ? 11 : 7;
    return Array.from({ length: count }).map((_, i) => ({
      id: `hex-mote-${i}`,
      left: `${6 + ((i * 13.7) % 88)}%`,
      size: i % 3 === 0 ? 4 : 3,
      color: i % 2 === 0 ? '#0ac8b9' : '#c89b3c',
      duration: `${16 + (i % 6) * 3}s`,
      delay: `-${(i * 2.7) % 16}s`,
      drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 9)}px`,
    }));
  }, [vfxDisabled, density, theme]);

  // Ambient weather / custom particles
  const ambientItems = useMemo(() => {
    if (vfxDisabled || density === 'none') return [];

    let count = 12;
    if (density === 'minimal') count = 6;
    else if (density === 'moderate') count = 14;
    else if (density === 'heavy') count = 24;

    let activeMode: 'leaves' | 'snow' | 'petals' | 'rain' | 'embers' | 'dust' | 'runes' | 'coins' = 'dust';

    if (particleType === 'weather') {
      if (weather.includes('Snow')) activeMode = 'snow';
      else if (weather.includes('Rain') || weather.includes('Storm') || weather.includes('Mist')) activeMode = 'rain';
      else if (weather.includes('Clear') || weather.includes('Sun')) activeMode = 'petals';
      else if (weather.includes('Wind') || weather.includes('Autumn')) activeMode = 'leaves';
      else activeMode = 'dust';
    } else {
      activeMode = particleType as any;
    }

    const leavesColors = ['#d97706', '#b45309', '#c2410c', '#ea580c', '#854d0e', '#ca8a04'];
    const petalColors = ['#fbcfe8', '#f9a8d4', '#f472b6', '#fdf2f8', '#fecdd3'];
    const runeGlyphs = ['ᛟ', 'ᛊ', 'ᚦ', 'ᚱ', 'ᛇ', 'ᛉ', 'ᚹ', 'ᚨ'];

    return Array.from({ length: count }).map((_, i) => {
      const left = `${Math.random() * 98}%`;
      const delay = `-${Math.random() * 14}s`;
      const drift = `${(Math.random() - 0.5) * 90}px`;

      if (activeMode === 'leaves') {
        const duration = `${9 + Math.random() * 7}s`;
        const size = 12 + Math.random() * 8;
        const color = leavesColors[i % leavesColors.length];
        return { id: `amb-${i}`, mode: 'leaves', left, delay, duration, drift, size, color };
      }

      if (activeMode === 'snow') {
        const duration = `${7 + Math.random() * 6}s`;
        const size = 8 + Math.random() * 8;
        return { id: `amb-${i}`, mode: 'snow', left, delay, duration, drift, size, color: '#e0f2fe' };
      }

      if (activeMode === 'petals') {
        const duration = `${9 + Math.random() * 7}s`;
        const size = 8 + Math.random() * 6;
        const color = petalColors[i % petalColors.length];
        return { id: `amb-${i}`, mode: 'petals', left, delay, duration, drift, size, color };
      }

      if (activeMode === 'rain') {
        const duration = `${1.1 + Math.random() * 0.6}s`;
        const size = 16 + Math.random() * 12;
        return { id: `amb-${i}`, mode: 'rain', left, delay, duration, drift, size, color: '#38bdf8' };
      }

      if (activeMode === 'embers') {
        const duration = `${4.5 + Math.random() * 4}s`;
        const size = 3 + Math.random() * 3.5;
        return { id: `amb-${i}`, mode: 'embers', left, delay, duration, drift, size, color: '#f97316' };
      }

      if (activeMode === 'runes') {
        const duration = `${10 + Math.random() * 7}s`;
        const size = 13 + Math.random() * 7;
        const glyph = runeGlyphs[i % runeGlyphs.length];
        return { id: `amb-${i}`, mode: 'runes', left, delay, duration, drift, size, color: '#0ac8b9', glyph };
      }

      if (activeMode === 'coins') {
        const duration = `${6.5 + Math.random() * 4.5}s`;
        const size = 11 + Math.random() * 6;
        return { id: `amb-${i}`, mode: 'coins', left, delay, duration, drift, size, color: '#c89b3c' };
      }

      const duration = `${11 + Math.random() * 8}s`;
      const size = 3 + Math.random() * 3;
      return { id: `amb-${i}`, mode: 'dust', left, delay, duration, drift, size, color: '#c89b3c' };
    });
  }, [weather, density, particleType, vfxDisabled]);

  const showStormFlash = !vfxDisabled && particleType === 'weather' && weather.includes('Storm') && density !== 'none';

  return (
    <>
      {/* Subtle Hextech Floating Arcane Motes Layer */}
      {!vfxDisabled && arcaneMotes.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden" aria-hidden="true">
          {arcaneMotes.map((m) => (
            <span
              key={m.id}
              className="arcane-mote absolute rounded-full"
              style={
                {
                  left: m.left,
                  bottom: '-12px',
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  backgroundColor: m.color,
                  boxShadow: `0 0 10px ${m.color}`,
                  '--mote-dur': m.duration,
                  '--mote-delay': m.delay,
                  '--mote-dx': m.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Ambient Weather / Custom Particle Canvas Layer */}
      {!vfxDisabled && density !== 'none' && (
        <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden" aria-hidden="true">
          {showStormFlash && <div className="absolute inset-0 thunder-overlay pointer-events-none" />}

          {ambientItems.map((item) => {
            if (item.mode === 'leaves') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      top: '-30px',
                      width: `${item.size}px`,
                      height: `${item.size}px`,
                      animation: `leafFall ${item.duration} linear ${item.delay} infinite`,
                      '--drift': item.drift,
                    } as React.CSSProperties
                  }
                >
                  <svg viewBox="0 0 24 24" fill={item.color} className="w-full h-full opacity-75">
                    <path d="M12 2C9.5 6 5 8.5 3 13.5C5.5 15.5 8 15 10 18.5C11 20.5 11.5 22 12 22C12.5 22 13 20.5 14 18.5C16 15 18.5 15.5 21 13.5C19 8.5 14.5 6 12 2Z" />
                  </svg>
                </div>
              );
            }

            if (item.mode === 'snow') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      top: '-20px',
                      width: `${item.size}px`,
                      height: `${item.size}px`,
                      animation: `snowFall ${item.duration} linear ${item.delay} infinite`,
                      '--drift': item.drift,
                    } as React.CSSProperties
                  }
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="#e0f2fe" strokeWidth="1.5" className="w-full h-full opacity-80">
                    <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M4.93 19.07L19.07 4.93" />
                  </svg>
                </div>
              );
            }

            if (item.mode === 'petals') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      top: '-20px',
                      width: `${item.size}px`,
                      height: `${item.size * 1.4}px`,
                      backgroundColor: item.color,
                      borderRadius: '50% 0 50% 50%',
                      opacity: 0.72,
                      animation: `petalDrift ${item.duration} ease-in-out ${item.delay} infinite`,
                      '--drift': item.drift,
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (item.mode === 'rain') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      top: '-40px',
                      width: '1.5px',
                      height: `${item.size}px`,
                      backgroundColor: item.color,
                      opacity: 0.55,
                      transform: 'rotate(12deg)',
                      animation: `rainFall ${item.duration} linear ${item.delay} infinite`,
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (item.mode === 'embers') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      bottom: '-20px',
                      width: `${item.size}px`,
                      height: `${item.size}px`,
                      backgroundColor: item.color,
                      borderRadius: '50%',
                      boxShadow: '0 0 8px #ea580c',
                      animation: `emberRise ${item.duration} ease-out ${item.delay} infinite`,
                      '--drift': item.drift,
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (item.mode === 'runes') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      top: '-30px',
                      fontSize: `${item.size}px`,
                      color: item.color,
                      fontFamily: 'serif',
                      textShadow: '0 0 8px #0ac8b9',
                      animation: `runeFloat ${item.duration} ease-in-out ${item.delay} infinite`,
                      '--drift': item.drift,
                    } as React.CSSProperties
                  }
                >
                  {(item as any).glyph || 'ᛟ'}
                </div>
              );
            }

            if (item.mode === 'coins') {
              return (
                <div
                  key={item.id}
                  style={
                    {
                      position: 'absolute',
                      left: item.left,
                      top: '-30px',
                      width: `${item.size}px`,
                      height: `${item.size}px`,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle at 30% 30%, #fef08a, #c89b3c 60%, #785a28)',
                      border: '1px solid #fef08a',
                      animation: `coinFall ${item.duration} linear ${item.delay} infinite`,
                      '--drift': item.drift,
                    } as React.CSSProperties
                  }
                />
              );
            }

            return (
              <div
                key={item.id}
                style={
                  {
                    position: 'absolute',
                    left: item.left,
                    bottom: '-10px',
                    width: `${item.size}px`,
                    height: `${item.size}px`,
                    backgroundColor: item.color,
                    borderRadius: '50%',
                    opacity: 0.65,
                    boxShadow: '0 0 6px #c89b3c',
                    animation: `dustFloat ${item.duration} ease-in-out ${item.delay} infinite`,
                    '--drift': item.drift,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      )}

      {/* Click / Roll Burst Particle Overlay */}
      {!vfxDisabled && particles.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
          {particles.map((p) => (
            <span
              key={p.id}
              className="absolute rounded-full pointer-events-none"
              style={
                {
                  left: `${p.x}px`,
                  top: `${p.y}px`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: p.color,
                  boxShadow: `0 0 8px ${p.color}`,
                  transform: `translate(${p.dx}px, ${p.dy}px)`,
                  opacity: 0,
                  transition: 'transform 0.8s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.8s ease-out',
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Crisp Hextech Transition Flashes (Tab Switch, Dice Roll, Critical Hit, Level Up, Ultimate) */}
      {!vfxDisabled && uiFlash && (
        <div key={uiFlash.id} className="fixed inset-0 pointer-events-none z-[75] overflow-hidden" aria-hidden="true">
          {uiFlash.type === 'tab' && (
            <div className="absolute top-[61px] left-0 right-0 h-[2px] overflow-hidden">
              <div className="w-full h-full bg-gradient-to-r from-transparent via-[#0ac8b9] to-transparent animate-hextech-tab shadow-[0_0_14px_#0ac8b9]" />
            </div>
          )}

          {uiFlash.type === 'dice' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-40 h-40 rounded-full border-2 border-[#0ac8b9]/70 shadow-[0_0_32px_rgba(10,200,185,0.45)] animate-hextech-dice" />
            </div>
          )}

          {uiFlash.type === 'crit' && (
            <div className="absolute inset-0 animate-hextech-crit flex items-center justify-center">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.22)_0%,rgba(200,155,60,0.06)_45%,transparent_72%)]" />
              {uiFlash.label && (
                <div className="relative px-5 py-2 rounded border border-[#facc15] bg-[#010a13]/90 text-[#facc15] font-display font-bold text-lg sm:text-2xl tracking-widest uppercase shadow-[0_0_35px_rgba(250,204,21,0.55)] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#facc15]" />
                  <span>{uiFlash.label}</span>
                  <Sparkles className="w-5 h-5 text-[#facc15]" />
                </div>
              )}
            </div>
          )}

          {uiFlash.type === 'ultimate' && (
            <div className="absolute inset-0 animate-hextech-crit flex items-center justify-center">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.24)_0%,rgba(10,200,185,0.1)_48%,transparent_75%)]" />
              {uiFlash.label && (
                <div className="relative px-6 py-2.5 rounded border border-[#c084fc] bg-[#091428]/95 text-[#f0e6d2] font-display font-bold text-base sm:text-xl tracking-widest uppercase shadow-[0_0_35px_rgba(168,85,247,0.6)] flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#0ac8b9]" />
                  <span>{uiFlash.label}</span>
                </div>
              )}
            </div>
          )}

          {uiFlash.type === 'levelup' && (
            <div className="absolute inset-0 animate-hextech-levelup flex items-center justify-center">
              <div className="absolute inset-y-0 w-72 bg-gradient-to-t from-transparent via-[#c89b3c]/25 to-transparent blur-xl" />
              <div className="relative px-6 py-3 rounded border-2 border-[#c89b3c] bg-[#091428]/95 text-[#f0e6d2] font-display font-bold text-xl sm:text-2xl tracking-widest uppercase shadow-[0_0_40px_rgba(200,155,60,0.6)] flex items-center gap-2.5">
                <Crown className="w-6 h-6 text-[#facc15]" />
                <span>{uiFlash.label || 'LEVEL UP!'}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Brief Auto-Dismissing Hextech Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[120] bg-[#091428]/96 border border-[#c89b3c] text-[#f0e6d2] px-4 py-2 rounded shadow-[0_10px_30px_rgba(1,10,19,0.9),0_0_16px_rgba(10,200,185,0.22)] font-sans text-xs sm:text-sm font-medium flex items-center gap-2.5 animate-fade-in backdrop-blur-sm max-w-[92vw]">
          <span className="w-2 h-2 rounded-full bg-[#0ac8b9] shadow-[0_0_8px_#0ac8b9] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </>
  );
};
