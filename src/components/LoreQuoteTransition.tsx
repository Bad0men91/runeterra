import React, { useState, useEffect, useRef } from 'react';
import { getRandomQuote, RuneterraQuote } from '../data/runeterraQuotes';
import { Sparkles, ArrowRight, Shield } from 'lucide-react';

interface LoreQuoteTransitionProps {
  onComplete: () => void;
}

export const LoreQuoteTransition: React.FC<LoreQuoteTransitionProps> = ({ onComplete }) => {
  const [quote] = useState<RuneterraQuote>(() => getRandomQuote());
  const [secondsRemaining, setSecondsRemaining] = useState<number>(20);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
  const completedRef = useRef(false);

  const handleFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsFadingOut(true);
    setTimeout(() => {
      onComplete();
    }, 600);
  };

  // 20-second countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcut (Space, Enter, Escape) to skip transition immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        handleFinish();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Ambient sparkling hextech gold & cyan particles
  const sparkles = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: `${(i * 37) % 96 + 2}%`,
    top: `${(i * 53) % 90 + 5}%`,
    size: (i % 3) + 2,
    delay: (i * 0.4) % 4,
    duration: 3 + (i % 4),
    isCyan: i % 3 === 0,
  }));

  const progressPercent = ((20 - secondsRemaining) / 20) * 100;

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#050810] text-white flex flex-col justify-between p-6 sm:p-12 overflow-hidden transition-opacity duration-700 ${
        isFadingOut ? 'opacity-0 scale-105' : 'opacity-100 scale-100'
      }`}
      style={{
        backgroundImage: 'radial-gradient(ellipse at center, #0e192b 0%, #070d17 65%, #02050a 100%)',
      }}
    >
      {/* Hextech Gold & Cyan Sparkle Dust */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {sparkles.map((s) => (
          <div
            key={s.id}
            className={`absolute rounded-full opacity-60 animate-pulse pointer-events-none ${s.isCyan ? 'bg-cyan-300' : 'bg-amber-300'}`}
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
              boxShadow: s.isCyan
                ? '0 0 10px rgba(10, 200, 185, 0.8), 0 0 20px rgba(10, 200, 185, 0.4)'
                : '0 0 10px rgba(200, 155, 60, 0.8), 0 0 20px rgba(245, 158, 11, 0.4)',
            }}
          />
        ))}
      </div>

      {/* Top Header Row with Skip Button & Rune Sigil */}
      <div className="relative z-10 flex justify-between items-center w-full max-w-5xl mx-auto pt-2">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-cyan-300/90">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '9s' }} />
          <span>Chronicles of Runeterra</span>
        </div>

        <button
          onClick={handleFinish}
          className="group flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/80 hover:bg-amber-950/80 border border-amber-500/40 hover:border-cyan-400 text-xs font-mono text-amber-200 hover:text-white transition-all shadow-lg hover:shadow-cyan-500/20 active:scale-95 cursor-pointer"
          title="Skip lore transition and enter Runeterra immediately (Space or Enter)"
        >
          <span>Enter Runeterra</span>
          <span className="hidden sm:inline text-[10px] text-amber-400/60 font-mono">(Space)</span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-400 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Centerpiece: Shining Runeterra Quote */}
      <div className="relative z-10 my-auto max-w-4xl mx-auto text-center px-4 py-8">
        {/* Ancient Glowing Rune Symbol */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border border-cyan-400/40 bg-cyan-950/30 shadow-[0_0_30px_rgba(10,200,185,0.28)] mb-6 text-2xl font-serif text-amber-300 animate-pulse">
          <span>{quote.runeSymbol}</span>
        </div>

        {/* Shimmering Lore Quote Body */}
        <blockquote className="relative">
          <span className="block text-4xl sm:text-6xl font-serif text-amber-500/30 select-none -mb-4">“</span>

          <p
            className="text-2xl sm:text-4xl md:text-5xl font-serif font-medium leading-relaxed sm:leading-snug tracking-wide bg-gradient-to-r from-amber-200 via-cyan-100 to-amber-300 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(200,155,60,0.35)]"
            style={{
              textShadow: '0 0 40px rgba(10, 200, 185, 0.35)',
            }}
          >
            {quote.quote}
          </p>

          <span className="block text-4xl sm:text-6xl font-serif text-amber-500/30 select-none -mt-3">”</span>
        </blockquote>

        {/* Author Attribution with Gold Foil Sweep */}
        <div className="mt-8 flex flex-col items-center space-y-1.5">
          <div className="h-[1px] w-24 bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent mb-3" />
          <cite className="not-italic text-sm sm:text-base font-serif tracking-[0.15em] text-amber-300 uppercase font-semibold">
            &mdash; {quote.author}
          </cite>
          <span className="text-xs font-mono text-slate-400 tracking-wider">
            {quote.subtext}
          </span>
        </div>
      </div>

      {/* Bottom Progress Bar & Countdown Footer */}
      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center space-y-2 pb-2">
        <div className="flex justify-between items-center w-full text-[11px] font-mono text-amber-400/80 px-1">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3 h-3 text-cyan-400" />
            <span>Archives of the World Runes</span>
          </span>
          <span>Entering Runeterra in {secondsRemaining}s</span>
        </div>

        {/* Sleek Hextech Progress Bar */}
        <div className="w-full h-1 bg-slate-900 border border-amber-900/40 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-cyan-400 to-amber-200 shadow-[0_0_12px_rgba(10,200,185,0.8)] transition-all duration-1000 ease-linear rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p className="text-[10px] text-slate-500 font-mono tracking-widest uppercase pt-1">
          Click anywhere or press Space to begin immediately
        </p>
      </div>
    </div>
  );
};
