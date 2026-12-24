import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Character } from '../types';
import { 
  Beer, Sparkles, Coins, Dices, Trophy, RefreshCw, 
  Flame, Skull, Play, Shield, User, HelpCircle, Check, Award, Hourglass, Gamepad2
} from 'lucide-react';
import { DowntimePastimesView } from './DowntimePastimesView';
import { BilgewaterDiceDuelMinigame } from './BilgewaterDiceDuelMinigame';
import { applyEternalDeltas } from '../data/campaignSystemsData';

interface Card {
  suit: 'Drakes' | 'Blades' | 'Crowns' | 'Runes';
  label: string;
  value: number;
}

export const TavernTab: React.FC = () => {
  const { characters, saveCharacters, showToast, triggerBurst } = useCampaign();

  // Active gambler character
  const [activeCharId, setActiveCharId] = useState<string>(characters[0]?.id || '');
  const activeChar = characters.find((c) => c.id === activeCharId) || characters[0];

  // Active game subtab: 'downtime' (Zero-Stakes Pastimes) | 'cards' | 'poros' | 'drinks' | 'serpent_dice'
  const [activeGame, setActiveGame] = useState<'downtime' | 'cards' | 'poros' | 'drinks' | 'serpent_dice'>('downtime');
  
  // Free Practice toggle (zero gold cost, safe for passing time between sessions)
  const [freePlayMode, setFreePlayMode] = useState<boolean>(false);

  // Character Gold Gears
  const charGold = activeChar?.wallet?.goldGears || 0;

  const updateCharacterGold = (delta: number) => {
    if (!activeChar) return;
    const nextGold = Math.max(0, charGold + delta);
    let unlockedCallout: string | null = null;
    const updated = characters.map((c) => {
      if (c.id !== activeChar.id) return c;
      let nextChar: Character = {
        ...c,
        wallet: {
          ...(c.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
          goldGears: nextGold,
        },
      };
      if (delta < 0) {
        const spent = Math.abs(delta);
        const { updatedChar, callouts } = applyEternalDeltas(nextChar, { tavernGoldSpent: spent });
        nextChar = updatedChar;
        if (callouts.length > 0) {
          const top = callouts[0];
          unlockedCallout = `✨ ETERNAL MILESTONE · ${top.characterName}: ${top.eternalLabel} reached ${top.milestoneValue.toLocaleString()}+ ${top.unit}!`;
        }
      }
      return nextChar;
    });
    saveCharacters(updated);
    if (unlockedCallout) {
      showToast(unlockedCallout);
    }
  };

  // ----------------------------------------------------
  // GAME 1: TWISTED FATE'S 21 (BILGEWATER CARDS)
  // ----------------------------------------------------
  const [cardWager, setCardWager] = useState<number>(25);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [cardGameStatus, setCardGameStatus] = useState<'betting' | 'playing' | 'player_bust' | 'dealer_bust' | 'player_win' | 'dealer_win' | 'push'>('betting');
  const [revealedDealer, setRevealedDealer] = useState<boolean>(false);

  const SUITS: Card['suit'][] = ['Drakes', 'Blades', 'Crowns', 'Runes'];

  const getSuitSymbol = (suit: Card['suit']) => {
    switch (suit) {
      case 'Drakes': return '🐉';
      case 'Blades': return '🗡️';
      case 'Crowns': return '👑';
      case 'Runes': return '🔮';
    }
  };

  const drawCard = (): Card => {
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    const roll = Math.floor(Math.random() * 13) + 1; // 1 to 13
    if (roll === 1) return { suit, label: 'Gold Card', value: 11 };
    if (roll === 11) return { suit, label: 'Shadow Blade', value: 10 };
    if (roll === 12) return { suit, label: 'Ascended', value: 10 };
    if (roll === 13) return { suit, label: 'Elder Drake', value: 10 };
    return { suit, label: `${roll}`, value: roll };
  };

  const calcScore = (hand: Card[]): number => {
    let score = hand.reduce((acc, c) => acc + c.value, 0);
    let aces = hand.filter((c) => c.label === 'Gold Card').length;
    while (score > 21 && aces > 0) {
      score -= 10;
      aces -= 1;
    }
    return score;
  };

  const startWyrmsEye = (e: React.MouseEvent) => {
    if (!freePlayMode && charGold < cardWager) {
      showToast('Not enough gold to place this wager! Toggle Free Practice for zero-stakes fun.');
      return;
    }
    triggerBurst(e.clientX, e.clientY, { count: 10, spread: 35 });
    if (!freePlayMode) {
      updateCharacterGold(-cardWager);
    }

    const p1 = drawCard();
    const p2 = drawCard();
    const d1 = drawCard();
    const d2 = drawCard();

    setPlayerHand([p1, p2]);
    setDealerHand([d1, d2]);
    setRevealedDealer(false);
    setCardGameStatus('playing');

    // Natural 21 check
    if (calcScore([p1, p2]) === 21) {
      setRevealedDealer(true);
      const dScore = calcScore([d1, d2]);
      if (dScore === 21) {
        setCardGameStatus('push');
        if (!freePlayMode) updateCharacterGold(cardWager);
        showToast('Both drew Destiny 21! Tie game — wager returned.');
      } else {
        const winAmount = Math.floor(cardWager * 2.5);
        setCardGameStatus('player_win');
        if (!freePlayMode) updateCharacterGold(winAmount);
        showToast(freePlayMode ? `🃏 Natural Gold Card 21! (Practice Score: +${winAmount})` : `🃏 Natural Gold Card 21! Won ${winAmount} Gold Gears!`);
      }
    }
  };

  const handleHit = () => {
    const card = drawCard();
    const nextHand = [...playerHand, card];
    setPlayerHand(nextHand);

    const score = calcScore(nextHand);
    if (score > 21) {
      setRevealedDealer(true);
      setCardGameStatus('player_bust');
      showToast('Red Card Bust! Hand went over 21.');
    }
  };

  const handleStand = () => {
    setRevealedDealer(true);
    let currentDealer = [...dealerHand];
    while (calcScore(currentDealer) < 17) {
      currentDealer.push(drawCard());
    }
    setDealerHand(currentDealer);

    const pScore = calcScore(playerHand);
    const dScore = calcScore(currentDealer);

    if (dScore > 21) {
      const payout = cardWager * 2;
      setCardGameStatus('dealer_bust');
      if (!freePlayMode) updateCharacterGold(payout);
      showToast(freePlayMode ? `Dealer Busted! Practice win +${payout} pts!` : `Dealer Busted! You won +${payout} Gold Gears!`);
    } else if (pScore > dScore) {
      const payout = cardWager * 2;
      setCardGameStatus('player_win');
      if (!freePlayMode) updateCharacterGold(payout);
      showToast(freePlayMode ? `Victory! Practice win +${payout} pts!` : `Victory! You won +${payout} Gold Gears!`);
    } else if (pScore < dScore) {
      setCardGameStatus('dealer_win');
      showToast('Twisted Fate wins this hand.');
    } else {
      setCardGameStatus('push');
      if (!freePlayMode) updateCharacterGold(cardWager);
      showToast('Stand-off! Wager pushed back.');
    }
  };

  // ----------------------------------------------------
  // GAME 2: PORO SNACK DERBY (BOARD & BETTING)
  // ----------------------------------------------------
  interface PoroRunner {
    id: string;
    name: string;
    color: string;
    icon: string;
    position: number;
    odds: string;
    multiplier: number;
    trait: string;
  }

  const [poros, setPoros] = useState<PoroRunner[]>([
    { id: 'k1', name: 'Braum’s Mustache Poro', color: '#38bdf8', icon: '❄️', position: 0, odds: '2:1', multiplier: 2, trait: 'Fast Freljordian sprint bursts' },
    { id: 'k2', name: 'Infernal Cinder Poro', color: '#f97316', icon: '🔥', position: 0, odds: '3:1', multiplier: 3, trait: 'Blazes past snack obstacles' },
    { id: 'k3', name: 'Hextech Clockwork Poro', color: '#eab308', icon: '⚙️', position: 0, odds: '4:1', multiplier: 4, trait: 'Steady wind-up stride' },
    { id: 'k4', name: 'Chem-Turbo Zaun Poro', color: '#a855f7', icon: '⚡', position: 0, odds: '6:1', multiplier: 6, trait: 'Wildcard: 25% shimmer triple burst' },
  ]);

  const [selectedPoroId, setSelectedPoroId] = useState<string>('k1');
  const [raceWager, setRaceWager] = useState<number>(20);
  const [raceState, setRaceState] = useState<'betting' | 'racing' | 'finished'>('betting');
  const [raceWinner, setRaceWinner] = useState<PoroRunner | null>(null);
  const [raceLog, setRaceLog] = useState<string[]>([]);

  const startPoroRace = (e: React.MouseEvent) => {
    if (!freePlayMode && charGold < raceWager) {
      showToast('Not enough Gold Gears to place race wager! Toggle Free Practice for zero-stakes fun.');
      return;
    }
    triggerBurst(e.clientX, e.clientY, { count: 12, spread: 40 });
    if (!freePlayMode) {
      updateCharacterGold(-raceWager);
    }

    setRaceState('racing');
    setRaceWinner(null);
    setRaceLog(['The Poro-Snax bell rings! Four fluffy Poros dash across the Howling Abyss bridge!']);

    const initial = poros.map((k) => ({ ...k, position: 0 }));
    setPoros(initial);

    let currentPoros = [...initial];
    const interval = setInterval(() => {
      currentPoros = currentPoros.map((k) => {
        let step = Math.floor(Math.random() * 3) + 1;
        if (k.id === 'k4' && Math.random() < 0.25) step += 3;
        if (k.id === 'k2' && Math.random() < 0.2) step += 2;

        const nextPos = Math.min(10, k.position + step);
        return { ...k, position: nextPos };
      });

      setPoros([...currentPoros]);

      const winners = currentPoros.filter((k) => k.position >= 10);
      if (winners.length > 0) {
        clearInterval(interval);
        const champion = winners[0];
        setRaceWinner(champion);
        setRaceState('finished');

        if (champion.id === selectedPoroId) {
          const winnings = raceWager * champion.multiplier;
          if (!freePlayMode) updateCharacterGold(winnings);
          showToast(freePlayMode ? `🏆 ${champion.name} won! Free practice score: +${winnings} pts (Zero GG risked).` : `🏆 ${champion.name} won the derby! Payout: +${winnings} Gold Gears!`);
        } else {
          showToast(`🏁 ${champion.name} took 1st place! Better luck next derby.`);
        }
      }
    }, 450);
  };

  // ----------------------------------------------------
  // TAVERN DRINKS MENU
  // ----------------------------------------------------
  const DRINKS = [
    { name: 'Gragas’s True-Ice Cask Ale', cost: 1, icon: '🍺', effect: '+5 Temporary HP for next encounter', desc: 'Legendary Freljordian brew chilled with a shard of True Ice.' },
    { name: 'Bilgewater Kraken Spiced Grog', cost: 2, icon: '🍷', effect: 'Advantage on next Charisma or Intimidation check', desc: 'Fiery dockside rum infused with Serpent Isles citrus and cloves.' },
    { name: 'Ionian Spirit Blossom Tea', cost: 1, icon: '🍵', effect: 'Advantage on Wisdom saves & calm mind for 4 hours', desc: 'Steeped from sacred Placidium blossoms harvested at dawn.' },
    { name: 'Tahm Kench’s Velvet Bayou Elixir', cost: 5, icon: '✨', effect: 'Grants +1 Luck Reroll on any d20 check', desc: 'Suspiciously smooth golden tonic served at high-stakes tables.' },
  ];

  const handleOrderDrink = (drink: typeof DRINKS[0], e: React.MouseEvent) => {
    if (charGold < drink.cost) {
      showToast('Not enough gold to buy this round!');
      return;
    }
    triggerBurst(e.clientX, e.clientY, { count: 8, colors: ['#ffd700', '#f59e0b'] });
    updateCharacterGold(-drink.cost);
    showToast(`🍺 Enjoyed a mug of ${drink.name}! (${drink.effect})`);
  };

  return (
    <div className="space-y-4 animate-fade-in text-[var(--parchment)]">
      {/* Tavern Header & Character Selector */}
      <div className="bg-[var(--bg)] border-2 border-[var(--gold)] rounded-2xl p-4 sm:p-5 shadow-2xl relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/60 flex items-center justify-center text-xl shadow">
              🍺
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-[var(--gold-bright)]">
                The Slaughter Docks Tavern & Bilgewater Den
              </h2>
              <p className="text-xs text-[var(--parchment-dim)]">
                High-stakes Bilgewater card tables, Poro Snack derbies, Serpent Dice, and Gragas&apos;s legendary brews
              </p>
            </div>
          </div>

          {/* Active Gambler Wallet */}
          <div className="flex items-center gap-2 p-2 px-3 rounded-xl bg-[var(--bg-elev-2)] border border-[var(--line)] font-mono text-xs">
            <User className="w-4 h-4 text-[var(--gold)]" />
            <select
              value={activeChar?.id || ''}
              onChange={(e) => setActiveCharId(e.target.value)}
              className="bg-transparent text-[var(--parchment)] font-bold focus:outline-none cursor-pointer"
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                  {c.name} ({c.wallet?.goldGears || 0} GG)
                </option>
              ))}
            </select>
            <span className="text-[var(--gold-bright)] font-bold flex items-center gap-1 pl-2 border-l border-[var(--line)]">
              <Coins className="w-3.5 h-3.5" />
              <span>{charGold} Gold Gears</span>
            </span>
          </div>
        </div>

        {/* Game Navigation Subtabs */}
        <div className="flex flex-wrap items-center gap-2 pt-3 text-xs font-display uppercase tracking-wider">
          <button
            type="button"
            onClick={() => setActiveGame('downtime')}
            className={`px-3.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              activeGame === 'downtime'
                ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold-bright)] shadow'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Hourglass className="w-3.5 h-3.5 text-amber-400" />
            <span>⏳ Zero-Stakes Pastimes</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Downtime</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('cards')}
            className={`px-3.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              activeGame === 'cards'
                ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold-bright)] shadow'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <span>🃏 Twisted Fate&apos;s 21</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('poros')}
            className={`px-3.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              activeGame === 'poros'
                ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold-bright)] shadow'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <span>🏁 Poro Snack Derby</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('drinks')}
            className={`px-3.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              activeGame === 'drinks'
                ? 'bg-[var(--gold)] text-[var(--ink)] font-bold border-[var(--gold-bright)] shadow'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <span>🍺 Gragas&apos;s Cask & Brews</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('serpent_dice')}
            className={`px-3.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              activeGame === 'serpent_dice'
                ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-stone-950 font-bold border-amber-300 shadow'
                : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
            }`}
          >
            <Dices className="w-3.5 h-3.5 text-amber-300" />
            <span>🎲 Serpent Dice Duel</span>
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-950/60 text-amber-200 border border-amber-500/40">NEW</span>
          </button>

          {/* Zero-Stakes Free Play Toggle */}
          <div className="sm:ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFreePlayMode(!freePlayMode);
                showToast(!freePlayMode ? 'Free Practice Mode ON: No gold will be wagered or lost.' : 'Free Practice Mode OFF: Standard wagers apply.');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-all flex items-center gap-1.5 ${
                freePlayMode
                  ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 shadow-sm'
                  : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)] hover:text-white'
              }`}
              title="Practice cards and race without betting or risking character gold"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero-Gold Practice: {freePlayMode ? 'ACTIVE' : 'OFF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* GAME 0: DOWNTIME ZERO-STAKES PASTIMES */}
      {activeGame === 'downtime' && (
        <DowntimePastimesView
          activeChar={activeChar}
          charGold={charGold}
          onUpdateGold={updateCharacterGold}
        />
      )}

      {/* GAME 1: TWISTED FATE'S 21 */}
      {activeGame === 'cards' && (
        <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
            <div>
              <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
                Twisted Fate&apos;s 21 (Bilgewater Cards)
              </h3>
              <p className="text-xs text-[var(--parchment-dim)]">
                Draw Runeterra fate cards to hit 21 without busting. Gold Cards (Aces) count as 1 or 11.
              </p>
            </div>

            {/* Wager Selector */}
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-[var(--parchment-dim)]">Wager:</span>
              {[10, 25, 50, 100].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={cardGameStatus === 'playing'}
                  onClick={() => setCardWager(amt)}
                  className={`px-2.5 py-1 rounded border transition-colors ${
                    cardWager === amt
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
                  }`}
                >
                  {amt} GG
                </button>
              ))}
            </div>
          </div>

          {/* Table Felt Area */}
          <div className="bg-[#0f172a] border-2 border-amber-900/50 rounded-2xl p-6 min-h-[260px] flex flex-col justify-between space-y-6 shadow-inner">
            {/* Dealer Row */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-mono text-slate-400">
                <span>Twisted Fate (Bilgewater Dealer)</span>
                <span>Score: {revealedDealer ? calcScore(dealerHand) : '?'}</span>
              </div>
              <div className="flex items-center gap-2.5 min-h-[80px]">
                {dealerHand.map((c, idx) => (
                  <div
                    key={idx}
                    className={`w-16 h-24 rounded-lg p-2 flex flex-col justify-between font-serif border shadow-lg ${
                      idx === 1 && !revealedDealer
                        ? 'bg-red-950 border-red-800 text-transparent select-none'
                        : 'bg-stone-100 text-slate-900 border-amber-400'
                    }`}
                  >
                    {idx === 1 && !revealedDealer ? (
                      <div className="h-full flex items-center justify-center text-red-500 font-bold text-xs font-mono">
                        🃏 HIDDEN
                      </div>
                    ) : (
                      <>
                        <div className="text-xs font-bold leading-none">{c.label}</div>
                        <div className="text-center text-xl">{getSuitSymbol(c.suit)}</div>
                        <div className="text-right text-[10px] font-mono leading-none">{c.suit}</div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Middle Result Notice */}
            {cardGameStatus !== 'betting' && cardGameStatus !== 'playing' && (
              <div className="text-center py-2 animate-fade-in">
                <span className={`inline-block px-4 py-1.5 rounded-full text-xs font-mono font-bold border ${
                  cardGameStatus === 'player_win' || cardGameStatus === 'dealer_bust'
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                    : cardGameStatus === 'push'
                    ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                    : 'bg-rose-950/80 border-rose-400 text-rose-200'
                }`}>
                  {cardGameStatus === 'player_win' && '🎉 VICTORY! Hand Won'}
                  {cardGameStatus === 'dealer_bust' && '🔥 DEALER BUSTED! You Win'}
                  {cardGameStatus === 'player_bust' && '💀 RED CARD BUST! Over 21'}
                  {cardGameStatus === 'dealer_win' && '🪙 House Wins this Hand'}
                  {cardGameStatus === 'push' && '⚖️ Stand-off! Wager Pushed'}
                </span>
              </div>
            )}

            {/* Player Row */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-mono text-[var(--gold-bright)]">
                <span>{activeChar.name}&apos;s Hand</span>
                <span>Score: {calcScore(playerHand)}</span>
              </div>
              <div className="flex items-center gap-2.5 min-h-[80px]">
                {playerHand.map((c, idx) => (
                  <div
                    key={idx}
                    className="w-16 h-24 rounded-lg p-2 flex flex-col justify-between font-serif bg-stone-100 text-slate-900 border border-amber-400 shadow-lg animate-fade-in"
                  >
                    <div className="text-xs font-bold leading-none">{c.label}</div>
                    <div className="text-center text-xl">{getSuitSymbol(c.suit)}</div>
                    <div className="text-right text-[10px] font-mono leading-none">{c.suit}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--line)]">
            {cardGameStatus === 'betting' || cardGameStatus === 'player_win' || cardGameStatus === 'dealer_win' || cardGameStatus === 'player_bust' || cardGameStatus === 'dealer_bust' || cardGameStatus === 'push' ? (
              <button
                type="button"
                onClick={startWyrmsEye}
                className="btn small solid text-xs py-2 px-5 flex items-center gap-1.5 font-bold"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Deal Hand ({cardWager} GG)</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleHit}
                  className="btn small solid text-xs py-2 px-4 bg-blue-600 hover:bg-blue-500"
                >
                  Hit (Draw Card)
                </button>
                <button
                  type="button"
                  onClick={handleStand}
                  className="btn small solid text-xs py-2 px-4 bg-emerald-600 hover:bg-emerald-500"
                >
                  Stand (Hold Score)
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* GAME 2: PORO SNACK DERBY */}
      {activeGame === 'poros' && (
        <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
            <div>
              <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
                Howling Abyss Poro Snack Derby
              </h3>
              <p className="text-xs text-[var(--parchment-dim)]">
                Place your bet on a racing Poro. Watch them dash across the bridge for the golden Poro-Snax!
              </p>
            </div>

            {/* Wager input */}
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-[var(--parchment-dim)]">Wager:</span>
              {[10, 20, 50].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={raceState === 'racing'}
                  onClick={() => setRaceWager(amt)}
                  className={`px-2.5 py-1 rounded border transition-colors ${
                    raceWager === amt
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-[var(--bg-elev-2)] border-[var(--line)] text-[var(--parchment-dim)]'
                  }`}
                >
                  {amt} GG
                </button>
              ))}
            </div>
          </div>

          {/* Poro Pick Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {poros.map((k) => (
              <div
                key={k.id}
                onClick={() => raceState !== 'racing' && setSelectedPoroId(k.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1 ${
                  selectedPoroId === k.id
                    ? 'border-[var(--gold)] bg-[var(--gold)]/10 ring-1 ring-[var(--gold)]'
                    : 'border-[var(--line)] bg-[var(--bg-elev-2)] opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-lg">{k.icon}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-[var(--gold-bright)] font-bold">
                    Odds {k.odds}
                  </span>
                </div>
                <div className="font-display font-bold text-xs text-[var(--gold-bright)]">{k.name}</div>
                <div className="text-[10px] text-[var(--parchment-dim)]">{k.trait}</div>
              </div>
            ))}
          </div>

          {/* Racetrack */}
          <div className="bg-[#090d16] border-2 border-stone-800 rounded-2xl p-4 space-y-3 font-mono">
            {poros.map((k) => {
              const percent = (k.position / 10) * 100;
              return (
                <div key={k.id} className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span>{k.icon}</span>
                      <strong className={selectedPoroId === k.id ? 'text-[var(--gold-bright)]' : 'text-slate-300'}>
                        {k.name} {selectedPoroId === k.id && '(Your Bet)'}
                      </strong>
                    </span>
                    <span>Tile {k.position}/10</span>
                  </div>
                  <div className="w-full h-4 rounded-full bg-slate-900 border border-slate-700 relative overflow-hidden">
                    <div
                      className="h-full transition-all duration-300 flex items-center justify-end pr-1 text-[10px]"
                      style={{ width: `${Math.max(8, percent)}%`, backgroundColor: k.color }}
                    >
                      {k.icon}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--line)]">
            <button
              type="button"
              disabled={raceState === 'racing'}
              onClick={startPoroRace}
              className={`btn small solid text-xs py-2 px-5 flex items-center gap-1.5 font-bold ${
                raceState === 'racing' ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>{raceState === 'racing' ? 'Poros Dashing Across Bridge...' : `Start Derby (${raceWager} GG Bet)`}</span>
            </button>
          </div>
        </div>
      )}

      {/* GAME 3: GRAGAS'S CASK & BREWS */}
      {activeGame === 'drinks' && (
        <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-5 space-y-4 shadow-sm">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--gold-bright)]">
              Runeterra Tavern Brews & Buffs
            </h3>
            <p className="text-xs text-[var(--parchment-dim)]">
              Order iconic Runeterra drinks from the cellar for temporary roleplay bonuses and adventuring stamina.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DRINKS.map((drink) => (
              <div
                key={drink.name}
                className="p-3.5 bg-[var(--bg-elev-2)] border border-[var(--line)] hover:border-[var(--gold)]/60 rounded-xl space-y-2 transition-all flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{drink.icon}</span>
                      <h4 className="font-display font-bold text-sm text-[var(--gold-bright)]">
                        {drink.name}
                      </h4>
                    </div>
                    <span className="text-xs font-mono text-[var(--gold)] font-bold">
                      {drink.cost} GG
                    </span>
                  </div>
                  <p className="text-xs text-[var(--parchment-dim)] leading-relaxed">
                    {drink.desc}
                  </p>
                  <div className="text-[11px] font-mono text-emerald-300 bg-emerald-950/40 p-1.5 rounded border border-emerald-500/30">
                    ✨ Effect: {drink.effect}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleOrderDrink(drink, e)}
                  className="btn small solid w-full text-xs py-1.5 mt-2 flex items-center justify-center gap-1.5"
                >
                  <Beer className="w-3.5 h-3.5" />
                  <span>Order Round ({drink.cost} GG)</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GAME 4: TWISTED FATE'S SERPENT DICE DUEL */}
      {activeGame === 'serpent_dice' && (
        <div className="bg-[var(--bg)] border border-[var(--line)] rounded-xl p-4 shadow-sm">
          <BilgewaterDiceDuelMinigame
            activeCharacter={activeChar}
            onUpdateCharacter={(updated) => saveCharacters(characters.map(c => c.id === updated.id ? updated : c))}
            showToast={showToast}
            triggerBurst={triggerBurst}
          />
        </div>
      )}
    </div>
  );
};
