import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Sparkles, Compass, Flame, Dices, RefreshCw, Trophy, 
  HelpCircle, Shuffle, Volume2, VolumeX, Award, Copy, Check, Target, 
  Music, Layers, ShoppingBag, Coins, Play, Square, Repeat, Trash2, Eye, X
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import { Character } from '../types';
import { playDiceImpactSound, playNat20Celebration } from '../utils/diceAudio';
import { 
  ARCANA_CARDS, CARD_PACKS, ArcanaCardDef, CardPackOffer, CollectedCard, CardRarity 
} from '../data/arcanaCardsData';
import { 
  getLuteAudioContext, pluckLuteNote, strumLuteChord, LUTE_STRINGS, LUTE_CHORDS, 
  PRESET_SONGS, LuteNoteEvent 
} from '../utils/luteAudio';

interface DowntimePastimesViewProps {
  activeChar?: Character;
  charGold?: number;
  onUpdateGold?: (delta: number) => void;
}

const BANTER_TOPICS: string[] = [
  "Who in the party would your character trust with their last healing potion?",
  "Describe the strangest meal or road ration your adventurer has ever eaten.",
  "What is one secret your character hasn't told the rest of the company yet?",
  "What would your character do if they woke up tomorrow with 10,000 Gold Gears?",
  "What legendary beast or villain in Runeterra does your character secretly dread encountering?",
  "What small personal keepsake does your character carry in their pouch from home?",
  "Recall the most embarrassing mistake your adventurer made before joining this party.",
  "If the party were ambushed tonight, who takes the first watch and who oversleeps?",
  "What title or epitaph does your character hope the bards sing about them in 50 years?",
  "Which companion in the party would your character want by their side in an inescapable pit?",
  "What superstition does your character cling to despite knowing better?",
  "If your character could change their profession or trade for one year, what would they choose?",
];

const RUNIC_THEMES = [
  { id: 'obsidian', name: 'Elder Obsidian', bg: 'bg-slate-950 border-amber-500/40 text-amber-300', glow: 'shadow-[0_0_12px_rgba(245,158,11,0.25)]' },
  { id: 'frost', name: 'Glacial Frost', bg: 'bg-cyan-950 border-cyan-400/50 text-cyan-200', glow: 'shadow-[0_0_12px_rgba(34,211,238,0.25)]' },
  { id: 'astral', name: 'Celestial Astral', bg: 'bg-purple-950 border-purple-400/50 text-purple-200', glow: 'shadow-[0_0_12px_rgba(168,85,247,0.25)]' },
  { id: 'magma', name: 'Infernal Magma', bg: 'bg-rose-950 border-rose-500/50 text-orange-200', glow: 'shadow-[0_0_12px_rgba(244,63,94,0.25)]' },
];

const RUNIC_PAIRS = ['🐉', '🗡️', '🛡️', '💀', '🧪', '⭐', '👑', '🔮'];

export const DowntimePastimesView: React.FC<DowntimePastimesViewProps> = ({
  activeChar,
  charGold: propGold,
  onUpdateGold,
}) => {
  const { characters, saveCharacters, showToast, triggerBurst, setActiveSection } = useCampaign();

  const currentCharacter = activeChar || characters[0];
  const charGold = propGold !== undefined ? propGold : (currentCharacter?.wallet?.goldGears || 0);

  const updateGold = (delta: number) => {
    if (onUpdateGold) {
      onUpdateGold(delta);
    } else if (currentCharacter) {
      const nextGold = Math.max(0, charGold + delta);
      const updated = characters.map((c) =>
        c.id === currentCharacter.id
          ? {
              ...c,
              wallet: {
                ...(c.wallet || { goldGears: 0, silverSerpents: 0, bronzeCogs: 0, hexCrystals: 0, noxianMarks: 0 }),
                goldGears: nextGold,
              },
            }
          : c
      );
      saveCharacters(updated);
    }
  };

  // Main Activity subtab
  const [activeActivity, setActiveActivity] = useState<'tarot' | 'lute' | 'darts' | 'runic' | 'banter'>('tarot');

  // ========================================================
  // 1. DECK OF FATES: ARCANUM TCG COLLECTION & PACK OPENING
  // ========================================================
  const [tarotSubtab, setTarotSubtab] = useState<'reading' | 'binder' | 'packs'>('reading');
  const [drawnReading, setDrawnReading] = useState<ArcanaCardDef[]>([]);
  const [isDrawingTarot, setIsDrawingTarot] = useState(false);
  const [inspectedCard, setInspectedCard] = useState<ArcanaCardDef | null>(null);

  // Card Binder state (persisted to localStorage)
  const storageKey = `runeterra_card_binder_${currentCharacter?.id || 'party'}`;
  const [collectedCards, setCollectedCards] = useState<CollectedCard[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    // Starter cards: 3 complimentary cards to begin the binder
    return [
      { instanceId: 'init-1', cardId: 'arc-0', obtainedDate: 'Campaign Start', isFoil: false, mintNumber: 104 },
      { instanceId: 'init-2', cardId: 'arc-8', obtainedDate: 'Campaign Start', isFoil: true, mintNumber: 42 },
      { instanceId: 'init-3', cardId: 'arc-1', obtainedDate: 'Campaign Start', isFoil: false, mintNumber: 88 },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(collectedCards));
    } catch (e) {}
  }, [collectedCards, storageKey]);

  // Pack Opening Modal & States
  const [openingPack, setOpeningPack] = useState<CardPackOffer | null>(null);
  const [packCards, setPackCards] = useState<ArcanaCardDef[]>([]);
  const [revealedPackCardIdxs, setRevealedPackCardIdxs] = useState<number[]>([]);
  const [isRippingPack, setIsRippingPack] = useState(false);

  // Daily Free Reading
  const drawTarotReading = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 18, colors: ['#a855f7', '#38bdf8', '#ffd700'] });
    setIsDrawingTarot(true);

    setTimeout(() => {
      const shuffled = [...ARCANA_CARDS].sort(() => 0.5 - Math.random());
      const selected = [shuffled[0], shuffled[1], shuffled[2]];
      setDrawnReading(selected);
      setIsDrawingTarot(false);
      showToast('🔮 The Fates reveal the Threefold Reading!');
    }, 450);
  };

  useEffect(() => {
    if (drawnReading.length === 0) {
      const shuffled = [...ARCANA_CARDS].sort(() => 0.5 - Math.random());
      setDrawnReading([shuffled[0], shuffled[1], shuffled[2]]);
    }
  }, []);

  // Claim drawn card to collection
  const handleClaimCard = (card: ArcanaCardDef, e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 14, colors: ['#ffd700', '#38bdf8'] });
    const isFoil = card.rarity === 'mythic' || card.rarity === 'epic' || Math.random() < 0.25;
    const newEntry: CollectedCard = {
      instanceId: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cardId: card.id,
      obtainedDate: new Date().toLocaleDateString(),
      isFoil,
      mintNumber: Math.floor(Math.random() * 500) + 1,
    };
    setCollectedCards(prev => [newEntry, ...prev]);
    showToast(`✨ Added "${card.name}" to your Arcana Binder!`);
  };

  // Buy & Open Booster Pack
  const handleBuyPack = (pack: CardPackOffer, e: React.MouseEvent) => {
    if (charGold < pack.cost) {
      showToast(`Not enough Gold Gears! "${pack.name}" requires ${pack.cost} GG.`);
      return;
    }
    triggerBurst(e.clientX, e.clientY, { count: 15, colors: ['#ffd700', '#f59e0b'] });
    updateGold(-pack.cost);
    setOpeningPack(pack);
    setIsRippingPack(true);
    setRevealedPackCardIdxs([]);

    // Generate 3 random cards tailored to pack rarity rules
    const pool = [...ARCANA_CARDS];
    const generated: ArcanaCardDef[] = [];
    for (let i = 0; i < pack.cardCount; i++) {
      if (i === 0 && pack.guaranteedRarity) {
        const eligible = pool.filter(c => {
          if (pack.guaranteedRarity === 'rare') return c.rarity === 'rare' || c.rarity === 'epic' || c.rarity === 'mythic';
          if (pack.guaranteedRarity === 'epic') return c.rarity === 'epic' || c.rarity === 'mythic';
          return true;
        });
        generated.push(eligible[Math.floor(Math.random() * eligible.length)] || pool[0]);
      } else {
        generated.push(pool[Math.floor(Math.random() * pool.length)]);
      }
    }
    setPackCards(generated);

    setTimeout(() => {
      setIsRippingPack(false);
      playNat20Celebration('starlight_magic', 0.6);
    }, 800);
  };

  const handleRevealPackCard = (idx: number, e: React.MouseEvent) => {
    if (revealedPackCardIdxs.includes(idx)) return;
    triggerBurst(e.clientX, e.clientY, { count: 12, colors: ['#a855f7', '#38bdf8'] });
    const card = packCards[idx];
    if (card.rarity === 'mythic' || card.rarity === 'epic') {
      playNat20Celebration('starlight_magic', 0.8);
    } else {
      playDiceImpactSound(1.0, 'crystal_harp', 0.7);
    }

    setRevealedPackCardIdxs(prev => [...prev, idx]);

    // Automatically deposit card into binder
    const newEntry: CollectedCard = {
      instanceId: `pack-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      cardId: card.id,
      obtainedDate: new Date().toLocaleDateString(),
      isFoil: card.rarity === 'mythic' || Math.random() < 0.35,
      mintNumber: Math.floor(Math.random() * 500) + 1,
    };
    setCollectedCards(prev => [newEntry, ...prev]);
  };

  // Sell Card back to Vendor for Gold
  const handleSellCard = (instanceId: string, card: ArcanaCardDef, isFoil: boolean, e: React.MouseEvent) => {
    const saleValue = isFoil ? Math.floor(card.baseValue * 1.5) : card.baseValue;
    triggerBurst(e.clientX, e.clientY, { count: 10, colors: ['#ffd700'] });
    updateGold(saleValue);
    setCollectedCards(prev => prev.filter(c => c.instanceId !== instanceId));
    showToast(`🪙 Sold "${card.name}" to Barkeep for +${saleValue} Gold!`);
  };

  // Rarity Styling Helpers
  const getRarityBadge = (rarity: CardRarity, isFoil?: boolean) => {
    switch (rarity) {
      case 'mythic':
        return 'bg-gradient-to-r from-amber-400 via-rose-400 to-cyan-300 text-slate-950 font-black shadow-[0_0_10px_rgba(251,191,36,0.5)]';
      case 'epic':
        return 'bg-purple-900/90 text-purple-200 border border-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.4)]';
      case 'rare':
        return 'bg-amber-900/90 text-amber-200 border border-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.3)]';
      case 'uncommon':
        return 'bg-emerald-900/90 text-emerald-200 border border-emerald-400';
      default:
        return 'bg-slate-800 text-slate-300 border border-slate-600';
    }
  };

  const getCardBorder = (rarity: CardRarity, isFoil?: boolean) => {
    if (isFoil || rarity === 'mythic') {
      return 'border-2 border-amber-300/80 shadow-[0_0_18px_rgba(251,191,36,0.35)]';
    }
    switch (rarity) {
      case 'epic': return 'border-2 border-purple-500/80 shadow-[0_0_14px_rgba(168,85,247,0.3)]';
      case 'rare': return 'border-2 border-amber-500/80 shadow-[0_0_10px_rgba(245,158,11,0.25)]';
      case 'uncommon': return 'border-2 border-emerald-500/60';
      default: return 'border-2 border-slate-700';
    }
  };

  // ========================================================
  // 2. BARD'S LUTE: VISUAL LUTE, SOUNDBOARD, RECORD & PLAYBACK
  // ========================================================
  const [activeLuteString, setActiveLuteString] = useState<string | null>(null);
  const [activeLuteChord, setActiveLuteChord] = useState<string | null>(null);

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordStartTime, setRecordStartTime] = useState<number>(0);
  const [recordedEvents, setRecordedEvents] = useState<LuteNoteEvent[]>([]);
  const [recordTimerSeconds, setRecordTimerSeconds] = useState(0);

  // Playback State
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const playbackTimeoutRefs = useRef<number[]>([]);

  // Recording elapsed timer
  useEffect(() => {
    let interval: any = null;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordTimerSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setRecordTimerSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const triggerStringPluck = (strDef: typeof LUTE_STRINGS[0]) => {
    pluckLuteNote(strDef.freq, 0.75, 1.5);
    setActiveLuteString(strDef.id);
    setTimeout(() => setActiveLuteString(null), 300);

    if (isRecording) {
      const offset = Date.now() - recordStartTime;
      setRecordedEvents(prev => [...prev, { note: strDef.note, type: 'string', time: offset }]);
    }
  };

  const triggerChordStrum = (chordKey: string) => {
    strumLuteChord(chordKey, 0.85);
    setActiveLuteChord(chordKey);
    setTimeout(() => setActiveLuteChord(null), 350);

    if (isRecording) {
      const offset = Date.now() - recordStartTime;
      setRecordedEvents(prev => [...prev, { note: chordKey, type: 'chord', time: offset }]);
    }
  };

  const startRecording = () => {
    // Ensure audio context unlocked
    getLuteAudioContext();
    setIsRecording(true);
    setRecordStartTime(Date.now());
    setRecordedEvents([]);
    showToast('⏺ Recording started! Pluck strings or chords to compose.');
  };

  const stopRecording = () => {
    setIsRecording(false);
    showToast(`⏹ Recording saved! ${recordedEvents.length} notes captured.`);
  };

  const clearRecording = () => {
    stopPlayback();
    setRecordedEvents([]);
    showToast('🗑 Recorded ballad cleared.');
  };

  const stopPlayback = () => {
    playbackTimeoutRefs.current.forEach(t => clearTimeout(t));
    playbackTimeoutRefs.current = [];
    setIsPlayingBack(false);
    setActiveLuteString(null);
    setActiveLuteChord(null);
  };

  const playSongEvents = (events: LuteNoteEvent[], loop: boolean = false) => {
    if (events.length === 0) {
      showToast('No notes to play! Record a song first or pick a preset.');
      return;
    }
    stopPlayback();
    setIsPlayingBack(true);

    const totalDuration = events[events.length - 1].time + 1000;

    events.forEach(ev => {
      const t = window.setTimeout(() => {
        if (ev.type === 'chord') {
          strumLuteChord(ev.note, 0.8);
          setActiveLuteChord(ev.note);
          setTimeout(() => setActiveLuteChord(null), 350);
        } else {
          const str = LUTE_STRINGS.find(s => s.note === ev.note);
          if (str) {
            pluckLuteNote(str.freq, 0.75, 1.4);
            setActiveLuteString(str.id);
            setTimeout(() => setActiveLuteString(null), 300);
          }
        }
      }, ev.time);
      playbackTimeoutRefs.current.push(t);
    });

    // Schedule finish or loop
    const finishTimer = window.setTimeout(() => {
      if (loop && isPlayingBack) {
        playSongEvents(events, true);
      } else {
        setIsPlayingBack(false);
      }
    }, totalDuration);
    playbackTimeoutRefs.current.push(finishTimer);
  };

  // ========================================================
  // 3. TAVERN DARTS: ANIMATED THROWING TRAJECTORY
  // ========================================================
  const [dartThrowsLeft, setDartThrowsLeft] = useState(3);
  const [dartScore, setDartScore] = useState(0);
  const [reticlePos, setReticlePos] = useState(50); // 0 to 100
  const [isDartFlying, setIsDartFlying] = useState(false);
  const [flyingDartPos, setFlyingDartPos] = useState<{ x: number; y: number } | null>(null);
  const [embeddedDarts, setEmbeddedDarts] = useState<Array<{ id: number; x: number; y: number; pts: number }>>([]);
  const [lastThrowResult, setLastThrowResult] = useState<{ pts: number; label: string } | null>(null);

  // Reticle oscillation
  useEffect(() => {
    if (isDartFlying) return;
    let forward = true;
    const interval = setInterval(() => {
      setReticlePos((prev) => {
        if (prev >= 94) forward = false;
        else if (prev <= 6) forward = true;
        return forward ? prev + 3.2 : prev - 3.2;
      });
    }, 28);
    return () => clearInterval(interval);
  }, [isDartFlying]);

  const handleThrowDart = (e: React.MouseEvent) => {
    if (dartThrowsLeft <= 0 || isDartFlying) return;
    setIsDartFlying(true);

    const lockedPos = reticlePos; // 0 to 100
    const distFromCenter = Math.abs(50 - lockedPos); // 0 (bullseye) to 50 (outer)

    let pts = 0;
    let label = '';
    if (distFromCenter <= 4) {
      pts = 100;
      label = '🎯 PERFECT BULLSEYE! (100 pts)';
    } else if (distFromCenter <= 14) {
      pts = 60;
      label = 'Inner Ring! (60 pts)';
    } else if (distFromCenter <= 28) {
      pts = 30;
      label = 'Outer Board! (30 pts)';
    } else {
      pts = 10;
      label = 'Wall Graze (10 pts)';
    }

    // Target coordinates on the 200x200 board (Center is x=100, y=100)
    // LockedPos maps roughly across the horizontal plane with a small organic vertical wobble
    const targetX = 20 + (lockedPos / 100) * 160;
    const verticalJitter = (Math.random() - 0.5) * (distFromCenter * 1.2);
    const targetY = 100 + verticalJitter;

    // Launch flying dart animation
    setFlyingDartPos({ x: targetX, y: targetY });

    // Throw audio (Whoosh)
    playDiceImpactSound(0.7, 'crystal_harp', 0.4);

    setTimeout(() => {
      // Dart hits board: impact sound & board shockwave
      if (pts === 100) {
        playNat20Celebration('starlight_magic', 0.85);
        triggerBurst(e.clientX, e.clientY, { count: 24, colors: ['#ffd700', '#ffffff', '#f59e0b'] });
      } else {
        playDiceImpactSound(1.2, 'ancient_stone', 0.7);
      }

      setEmbeddedDarts(prev => [...prev, { id: Date.now(), x: targetX, y: targetY, pts }]);
      setDartScore(prev => prev + pts);
      setDartThrowsLeft(prev => prev - 1);
      setLastThrowResult({ pts, label });
      setIsDartFlying(false);
      setFlyingDartPos(null);
    }, 450);
  };

  const resetDarts = () => {
    setDartThrowsLeft(3);
    setDartScore(0);
    setEmbeddedDarts([]);
    setLastThrowResult(null);
  };

  // ========================================================
  // 4. DRAGON'S GAMBIT: VISUAL RUNIC MEMORY MATCH
  // ========================================================
  const [runicCards, setRunicCards] = useState<Array<{ id: number; symbol: string; isFlipped: boolean; isMatched: boolean }>>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [runicMoves, setRunicMoves] = useState(0);
  const [runicMatches, setRunicMatches] = useState(0);
  const [runicCombo, setRunicCombo] = useState(0);
  const [activeRunicTheme, setActiveRunicTheme] = useState(RUNIC_THEMES[0]);

  const startRunicGame = () => {
    const pairs = [...RUNIC_PAIRS, ...RUNIC_PAIRS];
    const shuffled = pairs
      .sort(() => 0.5 - Math.random())
      .map((symbol, idx) => ({
        id: idx,
        symbol,
        isFlipped: false,
        isMatched: false,
      }));
    setRunicCards(shuffled);
    setFlippedIndices([]);
    setRunicMoves(0);
    setRunicMatches(0);
    setRunicCombo(0);
  };

  useEffect(() => {
    startRunicGame();
  }, []);

  const handleTileClick = (idx: number, e: React.MouseEvent) => {
    if (flippedIndices.length === 2 || runicCards[idx].isFlipped || runicCards[idx].isMatched) return;

    // Tile flip sound
    playDiceImpactSound(0.6, 'ancient_stone', 0.4);

    const nextCards = [...runicCards];
    nextCards[idx].isFlipped = true;
    setRunicCards(nextCards);

    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setRunicMoves(prev => prev + 1);
      const [firstIdx, secondIdx] = nextFlipped;

      if (nextCards[firstIdx].symbol === nextCards[secondIdx].symbol) {
        // Matched!
        setTimeout(() => {
          triggerBurst(e.clientX, e.clientY, { count: 16, colors: ['#ffd700', '#10b981'] });
          playDiceImpactSound(1.1, 'crystal_harp', 0.7);
          nextCards[firstIdx].isMatched = true;
          nextCards[secondIdx].isMatched = true;
          setRunicCards([...nextCards]);
          setFlippedIndices([]);
          setRunicCombo(prev => prev + 1);
          setRunicMatches(prev => {
            const next = prev + 1;
            if (next === 8) {
              playNat20Celebration('starlight_magic', 0.9);
              showToast('🏆 Runic Master! All 8 ancient runes conquered!');
            }
            return next;
          });
        }, 280);
      } else {
        // Not matched
        setRunicCombo(0);
        setTimeout(() => {
          nextCards[firstIdx].isFlipped = false;
          nextCards[secondIdx].isFlipped = false;
          setRunicCards([...nextCards]);
          setFlippedIndices([]);
        }, 850);
      }
    }
  };

  // ========================================================
  // 5. CAMPFIRE BANTER WHEEL
  // ========================================================
  const [currentPrompt, setCurrentPrompt] = useState<string>(BANTER_TOPICS[0]);
  const [isSpinningPrompt, setIsSpinningPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const spinBanterWheel = (e: React.MouseEvent) => {
    triggerBurst(e.clientX, e.clientY, { count: 14, spread: 35 });
    playDiceImpactSound(0.8, 'crystal_harp', 0.5);
    setIsSpinningPrompt(true);
    setCopiedPrompt(false);

    let counter = 0;
    const interval = setInterval(() => {
      setCurrentPrompt(BANTER_TOPICS[Math.floor(Math.random() * BANTER_TOPICS.length)]);
      counter++;
      if (counter > 8) {
        clearInterval(interval);
        setIsSpinningPrompt(false);
      }
    }, 60);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(currentPrompt);
    setCopiedPrompt(true);
    showToast('📜 Copied campfire topic to clipboard!');
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <div className="space-y-4 text-[var(--parchment)]">
      {/* Downtime Pastimes Header & Wallet Bar */}
      <div className="bg-slate-900/95 border-2 border-slate-700 rounded-2xl p-4 sm:p-5 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-500/50 flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>EXPANDED DOWNTIME SUITE</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/40">
                100% Free Core Play · Optional Card Vendor
              </span>
            </div>

            <h3 className="font-display font-black text-lg sm:text-2xl text-white tracking-wide">
              The Adventurer’s Downtime Haven
            </h3>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Pass time between campaign sessions! Play acoustic lute ballads with recording playback, throw animated darts, match runic tablets, and collect & trade the Deck of Fates Arcana TCG.
            </p>
          </div>

          {/* Quick Wallet & Collection Count */}
          <div className="flex items-center gap-3 bg-slate-950/90 border border-slate-800 p-2.5 px-3.5 rounded-xl text-xs font-mono">
            <div className="text-slate-400">
              Hero: <strong className="text-white">{currentCharacter?.name}</strong>
            </div>
            <div className="text-amber-400 font-bold flex items-center gap-1 pl-2 border-l border-slate-800">
              <Coins className="w-3.5 h-3.5" />
              <span>{charGold} Gold</span>
            </div>
            <div className="text-purple-300 font-bold flex items-center gap-1 pl-2 border-l border-slate-800">
              <Layers className="w-3.5 h-3.5" />
              <span>{collectedCards.length} Cards</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Activity Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs font-mono pb-1">
        {[
          { id: 'tarot', label: '🔮 Deck of Fates', desc: 'Arcana TCG & Prophecies' },
          { id: 'lute', label: '🪕 Bard’s Lute', desc: 'Acoustic Sound & Recorder' },
          { id: 'darts', label: '🎯 Tavern Darts', desc: 'Animated Throwing Range' },
          { id: 'runic', label: '🧩 Elder Drake’s Gambit', desc: '3D Runic Match' },
          { id: 'banter', label: '🔥 Campfire Banter', desc: 'Roleplay Prompts' },
        ].map((act) => (
          <button
            key={act.id}
            type="button"
            onClick={() => setActiveActivity(act.id as any)}
            className={`px-3.5 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 border font-display tracking-wider ${
              activeActivity === act.id
                ? 'bg-slate-200 text-slate-950 font-bold border-white shadow-md'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
          >
            <span>{act.label}</span>
          </button>
        ))}
      </div>

      {/* ======================================================== */}
      {/* 1. DECK OF FATES: ARCANUM TCG TRADING CARDS             */}
      {/* ======================================================== */}
      {activeActivity === 'tarot' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-5">
          {/* Deck of Fates Sub-Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-display font-black text-base sm:text-lg text-white flex items-center gap-2">
                <span>The Deck of Fates: Arcana Collection</span>
                <span className="text-xs font-mono text-purple-400 font-normal">Collectible Trading Cards</span>
              </h4>
              <p className="text-xs text-slate-400">
                Collect, inspect, and sell high-rarity Arcana trading cards. Draw daily fortunes or buy booster folios!
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono">
              <button
                type="button"
                onClick={() => setTarotSubtab('reading')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  tarotSubtab === 'reading' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                🔮 Daily Prophecy
              </button>
              <button
                type="button"
                onClick={() => setTarotSubtab('binder')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  tarotSubtab === 'binder' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>My Binder ({collectedCards.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTarotSubtab('packs')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  tarotSubtab === 'packs' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Booster Shop</span>
              </button>
            </div>
          </div>

          {/* SUBTAB A: DAILY PROPHECY READING */}
          {tarotSubtab === 'reading' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-300">
                  Daily Campfire Reading: <strong className="text-purple-300">Past · Present · Horizon</strong>
                </div>
                <button
                  type="button"
                  disabled={isDrawingTarot}
                  onClick={drawTarotReading}
                  className="btn solid text-xs py-1.5 px-3 flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isDrawingTarot ? 'animate-spin' : ''}`} />
                  <span>Shuffle & Draw (Free)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {drawnReading.map((card, idx) => {
                  const timelineTitles = ['Past Foundation', 'Present Crossroads', 'Horizon Prophecy'];
                  return (
                    <div
                      key={idx}
                      className={`bg-slate-950 rounded-2xl p-4 flex flex-col justify-between space-y-3 relative overflow-hidden group transition-all hover:scale-[1.02] ${getCardBorder(card.rarity)}`}
                    >
                      {/* Top Bar */}
                      <div className="flex justify-between items-center text-[10px] font-mono border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-slate-400">{timelineTitles[idx]}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getRarityBadge(card.rarity)}`}>
                          {card.rarity}
                        </span>
                      </div>

                      {/* Card Frame Visual */}
                      <div className="text-center py-2 space-y-1 relative">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 transition-transform">
                          {card.symbol}
                        </div>
                        <span className="text-[10px] font-mono text-purple-400 block pt-1">
                          Arcana {card.arcanaNum} · {card.element}
                        </span>
                        <h5 className="font-display font-black text-base text-white">
                          {card.name}
                        </h5>
                        <p className="text-xs italic text-slate-400">
                          &ldquo;{card.aspect}&rdquo;
                        </p>
                      </div>

                      {/* Prophecy */}
                      <div className="p-2.5 bg-slate-900/90 rounded-xl border border-slate-800 text-xs text-slate-300 font-serif leading-relaxed">
                        {card.prophecy}
                      </div>

                      {/* Claim Button */}
                      <div className="pt-1 flex items-center justify-between border-t border-slate-800/80">
                        <span className="text-[10px] font-mono text-amber-400">
                          Resell: {card.baseValue} GP
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleClaimCard(card, e)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-purple-600 text-white text-[11px] font-mono font-bold transition-all"
                        >
                          + Keep for Binder
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUBTAB B: MY CARD BINDER */}
          {tarotSubtab === 'binder' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono">
                <div className="text-slate-300">
                  Total Collected: <strong className="text-purple-300">{collectedCards.length} cards</strong>
                </div>
                <div className="text-amber-400 font-bold">
                  Estimated Portfolio Value: ~{collectedCards.reduce((acc, c) => {
                    const def = ARCANA_CARDS.find(card => card.id === c.cardId);
                    return acc + (def?.baseValue || 10) * (c.isFoil ? 1.5 : 1);
                  }, 0)} Gold
                </div>
              </div>

              {collectedCards.length === 0 ? (
                <div className="p-8 text-center bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <Layers className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400">Your Arcana Binder is empty.</p>
                  <button
                    type="button"
                    onClick={() => setTarotSubtab('packs')}
                    className="btn small solid bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs"
                  >
                    Visit Booster Shop
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {collectedCards.map((item) => {
                    const card = ARCANA_CARDS.find(c => c.id === item.cardId) || ARCANA_CARDS[0];
                    const sellPrice = item.isFoil ? Math.floor(card.baseValue * 1.5) : card.baseValue;

                    return (
                      <div
                        key={item.instanceId}
                        className={`bg-slate-950 rounded-xl p-3 flex flex-col justify-between space-y-2 relative group hover:scale-[1.03] transition-all cursor-pointer ${getCardBorder(card.rarity, item.isFoil)}`}
                        onClick={() => setInspectedCard(card)}
                      >
                        {item.isFoil && (
                          <div className="absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded text-[9px] font-black bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 uppercase">
                            FOIL
                          </div>
                        )}

                        <div className="text-center space-y-1">
                          <span className="text-2xl block">{card.symbol}</span>
                          <div className="text-[10px] font-mono text-purple-400 font-bold">
                            #{card.arcanaNum}
                          </div>
                          <h6 className="font-display font-bold text-xs text-white truncate">
                            {card.name}
                          </h6>
                        </div>

                        <div className="text-center border-t border-slate-800 pt-1.5">
                          <span className="text-[10px] font-mono text-amber-400 block font-bold">
                            {sellPrice} GP
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSellCard(item.instanceId, card, item.isFoil, e);
                            }}
                            className="mt-1 w-full py-0.5 rounded bg-slate-900 hover:bg-rose-900/80 text-[10px] font-mono text-slate-400 hover:text-rose-200 transition-colors"
                          >
                            Sell
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUBTAB C: BOOSTER SHOP */}
          {tarotSubtab === 'packs' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
                Purchased packs are immediately ripped open. High-rarity Epic and Mythic cards feature animated holographic foil stamps and fetch high resell prices at taverns across Runeterra!
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CARD_PACKS.map((pack) => (
                  <div
                    key={pack.id}
                    className={`bg-gradient-to-b ${pack.bgGradient} border-2 ${pack.borderClass} rounded-2xl p-5 space-y-4 shadow-xl flex flex-col justify-between`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-950 text-amber-400 border border-amber-500/30">
                          {pack.badge}
                        </span>
                        <span className="font-display font-black text-sm text-amber-300">
                          {pack.cost} Gold
                        </span>
                      </div>

                      <h5 className="font-display font-black text-lg text-white">
                        {pack.name}
                      </h5>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {pack.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleBuyPack(pack, e)}
                      className="w-full py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-slate-950 shadow-md"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Buy & Rip Pack ({pack.cost} GP)</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PACK OPENING MODAL */}
      {openingPack && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-purple-500 rounded-3xl p-6 max-w-2xl w-full text-center space-y-5 shadow-2xl relative">
            <button
              type="button"
              onClick={() => {
                setOpeningPack(null);
                setTarotSubtab('binder');
              }}
              className="absolute top-4 right-4 p-1 rounded-full bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 font-bold">
                {isRippingPack ? 'RIPPING FOIL WRAPPER...' : 'PACK UNSEALED!'}
              </span>
              <h4 className="font-display font-black text-2xl text-white">
                {openingPack.name}
              </h4>
              <p className="text-xs text-slate-400">
                Click each card to flip and reveal its Arcana and holographic finish!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
              {packCards.map((card, idx) => {
                const isRevealed = revealedPackCardIdxs.includes(idx);
                return (
                  <div
                    key={idx}
                    onClick={(e) => handleRevealPackCard(idx, e)}
                    className={`h-56 rounded-2xl p-4 flex flex-col justify-between items-center transition-all duration-500 cursor-pointer border-2 ${
                      isRevealed
                        ? `bg-slate-900 ${getCardBorder(card.rarity, true)}`
                        : 'bg-gradient-to-b from-purple-950 to-slate-900 border-purple-600/60 hover:scale-105 shadow-lg'
                    }`}
                  >
                    {!isRevealed ? (
                      <div className="my-auto space-y-2 text-center">
                        <Sparkles className="w-8 h-8 text-purple-400 mx-auto animate-pulse" />
                        <span className="text-xs font-mono text-purple-300 font-bold block">
                          Card {idx + 1}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 block">
                          Click to Reveal
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col justify-between items-center text-center animate-fade-in">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${getRarityBadge(card.rarity)}`}>
                          {card.rarity}
                        </span>
                        <span className="text-3xl">{card.symbol}</span>
                        <div>
                          <h6 className="font-display font-black text-sm text-white">
                            {card.name}
                          </h6>
                          <span className="text-[10px] font-mono text-amber-400 block font-bold">
                            Worth {card.baseValue} GP
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-mono">
                          ✓ Stored in Binder
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setOpeningPack(null);
                  setTarotSubtab('binder');
                }}
                className="btn solid text-xs py-2 px-6 bg-purple-600 hover:bg-purple-500 text-white font-bold"
              >
                Go to Card Binder
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* CARD INSPECT MODAL */}
      {inspectedCard && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-amber-400 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              className="absolute top-4 right-4 p-1 rounded-full bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${getRarityBadge(inspectedCard.rarity)}`}>
                {inspectedCard.rarity} · Arcana {inspectedCard.arcanaNum}
              </span>
              <h4 className="font-display font-black text-xl text-white pt-1">
                {inspectedCard.name}
              </h4>
              <p className="text-xs font-mono text-purple-300 italic">
                &ldquo;{inspectedCard.aspect}&rdquo;
              </p>
            </div>

            <div className="w-24 h-24 mx-auto rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-5xl shadow-inner">
              {inspectedCard.symbol}
            </div>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-300 font-serif leading-relaxed text-left">
              <span className="text-[10px] font-mono text-slate-500 block uppercase mb-1">Prophecy & Omen</span>
              {inspectedCard.prophecy}
            </div>

            <p className="text-xs text-slate-400 italic">
              &ldquo;{inspectedCard.flavor}&rdquo;
            </p>

            <div className="border-t border-slate-800 pt-3 flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">Element: <strong className="text-white">{inspectedCard.element}</strong></span>
              <span className="text-amber-400 font-bold">Resell: {inspectedCard.baseValue} Gold</span>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* 2. BARD'S LUTE: VISUAL LUTE, SOUNDBOARD, RECORD & PLAYBACK */}
      {/* ======================================================== */}
      {activeActivity === 'lute' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-display font-black text-base sm:text-lg text-white flex items-center gap-2">
                <Music className="w-4 h-4 text-amber-400" />
                <span>The Bard’s Master Lute & Song Recorder</span>
              </h4>
              <p className="text-xs text-slate-400">
                Pluck 6 acoustic gut strings, strum chord progressions, or record ballads to play back anytime!
              </p>
            </div>

            {/* Recorder Controls */}
            <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs font-mono">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={isPlayingBack}
                  className="px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-500/40 font-bold flex items-center gap-1.5 transition-all"
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span>Record</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1.5 animate-pulse"
                >
                  <Square className="w-3.5 h-3.5 fill-white" />
                  <span>Stop ({recordTimerSeconds}s)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => playSongEvents(recordedEvents, isLooping)}
                disabled={isRecording || isPlayingBack || recordedEvents.length === 0}
                className="px-3 py-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/40 font-bold flex items-center gap-1.5 transition-all disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5 fill-emerald-400" />
                <span>Play ({recordedEvents.length})</span>
              </button>

              {isPlayingBack && (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  <Square className="w-3.5 h-3.5 fill-slate-300" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsLooping(!isLooping)}
                className={`p-1.5 rounded-lg border transition-all ${
                  isLooping ? 'bg-amber-950 text-amber-300 border-amber-500/50' : 'text-slate-400 border-slate-800 hover:text-white'
                }`}
                title="Toggle Song Looping"
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>

              {recordedEvents.length > 0 && !isRecording && !isPlayingBack && (
                <button
                  type="button"
                  onClick={clearRecording}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400"
                  title="Clear Track"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* VISUAL ACOUSTIC LUTE INSTRUMENT */}
          <div className="p-4 sm:p-6 bg-gradient-to-b from-stone-950 via-slate-950 to-stone-950 rounded-2xl border-2 border-amber-700/50 shadow-2xl relative overflow-hidden max-w-2xl mx-auto">
            {/* Lute Pegbox & Neck Top */}
            <div className="flex items-center justify-between border-b border-amber-900/60 pb-3 mb-4 text-xs font-mono">
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <span>🪕 Ionian Spirit-Wood Lute</span>
              </span>
              <span className="text-slate-400">
                Click strings to pluck individually or chords below to strum
              </span>
            </div>

            {/* Pear Resonator & 6 Strings Graphic */}
            <div className="relative py-4 px-2 sm:px-6 bg-amber-950/20 rounded-xl border border-amber-900/40">
              {/* Soundhole Rosette Filigree Circle */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-4 border-amber-700/60 bg-black/80 flex items-center justify-center pointer-events-none shadow-inner">
                <div className="w-20 h-20 rounded-full border border-dashed border-amber-500/40 flex items-center justify-center text-amber-500/30 text-xs font-serif">
                  ⚜️
                </div>
              </div>

              {/* 6 Acoustic Strings Track */}
              <div className="space-y-3 relative z-10">
                {LUTE_STRINGS.map((strDef, idx) => {
                  const isActive = activeLuteString === strDef.id;
                  return (
                    <button
                      key={strDef.id}
                      type="button"
                      onClick={() => triggerStringPluck(strDef)}
                      className="w-full flex items-center gap-3 py-1 group focus:outline-none cursor-pointer"
                    >
                      <span className="w-24 text-left text-[11px] font-mono text-amber-300 font-bold group-hover:text-amber-200">
                        {strDef.note} ({strDef.label.split(' ')[0]})
                      </span>

                      {/* Animated String Line */}
                      <div className="flex-1 relative h-3 flex items-center">
                        <div
                          className={`w-full transition-all duration-100 ${
                            isActive
                              ? 'bg-amber-300 shadow-[0_0_12px_#fde047] scale-y-150 animate-pulse'
                              : 'bg-gradient-to-r from-amber-600/70 via-amber-200/90 to-amber-600/70 group-hover:bg-amber-100'
                          }`}
                          style={{ height: `${strDef.gauge}px` }}
                        />
                      </div>

                      <span className="text-[10px] font-mono text-slate-400 w-16 text-right">
                        {Math.round(strDef.freq)} Hz
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chord Strum Buttons */}
            <div className="pt-4 space-y-2">
              <div className="text-xs font-mono text-slate-400">
                Resonant Chords (Click to strum):
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                {Object.keys(LUTE_CHORDS).map((chordKey) => {
                  const cDef = LUTE_CHORDS[chordKey];
                  const isCurrent = activeLuteChord === chordKey;
                  return (
                    <button
                      key={chordKey}
                      type="button"
                      onClick={() => triggerChordStrum(chordKey)}
                      className={`p-2.5 rounded-xl text-center transition-all border font-mono ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950 font-black border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.6)] scale-105'
                          : 'bg-slate-900 border-slate-800 text-amber-200 hover:border-amber-500/60 hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-display font-black text-base block">{chordKey}</span>
                      <span className="text-[9px] text-slate-400 block truncate">{cDef.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preset Song Ballads */}
            <div className="pt-4 border-t border-amber-900/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-slate-400">Preset Tavern Songs:</span>
              <div className="flex items-center gap-1.5">
                {PRESET_SONGS.map((song) => (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => playSongEvents(song.events, false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-purple-900/60 border border-slate-700 text-purple-300 text-[11px] font-bold transition-all"
                  >
                    ▶ {song.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. TAVERN DARTS: ANIMATED THROWING TRAJECTORY            */}
      {/* ======================================================== */}
      {activeActivity === 'darts' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-display font-black text-base sm:text-lg text-white">
                Tavern Darts Precision Target Range
              </h4>
              <p className="text-xs text-slate-400">
                Time your throw as the reticle oscillates! Watch the dart soar in perspective and stick into the board!
              </p>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="text-slate-300">
                Darts: <strong className="text-amber-400 text-sm">{dartThrowsLeft}</strong> / 3
              </span>
              <span className="text-white">
                Score: <strong className="text-cyan-400 text-base">{dartScore}</strong> pts
              </span>
              <button
                type="button"
                onClick={resetDarts}
                className="btn text-xs py-1.5 px-3 border border-slate-700 hover:border-slate-500"
              >
                Reset Round
              </button>
            </div>
          </div>

          {/* DARTBOARD ARENA WITH ANIMATED FLIGHT */}
          <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-4 max-w-md mx-auto text-center relative overflow-hidden">
            {/* Wooden Board Graphic */}
            <div className="relative w-48 h-48 mx-auto rounded-full border-8 border-amber-800 bg-slate-900 flex items-center justify-center shadow-2xl overflow-hidden">
              {/* Outer Board Ring (30 pts) */}
              <div className="w-36 h-36 rounded-full border-2 border-slate-700 bg-slate-800/80 flex items-center justify-center">
                {/* Inner Ring (60 pts) */}
                <div className="w-20 h-20 rounded-full border-2 border-emerald-500 bg-emerald-950/80 flex items-center justify-center">
                  {/* Bullseye (100 pts) */}
                  <div className="w-8 h-8 rounded-full bg-rose-600 flex items-center justify-center text-[10px] text-white font-black animate-pulse">
                    🎯
                  </div>
                </div>
              </div>

              {/* Embedded Darts Visuals (Remain visible on the board!) */}
              {embeddedDarts.map((d) => (
                <div
                  key={d.id}
                  className="absolute pointer-events-none transition-transform"
                  style={{ left: `${(d.x / 200) * 100}%`, top: `${(d.y / 200) * 100}%` }}
                >
                  <div className="w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-amber-400 border border-slate-950 shadow-md flex items-center justify-center text-[8px]">
                    📍
                  </div>
                </div>
              ))}

              {/* Flying Dart Trajectory Animation */}
              {isDartFlying && flyingDartPos && (
                <div
                  className="absolute pointer-events-none transition-all duration-400 ease-out z-30"
                  style={{
                    left: `${(flyingDartPos.x / 200) * 100}%`,
                    top: `${(flyingDartPos.y / 200) * 100}%`,
                  }}
                >
                  <div className="text-xl transform -rotate-45 scale-125 animate-bounce">
                    🗡️
                  </div>
                </div>
              )}
            </div>

            {/* Sweep Timing Track */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>Wall (10)</span>
                <span className="text-amber-400 font-bold">🎯 Bullseye (100 pts)</span>
                <span>Wall (10)</span>
              </div>

              <div className="relative h-6 bg-slate-900 rounded-full border border-slate-700 overflow-hidden">
                <div className="absolute top-0 bottom-0 left-[46%] right-[46%] bg-rose-500/50 border-x border-rose-400" />
                <div className="absolute top-0 bottom-0 left-[36%] right-[36%] bg-emerald-500/25" />

                <div
                  className="absolute top-0 bottom-0 w-3 bg-cyan-400 shadow-[0_0_10px_#38bdf8] rounded-full -ml-1.5 transition-all duration-75"
                  style={{ left: `${reticlePos}%` }}
                />
              </div>
            </div>

            {/* Throw Button */}
            <button
              type="button"
              disabled={dartThrowsLeft <= 0 || isDartFlying}
              onClick={handleThrowDart}
              className={`w-full py-3 rounded-xl text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
                dartThrowsLeft <= 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>{dartThrowsLeft > 0 ? `Release Dart (${dartThrowsLeft} Darts Left)` : 'Round Complete!'}</span>
            </button>

            {lastThrowResult && (
              <div className="text-xs font-mono text-cyan-300 animate-fade-in font-bold">
                {lastThrowResult.label}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. DRAGON'S GAMBIT: 3D RUNIC MEMORY MATCH                */}
      {/* ======================================================== */}
      {activeActivity === 'runic' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-display font-black text-base sm:text-lg text-white">
                Dragon’s Gambit: Runic Solitaire
              </h4>
              <p className="text-xs text-slate-400">
                Match all 8 enchanted rune pairs. Zero-gold concentration challenge!
              </p>
            </div>

            {/* Theme Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Tablet Theme:</span>
              <div className="flex items-center gap-1">
                {RUNIC_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setActiveRunicTheme(theme)}
                    className={`px-2 py-1 rounded text-[10px] font-mono border transition-all ${
                      activeRunicTheme.id === theme.id
                        ? 'bg-slate-200 text-slate-950 font-bold border-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {theme.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center text-xs font-mono bg-slate-950 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-300">
              Moves: <strong className="text-white">{runicMoves}</strong>
            </span>
            <span className="text-amber-400 font-bold">
              Combo: {runicCombo > 1 ? `x${runicCombo} STREAK!` : 'None'}
            </span>
            <span className="text-emerald-400 font-bold">
              Matches: {runicMatches} / 8
            </span>
            <button
              type="button"
              onClick={startRunicGame}
              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              Reset
            </button>
          </div>

          {/* 3D Flip Stone Tiles */}
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-lg mx-auto py-2">
            {runicCards.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={(e) => handleTileClick(idx, e)}
                className={`h-20 sm:h-24 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl transition-all border-2 transform cursor-pointer ${
                  card.isMatched
                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.4)] scale-95'
                    : card.isFlipped
                    ? `${activeRunicTheme.bg} ${activeRunicTheme.glow} scale-100`
                    : 'bg-slate-950 border-slate-800 text-slate-700 hover:border-slate-600 hover:scale-[1.02]'
                }`}
              >
                {card.isFlipped || card.isMatched ? card.symbol : '🔮'}
              </button>
            ))}
          </div>

          {runicMatches === 8 && (
            <div className="p-4 bg-emerald-950/80 border border-emerald-500 rounded-2xl text-center space-y-2 animate-fade-in">
              <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
              <h5 className="font-display font-bold text-base text-white">
                Runic Puzzle Cleared in {runicMoves} Moves!
              </h5>
              <p className="text-xs text-emerald-200">
                You’ve earned the campfire acclaim: &ldquo;Archon of the Quick Mind&rdquo;.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. CAMPFIRE BANTER WHEEL                                 */}
      {/* ======================================================== */}
      {activeActivity === 'banter' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h4 className="font-display font-black text-base sm:text-lg text-white">
                Campfire Banter & In-Character Roleplay Wheel
              </h4>
              <p className="text-xs text-slate-400">
                Deepen party bonds with thought-provoking questions and campfire icebreakers.
              </p>
            </div>

            <button
              type="button"
              disabled={isSpinningPrompt}
              onClick={spinBanterWheel}
              className="btn solid text-xs py-2 px-4 flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-bold"
            >
              <Shuffle className={`w-3.5 h-3.5 ${isSpinningPrompt ? 'animate-spin' : ''}`} />
              <span>Spin for New Topic</span>
            </button>
          </div>

          <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-center space-y-4 max-w-xl mx-auto shadow-inner">
            <span className="text-3xl block">🔥</span>
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block font-bold">
                Tonight’s Campfire Prompt:
              </span>
              <p className="font-serif italic text-base sm:text-lg text-slate-100 leading-relaxed px-4">
                &ldquo;{currentPrompt}&rdquo;
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="btn text-xs py-1.5 px-3 flex items-center gap-1.5 border border-slate-700 hover:border-slate-500 text-slate-200"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPrompt ? 'Copied!' : 'Copy Topic'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('whispers')}
                className="btn text-xs py-1.5 px-3 flex items-center gap-1.5 border border-purple-500/50 text-purple-300 hover:bg-purple-950/40"
              >
                <span>Answer in Secret Whispers →</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
