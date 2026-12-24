import React, { useState } from 'react';
import { Character } from '../types';
import { X, Dice5, HelpCircle } from 'lucide-react';

interface BilgewaterDiceDuelMinigameProps {
  activeCharacter: Character;
  onUpdateCharacter: (updated: Character) => void;
  showToast: (msg: string) => void;
  triggerBurst: (x: number, y: number, opt?: any) => void;
  onClose?: () => void;
}

export const BilgewaterDiceDuelMinigame: React.FC<BilgewaterDiceDuelMinigameProps> = ({
  activeCharacter,
  onUpdateCharacter,
  showToast,
  triggerBurst,
  onClose,
}) => {
  const currentGold = activeCharacter.wallet?.goldGears || 0;
  const [selectedBet, setSelectedBet] = useState<number>(10);
  const [isRolling, setIsRolling] = useState(false);
  const [playerDice, setPlayerDice] = useState<number[]>([9, 7, 5]);
  const [houseDice, setHouseDice] = useState<number[]>([6, 4, 3]);
  const [duelResult, setDuelResult] = useState<{
    status: 'idle' | 'win' | 'lose' | 'tie' | 'jackpot';
    payout: number;
    message: string;
    details: string;
  }>({
    status: 'idle',
    payout: 0,
    message: 'Place your wager and roll Twisted Fate’s loaded nine-sided Serpent Dice!',
    details: 'May Lady Luck smile upon your table in Bilgewater.',
  });

  const [stats, setStats] = useState<{ wins: number; losses: number; ties: number; goldNet: number }>({
    wins: 0,
    losses: 0,
    ties: 0,
    goldNet: 0,
  });

  const [showRules, setShowRules] = useState(false);

  // Synthesize Web Audio dice sounds
  const playSound = (type: 'dice' | 'win' | 'jackpot' | 'lose') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      if (type === 'dice') {
        [320, 480, 260, 580].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.05);
          gain.gain.setValueAtTime(0.06, now + idx * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.05);
          osc.stop(now + idx * 0.05 + 0.15);
        });
      } else if (type === 'win') {
        [440, 554.37, 659.25, 880].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.12, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.55);
        });
      } else if (type === 'jackpot') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.1);
          gain.gain.setValueAtTime(0.18, now + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.8);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.1);
          osc.stop(now + idx * 0.1 + 0.85);
        });
      } else if (type === 'lose') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.4);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } catch {
      // Audio fallback
    }
  };

  const handleRollDice = (e?: React.MouseEvent) => {
    if (isRolling) return;
    if (currentGold < selectedBet) {
      showToast(`⚠️ Not enough Gold Gears! ${activeCharacter.name} only has ${currentGold} GG.`);
      return;
    }

    setIsRolling(true);
    playSound('dice');

    let count = 0;
    const interval = setInterval(() => {
      setPlayerDice([
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
      ]);
      setHouseDice([
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
      ]);
      count++;
      if (count >= 10) {
        clearInterval(interval);
      }
    }, 80);

    setTimeout(() => {
      clearInterval(interval);

      const pD = [
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
      ];
      const hD = [
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
        Math.floor(Math.random() * 9) + 1,
      ];

      setPlayerDice(pD);
      setHouseDice(hD);
      setIsRolling(false);

      const pSum = pD[0] + pD[1] + pD[2];
      const hSum = hD[0] + hD[1] + hD[2];

      const pNines = pD.filter(v => v === 9).length;
      const hNines = hD.filter(v => v === 9).length;

      const pTriple = pD[0] === pD[1] && pD[1] === pD[2];
      const hTriple = hD[0] === hD[1] && hD[1] === hD[2];

      if (pTriple && pD[0] === 9) {
        const payout = selectedBet * 5;
        const newGold = currentGold + payout;
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('jackpot');
        if (e) triggerBurst(e.clientX, e.clientY, { count: 35, spread: 80 });
        setDuelResult({
          status: 'jackpot',
          payout,
          message: '👑 GOLD CARD JACKPOT! TRIPLE NINES!',
          details: `Twisted Fate’s Golden 9 aligned on all three dice! You won ${payout} Gold Gears (5x Payout)!`,
        });
        setStats(prev => ({ ...prev, wins: prev.wins + 1, goldNet: prev.goldNet + payout }));
        showToast(`🎉 JACKPOT! Won ${payout} Gold Gears at Twisted Fate's Dice Table!`);
        return;
      }

      if (pTriple && !hTriple) {
        const payout = selectedBet * 3;
        const newGold = currentGold + payout;
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('win');
        if (e) triggerBurst(e.clientX, e.clientY, { count: 25, spread: 60 });
        setDuelResult({
          status: 'win',
          payout,
          message: `✨ LOADED TRIPLE! You rolled Three ${pD[0]}s!`,
          details: `House only scored ${hSum}. High Triple Victory! Won ${payout} Gold Gears (3x)!`,
        });
        setStats(prev => ({ ...prev, wins: prev.wins + 1, goldNet: prev.goldNet + payout }));
        showToast(`🎉 You won ${payout} Gold Gears with Three ${pD[0]}s!`);
        return;
      }

      if (hTriple && !pTriple) {
        const newGold = Math.max(0, currentGold - selectedBet);
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('lose');
        setDuelResult({
          status: 'lose',
          payout: 0,
          message: `💀 The House rolled Three ${hD[0]}s!`,
          details: `House wins automatically with Bilgewater triples. You lost ${selectedBet} Gold Gears.`,
        });
        setStats(prev => ({ ...prev, losses: prev.losses + 1, goldNet: prev.goldNet - selectedBet }));
        showToast(`House hit a triple! Lost ${selectedBet} Gold Gears.`);
        return;
      }

      if (pNines > hNines) {
        const mult = pNines === 2 ? 3 : 2;
        const payout = selectedBet * mult;
        const newGold = currentGold + payout;
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('win');
        if (e) triggerBurst(e.clientX, e.clientY, { count: 20, spread: 50 });
        setDuelResult({
          status: 'win',
          payout,
          message: `🎲 ${pNines} Serpent Nine${pNines > 1 ? 's' : ''} Rolled! You Win!`,
          details: `Lady Luck favored you over the House (${pSum} vs ${hSum}). Payout: +${payout} Gold Gears!`,
        });
        setStats(prev => ({ ...prev, wins: prev.wins + 1, goldNet: prev.goldNet + payout }));
        showToast(`🎲 Serpent Nine Victory! Won +${payout} Gold Gears!`);
        return;
      }

      if (hNines > pNines) {
        const newGold = Math.max(0, currentGold - selectedBet);
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('lose');
        setDuelResult({
          status: 'lose',
          payout: 0,
          message: `The House rolled ${hNines} Serpent Nine${hNines > 1 ? 's' : ''}!`,
          details: `The House held the lucky hand this roll. You lost ${selectedBet} Gold Gears.`,
        });
        setStats(prev => ({ ...prev, losses: prev.losses + 1, goldNet: prev.goldNet - selectedBet }));
        showToast(`House took the roll. Lost ${selectedBet} Gold Gears.`);
        return;
      }

      if (pSum > hSum) {
        const payout = selectedBet * 2;
        const newGold = currentGold + payout;
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('win');
        if (e) triggerBurst(e.clientX, e.clientY, { count: 18, spread: 45 });
        setDuelResult({
          status: 'win',
          payout,
          message: `🏆 Victory by High Pips! (${pSum} vs ${hSum})`,
          details: `Your sum of ${pSum} beats House's ${hSum}. Won +${payout} Gold Gears!`,
        });
        setStats(prev => ({ ...prev, wins: prev.wins + 1, goldNet: prev.goldNet + payout }));
        showToast(`🏆 Won ${payout} Gold Gears with sum ${pSum}!`);
      } else if (hSum > pSum) {
        const newGold = Math.max(0, currentGold - selectedBet);
        onUpdateCharacter({
          ...activeCharacter,
          wallet: { ...activeCharacter.wallet, goldGears: newGold },
        });
        playSound('lose');
        setDuelResult({
          status: 'lose',
          payout: 0,
          message: `House takes the round! (${hSum} vs ${pSum})`,
          details: `House pip sum of ${hSum} beats your ${pSum}. You lost ${selectedBet} Gold Gears.`,
        });
        setStats(prev => ({ ...prev, losses: prev.losses + 1, goldNet: prev.goldNet - selectedBet }));
        showToast(`Lost round. -${selectedBet} Gold Gears.`);
      } else {
        setDuelResult({
          status: 'tie',
          payout: selectedBet,
          message: `⚖️ Deadlock at ${pSum}! Wager Returned!`,
          details: 'Both sides rolled identical sums. The Bilgewater pot is pushed.',
        });
        setStats(prev => ({ ...prev, ties: prev.ties + 1 }));
        showToast(`It's a tie (${pSum})! Wager returned.`);
      }
    }, 900);
  };

  return (
    <div className="bg-[#12100e] border-2 border-amber-500/80 rounded-2xl p-4 sm:p-6 shadow-2xl relative overflow-hidden text-zinc-100 space-y-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#1c3829]/60 via-[#0a1811]/90 to-[#070d0a] pointer-events-none" />

      <div className="flex items-center justify-between border-b border-amber-600/40 pb-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-xl shadow">
            🎲
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-400 text-black font-bold">
                Bilgewater Table
              </span>
              <h3 className="font-display font-bold text-base sm:text-lg text-amber-200">
                Twisted Fate’s Serpent Dice Duel
              </h3>
            </div>
            <p className="text-xs text-zinc-400 font-mono">
              Active Champion: <strong className="text-amber-300">{activeCharacter.name}</strong> &bull; Wallet:{' '}
              <span className="text-amber-400 font-bold">{currentGold} GG</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRules(!showRules)}
            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs flex items-center gap-1 font-mono"
            title="Read Rules of Bilgewater Serpent Dice"
          >
            <HelpCircle className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Rules</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {showRules && (
        <div className="p-3.5 rounded-xl bg-stone-900/90 border border-amber-500/40 text-xs space-y-2 relative z-10 animate-fade-in">
          <div className="flex justify-between items-center text-amber-200 font-display font-bold">
            <span>Twisted Fate’s Loaded Odds (D9 Duel):</span>
            <span className="text-zinc-400 font-mono text-[11px]">3 Dice per Duel</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-zinc-300 text-[11px] font-sans">
            <li><strong>Triple 9s (Gold Card Jackpot)</strong>: 5x Payout! Instant Bilgewater triumph.</li>
            <li><strong>Any Triples (e.g. 7-7-7, 4-4-4)</strong>: 3x Payout! Beats any normal sum.</li>
            <li><strong>The Serpent Nine (9)</strong>: Each 9 rolled beats opponents with fewer 9s (2x to 3x Payout).</li>
            <li><strong>High Pip Sum</strong>: If no 9s or Triples, highest combined total wins (2x Payout).</li>
            <li><strong>Ties</strong>: Wager is safely returned to your wallet.</li>
          </ul>
        </div>
      )}

      <div className="relative z-10 p-4 sm:p-6 rounded-2xl bg-gradient-to-b from-[#0f2c1c] via-[#091f13] to-[#040e08] border-2 border-emerald-500/50 shadow-inner space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-zinc-400 flex items-center gap-1.5 font-bold">
              <span>🃏</span>
              <span>The House / Bilgewater Dealer:</span>
            </span>
            <span className="text-zinc-300 font-bold">
              Pips:{' '}
              <strong className="text-amber-300 text-sm">
                {isRolling ? '??' : houseDice[0] + houseDice[1] + houseDice[2]}
              </strong>
            </span>
          </div>

          <div className="flex justify-center gap-3 sm:gap-6 py-2">
            {houseDice.map((val, idx) => (
              <div
                key={idx}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center font-display font-extrabold text-2xl border-2 transition-all shadow-lg ${
                  isRolling
                    ? 'animate-spin border-zinc-500 bg-stone-800 text-zinc-400'
                    : val === 9
                    ? 'border-amber-400 bg-gradient-to-br from-amber-500 to-yellow-600 text-black ring-2 ring-amber-300'
                    : 'border-zinc-700 bg-stone-900 text-zinc-200'
                }`}
              >
                {isRolling ? '?' : val}
              </div>
            ))}
          </div>
        </div>

        <div className="py-2 border-y border-emerald-600/30 text-center">
          <div
            className={`inline-block px-4 py-1.5 rounded-full font-display font-bold text-xs sm:text-sm border shadow-md ${
              duelResult.status === 'jackpot'
                ? 'bg-amber-400 text-black border-amber-300 animate-bounce'
                : duelResult.status === 'win'
                ? 'bg-emerald-600 text-white border-emerald-400'
                : duelResult.status === 'lose'
                ? 'bg-rose-950/80 text-rose-300 border-rose-600'
                : duelResult.status === 'tie'
                ? 'bg-zinc-800 text-zinc-300 border-zinc-600'
                : 'bg-zinc-900/90 text-amber-200 border-amber-500/40'
            }`}
          >
            {duelResult.message}
          </div>
          <p className="text-[11px] text-zinc-400 font-mono mt-1">{duelResult.details}</p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-amber-200 flex items-center gap-1.5 font-bold">
              <span>🗡️</span>
              <span>{activeCharacter.name}&rsquo;s Roll:</span>
            </span>
            <span className="text-zinc-300 font-bold">
              Pips:{' '}
              <strong className="text-emerald-300 text-sm">
                {isRolling ? '??' : playerDice[0] + playerDice[1] + playerDice[2]}
              </strong>
            </span>
          </div>

          <div className="flex justify-center gap-3 sm:gap-6 py-2">
            {playerDice.map((val, idx) => (
              <div
                key={idx}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center font-display font-extrabold text-2xl border-2 transition-all shadow-xl ${
                  isRolling
                    ? 'animate-spin border-amber-400 bg-amber-950/60 text-amber-300'
                    : val === 9
                    ? 'border-amber-300 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 text-black ring-4 ring-amber-400/80 scale-105'
                    : 'border-emerald-500 bg-stone-900 text-emerald-200'
                }`}
              >
                {isRolling ? '?' : val}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <span className="text-xs font-mono text-zinc-400 shrink-0">Wager GG:</span>
          {[5, 10, 25, 50, 100].map(amt => (
            <button
              key={amt}
              type="button"
              disabled={isRolling}
              onClick={() => setSelectedBet(amt)}
              className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                selectedBet === amt
                  ? 'bg-amber-500 text-black border-amber-300 shadow'
                  : 'bg-zinc-900 text-zinc-300 hover:text-white border-zinc-700'
              }`}
            >
              {amt}g
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={isRolling || currentGold < selectedBet}
          onClick={(e) => handleRollDice(e)}
          className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition-all ${
            isRolling || currentGold < selectedBet
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 text-black hover:scale-105 active:scale-95'
          }`}
        >
          <Dice5 className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
          <span>{isRolling ? 'Rolling Serpent Dice...' : `Cast Wager (${selectedBet} GG)`}</span>
        </button>
      </div>

      <div className="relative z-10 border-t border-zinc-800 pt-2 flex flex-wrap items-center justify-between text-[11px] font-mono text-zinc-400 gap-2">
        <div className="flex items-center gap-3">
          <span>Wins: <strong className="text-emerald-400">{stats.wins}</strong></span>
          <span>Losses: <strong className="text-rose-400">{stats.losses}</strong></span>
          <span>Pushed: <strong className="text-zinc-300">{stats.ties}</strong></span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Session Net Gold Gears:</span>
          <span className={`font-bold ${stats.goldNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {stats.goldNet >= 0 ? `+${stats.goldNet}` : stats.goldNet} GG
          </span>
        </div>
      </div>
    </div>
  );
};
