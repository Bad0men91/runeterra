import React, { Suspense, lazy, useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Dices, Coins, X, Box } from 'lucide-react';

const ThreeDiceScene = lazy(() =>
  import('./ThreeDiceScene').then((m) => ({ default: m.ThreeDiceScene }))
);

const RUMORS = [
  "A Shuriman trade caravan out of Nashramae never arrived — a Xer'Sai burrower dragged it beneath the dunes.",
  "A Piltover Hextech courier swears an unstable Hexcore cracked open in the Zaun Sump last night.",
  "A Demacian noble offers a small fortune in Gold Gears for a stolen Petricite signet lost in the Shadow Isles.",
  "Freljordian Iceborn scouts report a Frost Drake nesting lower along the Rakelstake peaks than in a generation.",
  "A Bilgewater card-sharp won three hands of Twisted Fate's 21 in a row on sheer nerve and hasn't stopped grinning since.",
  "Word is an Ionian Kinkou envoy has sealed off a Spirit Blossom shrine deep in Navori.",
];

export const FloatingDiceWidget: React.FC = () => {
  const { triggerBurst, triggerUiFlash } = useCampaign();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'3d' | 'quick' | 'coin'>('3d');

  // Dice State
  const [sides, setSides] = useState<number>(20);
  const [count, setCount] = useState<number>(1);
  const [modifier, setModifier] = useState<number>(0);
  const [lastRoll, setLastRoll] = useState<{ total: number; breakdown: string; flavor?: string } | null>(null);

  // Coin State
  const [isFlipping, setIsFlipping] = useState(false);
  const [coinResult, setCoinResult] = useState<{ side: 'LUCK' | 'FATE'; flavor: string } | null>(null);

  const handleRollDice = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 10, spread: 40 });

    const rolls: number[] = [];
    for (let i = 0; i < count; i++) {
      rolls.push(1 + Math.floor(Math.random() * sides));
    }

    const sum = rolls.reduce((a, b) => a + b, 0);
    const total = sum + modifier;

    let flavor = '';
    if (sides === 20 && count === 1) {
      if (rolls[0] === 20) {
        flavor = 'Gold Card drawn! Lady Luck smiles on you — Critical Success!';
        triggerUiFlash('crit', 'NATURAL 20 · CRITICAL!');
      } else if (rolls[0] === 1) {
        flavor = 'Baron Nashor stirs in the pit! Critical Fumble!';
        triggerUiFlash('dice');
      } else {
        triggerUiFlash('dice');
      }
    } else {
      triggerUiFlash('dice');
    }

    const breakdown = `${count}d${sides}${modifier ? (modifier > 0 ? '+' : '') + modifier : ''} → [${rolls.join(', ')}]${modifier ? ` ${modifier > 0 ? '+' : ''}${modifier}` : ''}`;

    setLastRoll({ total, breakdown, flavor });
  };

  const handleFlipCoin = (e: React.MouseEvent) => {
    if (isFlipping) return;
    triggerBurst(e.clientX, e.clientY, { count: 14, spread: 50 });

    setIsFlipping(true);
    setCoinResult(null);

    setTimeout(() => {
      const isHeads = Math.random() < 0.5;
      const side = isHeads ? 'LUCK' : 'FATE';
      const rumor = RUMORS[Math.floor(Math.random() * RUMORS.length)];
      setCoinResult({ side, flavor: rumor });
      setIsFlipping(false);
    }, 1000);
  };

  return (
    <div className="fixed bottom-[70px] md:bottom-5 right-3.5 md:right-5 z-40">
      {/* FAB Panel */}
      {isOpen && (
        <div className="fixed inset-x-2 bottom-[132px] md:inset-auto md:absolute md:bottom-16 md:right-0 w-auto md:w-[400px] max-h-[72dvh] md:max-h-[calc(100vh-5.5rem)] flex flex-col bg-[#18181b] border border-[#27272a] text-zinc-100 rounded-xl shadow-2xl overflow-hidden animate-fade-in z-50">
          {/* Subtabs + Close Button */}
          <div className="flex items-center justify-between border-b border-[#27272a] text-xs shrink-0 bg-[#09090b]">
            <div className="flex flex-1">
              <button
                type="button"
                onClick={() => setActiveTab('3d')}
                className={`flex-1 py-2.5 text-center transition-colors flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                  activeTab === '3d'
                    ? 'text-zinc-100 border-zinc-400 bg-[#18181b] font-semibold'
                    : 'text-zinc-400 hover:text-white border-transparent'
                }`}
              >
                <Box className="w-3.5 h-3.5 text-zinc-400" /> 3D Arena
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('quick')}
                className={`flex-1 py-2.5 text-center transition-colors flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                  activeTab === 'quick'
                    ? 'text-zinc-100 border-zinc-400 bg-[#18181b] font-semibold'
                    : 'text-zinc-400 hover:text-white border-transparent'
                }`}
              >
                <Dices className="w-3.5 h-3.5 text-zinc-400" /> Quick Roll
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('coin')}
                className={`flex-1 py-2.5 text-center transition-colors flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                  activeTab === 'coin'
                    ? 'text-zinc-100 border-zinc-400 bg-[#18181b] font-semibold'
                    : 'text-zinc-400 hover:text-white border-transparent'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-zinc-400" /> Fate&apos;s Coin
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="Close dice widget"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Panel Body */}
          <div className="p-2.5 sm:p-3.5 space-y-2.5 overflow-y-auto flex-1">
            {activeTab === '3d' ? (
              <Suspense
                fallback={
                  <div className="py-12 text-center text-xs font-mono text-zinc-400">
                    Loading 3D Dice Arena...
                  </div>
                }
              >
                <ThreeDiceScene
                  selectedSides={sides}
                  onSidesChange={(s) => setSides(s)}
                  modifier={modifier}
                  triggerBurst={triggerBurst}
                  onRollComplete={(res) => {
                    if (res.roll === 20 && sides === 20) {
                      triggerUiFlash('crit', 'NATURAL 20 · CRITICAL!');
                    } else {
                      triggerUiFlash('dice');
                    }
                    triggerBurst(window.innerWidth - 100, window.innerHeight - 100, {
                      count: res.roll === 20 ? 30 : 12,
                      colors: res.roll === 20 ? ['#ffd700', '#10b981', '#ffffff'] : ['#0ac8b9', '#c89b3c'],
                    });
                  }}
                />
              </Suspense>
            ) : activeTab === 'quick' ? (
              <div className="space-y-3">
                {/* Dice Selector Grid */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[4, 6, 8, 10, 12, 20, 100].map((s) => (
                    <button
                      key={s}
                      onClick={() => setSides(s)}
                      className={`py-2 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
                        sides === s
                          ? 'bg-amber-600/30 text-amber-200 font-bold border-amber-500/60 shadow-sm'
                          : 'bg-[#09090b] text-zinc-300 border-[#27272a] hover:border-zinc-500 hover:text-white'
                      }`}
                    >
                      d{s}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Count</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={count}
                      onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 p-2 rounded-lg text-center font-mono text-sm focus:outline-none focus:border-amber-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">Modifier</label>
                    <input
                      type="number"
                      value={modifier}
                      onChange={(e) => setModifier(Number(e.target.value) || 0)}
                      className="w-full bg-[#09090b] border border-[#27272a] text-zinc-100 p-2 rounded-lg text-center font-mono text-sm focus:outline-none focus:border-amber-500/60"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRollDice}
                  className="w-full py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md active:scale-[0.99]"
                >
                  <Dices className="w-4 h-4 text-amber-400" />
                  <span>Roll {count}d{sides}{modifier !== 0 ? (modifier > 0 ? `+${modifier}` : modifier) : ''}</span>
                </button>

                {lastRoll && (
                  <div className="bg-[#09090b] border border-[#27272a] p-3 rounded-lg text-center space-y-1">
                    <div className="font-display font-bold text-2xl text-amber-300">{lastRoll.total}</div>
                    <div className="font-mono text-[11px] text-zinc-400">{lastRoll.breakdown}</div>
                    {lastRoll.flavor && (
                      <div className="text-xs text-amber-400 font-semibold italic">{lastRoll.flavor}</div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Twisted Fate's Coin Oracle */
              <div className="text-center space-y-4 py-2">
                <div className={`w-16 h-16 rounded-full border-2 border-amber-500/60 bg-[#09090b] text-amber-300 font-display font-black text-xs flex items-center justify-center mx-auto shadow-lg transition-transform duration-700 ${
                  isFlipping ? 'animate-spin' : ''
                }`}>
                  {isFlipping ? '...' : coinResult ? coinResult.side : '?'}
                </div>

                <button
                  type="button"
                  onClick={handleFlipCoin}
                  disabled={isFlipping}
                  className="w-full py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md active:scale-[0.99] disabled:opacity-50"
                >
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span>{isFlipping ? 'Flipping...' : 'Flip Twisted Fate\'s Coin'}</span>
                </button>

                {coinResult && (
                  <div className="space-y-1.5 text-xs text-zinc-200 bg-[#09090b] p-3 border border-[#27272a] rounded-lg">
                    <div className="font-display font-bold text-amber-400 uppercase tracking-wide">{coinResult.side}</div>
                    <p className="italic text-zinc-400 leading-relaxed">&ldquo;{coinResult.flavor}&rdquo;</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FAB Toggle Button */}
      <button
        id="fab-dice-button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 rounded-full bg-[#18181b] border border-[#27272a] hover:border-zinc-500 hover:bg-[#27272a] text-zinc-200 transition-colors flex items-center justify-center shadow-lg focus:outline-none focus:ring-1 focus:ring-zinc-400"
        aria-label="Toggle Floating Dice and Coin Widget"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Dices className="w-5 h-5" />}
      </button>
    </div>
  );
};
