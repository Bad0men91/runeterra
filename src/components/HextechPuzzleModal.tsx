import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  KeyRound,
  Lightbulb,
  Lock,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { ActiveRunePuzzle, Character } from '../types';
import { GENERATED_ART } from '../data/visualAssets';
import { caesarEncode, getPuzzleHintCharges } from '../data/campaignSystemsData';

interface HextechPuzzleModalProps {
  puzzle: ActiveRunePuzzle;
  characters: Character[];
  isPractice?: boolean;
  onClose: () => void;
  onSolved: (solverChar: Character | null, puzzle: ActiveRunePuzzle) => void;
}

function playPuzzleTone(freq: number, durationMs = 110, type: OscillatorType = 'triangle') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Ignore autoplay restriction
  }
}

export const HextechPuzzleModal: React.FC<HextechPuzzleModalProps> = ({
  puzzle,
  characters,
  isPractice = false,
  onClose,
  onSolved,
}) => {
  const [selectedCharId, setSelectedCharId] = useState<string>(characters[0]?.id || '');
  const activeChar = useMemo(
    () => characters.find((c) => c.id === selectedCharId) || characters[0] || null,
    [characters, selectedCharId]
  );

  const hintProfile = useMemo(() => getPuzzleHintCharges(activeChar), [activeChar]);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [solved, setSolved] = useState<boolean>(puzzle.status === 'solved');
  const [movesCount, setMovesCount] = useState<number>(0);

  // Hextech Rings State
  const initialRings = useMemo(
    () => (puzzle.ringStarts && puzzle.ringStarts.length > 0 ? [...puzzle.ringStarts] : [3, 5, 2]),
    [puzzle.id, puzzle.ringStarts]
  );
  const targets = useMemo(
    () => (puzzle.ringTargets && puzzle.ringTargets.length > 0 ? puzzle.ringTargets : initialRings.map(() => 0)),
    [puzzle.id, puzzle.ringTargets, initialRings]
  );
  const [ringAngles, setRingAngles] = useState<number[]>(initialRings);
  const [lockedRings, setLockedRings] = useState<number[]>([]);

  // Noxian Cipher State
  const plaintext = (puzzle.cipherPlaintext || 'VISION MIGHT GUILE').toUpperCase();
  const cipherShift = puzzle.cipherShift ?? 5;
  const encodedText = useMemo(() => caesarEncode(plaintext, cipherShift), [plaintext, cipherShift]);
  const [testShift, setTestShift] = useState<number>(0);
  const [answerInput, setAnswerInput] = useState<string>('');
  const [cipherHintMessages, setCipherHintMessages] = useState<string[]>([]);
  const [cipherError, setCipherError] = useState<string | null>(null);

  useEffect(() => {
    setRingAngles(initialRings);
    setLockedRings([]);
    setHintsUsed(0);
    setMovesCount(0);
    setSolved(puzzle.status === 'solved');
    setTestShift(0);
    setAnswerInput('');
    setCipherHintMessages([]);
    setCipherError(null);
  }, [puzzle.id, puzzle.status, initialRings]);

  const remainingHints = Math.max(0, hintProfile.charges - hintsUsed);

  const checkRingsSolved = (nextRings: number[]) => {
    const isAligned = nextRings.every((val, i) => ((val % 8) + 8) % 8 === targets[i]);
    if (isAligned && !solved) {
      setSolved(true);
      playPuzzleTone(587.33, 140, 'sine');
      setTimeout(() => playPuzzleTone(880, 260, 'sine'), 120);
      onSolved(activeChar, puzzle);
    }
  };

  const rotateRing = (idx: number, delta: number) => {
    if (solved || lockedRings.includes(idx)) return;
    playPuzzleTone(260 + idx * 55, 70, 'triangle');
    setMovesCount((m) => m + 1);
    setRingAngles((prev) => {
      const next = [...prev];
      next[idx] = ((next[idx] + delta) % 8 + 8) % 8;
      // On Artisan / Master difficulty, rotating an outer ring slightly nudges the adjacent inner ring unless locked
      if (puzzle.ringCoupled && idx + 1 < next.length && !lockedRings.includes(idx + 1)) {
        next[idx + 1] = ((next[idx + 1] - delta) % 8 + 8) % 8;
      }
      checkRingsSolved(next);
      return next;
    });
  };

  const handleUseHint = () => {
    if (solved || remainingHints <= 0) return;
    setHintsUsed((u) => u + 1);
    playPuzzleTone(740, 140, 'sine');

    if (puzzle.type === 'hextech_rings') {
      const misalignedIdx = ringAngles.findIndex(
        (val, idx) => ((val % 8) + 8) % 8 !== targets[idx] && !lockedRings.includes(idx)
      );
      if (misalignedIdx >= 0) {
        const nextLocked = [...lockedRings, misalignedIdx];
        setLockedRings(nextLocked);
        setRingAngles((prev) => {
          const next = [...prev];
          next[misalignedIdx] = targets[misalignedIdx];
          checkRingsSolved(next);
          return next;
        });
      }
      return;
    }

    // Noxian Cipher hints
    if (hintsUsed === 0) {
      setCipherHintMessages((prev) => [
        ...prev,
        `Arcane Frequency Scan: The Noxian cipher wheel is shifted by +${cipherShift} (try setting Decoder Dial to ${cipherShift}).`,
      ]);
    } else if (hintsUsed === 1) {
      const firstWord = plaintext.split(' ')[0];
      setCipherHintMessages((prev) => [
        ...prev,
        `Glyph Resonance: The opening word is "${firstWord}".`,
      ]);
      setTestShift(cipherShift);
    } else {
      setAnswerInput(plaintext);
      setTestShift(cipherShift);
      setCipherHintMessages((prev) => [
        ...prev,
        `Master Decryption: Full phrase transcribed into the lock bar.`,
      ]);
    }
  };

  const decodedPreview = useMemo(() => caesarEncode(encodedText, 26 - testShift), [encodedText, testShift]);

  const handleSubmitCipher = (e: React.FormEvent) => {
    e.preventDefault();
    if (solved) return;
    const normalizedInput = answerInput.trim().toUpperCase().replace(/\s+/g, ' ');
    const normalizedTarget = plaintext.trim().toUpperCase().replace(/\s+/g, ' ');
    setMovesCount((m) => m + 1);
    if (normalizedInput === normalizedTarget) {
      setCipherError(null);
      setSolved(true);
      playPuzzleTone(587.33, 140, 'sine');
      setTimeout(() => playPuzzleTone(880, 260, 'sine'), 120);
      onSolved(activeChar, puzzle);
    } else {
      playPuzzleTone(160, 150, 'sawtooth');
      setCipherError('The arcane ward rejects that phrase. Adjust the cipher dial or spend an Intelligence hint.');
    }
  };

  const alignedCount = ringAngles.filter((val, idx) => ((val % 8) + 8) % 8 === targets[idx]).length;

  return createPortal(
    <div
      className="fixed inset-0 z-[95] bg-[#010a13]/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={puzzle.title}
    >
      <div className="hextech-panel max-w-3xl w-full overflow-hidden border border-[#c89b3c]/80 shadow-[0_0_60px_rgba(10,200,185,0.2)] my-auto">
        {/* Illustrated Hero Header */}
        <div className="relative h-36 sm:h-44 overflow-hidden border-b border-[#785a28]/70">
          <img
            src={GENERATED_ART.hextechVaultPuzzle}
            alt="Hextech Vault Lock Mechanism"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#010a13] via-[#010a13]/65 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded bg-[#010a13]/85 border border-[#785a28] hover:border-[#0ac8b9] text-[#f0e6d2] flex items-center justify-center cursor-pointer"
            aria-label="Minimize or close puzzle"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 left-4 right-14">
            <div className="text-[11px] font-mono text-[#0ac8b9] flex flex-wrap items-center gap-2">
              <span>{puzzle.type === 'hextech_rings' ? 'Hextech Circuit Vault' : 'Noxian Rune Cipher'}</span>
              <span aria-hidden="true">·</span>
              <span>{puzzle.difficulty}</span>
              {isPractice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#c89b3c]">Practice Lock</span>
                </>
              )}
            </div>
            <h2 className="font-display font-bold text-lg sm:text-2xl text-[#f0e6d2] mt-0.5 truncate">
              {puzzle.title}
            </h2>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5 bg-[#010a13]/95">
          {/* Champion Selector & Intelligence/Arcana Hint Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1e3550]">
            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="puzzle-char-select" className="text-xs text-[#a0b0c8] font-medium">
                Active Solver:
              </label>
              {characters.length > 0 ? (
                <select
                  id="puzzle-char-select"
                  value={activeChar?.id || ''}
                  onChange={(e) => setSelectedCharId(e.target.value)}
                  className="bg-[#091428] border border-[#785a28]/70 rounded px-2.5 py-1.5 text-xs text-[#f0e6d2] focus:outline-none focus:border-[#0ac8b9]"
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (INT {c.stats?.int ?? 10}{c.skills?.arcana ? ' · Arcana' : ''})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-[#f0e6d2] font-medium">Party Member</span>
              )}
              <span className="text-xs text-[#a0b0c8] font-mono tabular-nums">
                INT {hintProfile.intScore} ({hintProfile.intMod >= 0 ? `+${hintProfile.intMod}` : hintProfile.intMod})
                {hintProfile.hasArcana ? ' · Arcana Prof.' : ''}
              </span>
            </div>

            <button
              type="button"
              onClick={handleUseHint}
              disabled={solved || remainingHints <= 0}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                solved || remainingHints <= 0
                  ? 'bg-[#091428] border border-[#1e3550] text-[#64748b] cursor-not-allowed'
                  : 'bg-[#0f223d] hover:bg-[#16345c] border border-[#0ac8b9] text-[#7ef9ee]'
              }`}
              title={`Hint charges granted by: ${hintProfile.reason}`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>
                Use INT/Arcana Hint ({remainingHints}/{hintProfile.charges})
              </span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[#c9d4e4] leading-relaxed">{puzzle.flavor}</p>

          {/* MINI-GAME 1: CONCENTRIC HEXTECH CIRCUIT RINGS */}
          {puzzle.type === 'hextech_rings' && (
            <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-5 items-center">
              {/* Interactive Concentric SVG Dial */}
              <div className="flex flex-col items-center justify-center p-3 rounded-lg bg-[#091428] border border-[#1e3550]">
                <svg viewBox="0 0 240 240" className="w-56 h-56 sm:w-60 sm:h-60 select-none">
                  <defs>
                    <radialGradient id="hexCoreGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={solved ? '#4ade80' : '#0ac8b9'} stopOpacity="0.95" />
                      <stop offset="65%" stopColor={solved ? '#15803d' : '#0a7f78'} stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#010a13" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* 12 o'clock golden conduit marker */}
                  <line
                    x1="120"
                    y1="8"
                    x2="120"
                    y2="120"
                    stroke={solved ? '#4ade80' : '#c89b3c'}
                    strokeWidth={solved ? '4' : '2.5'}
                    strokeDasharray={solved ? undefined : '4 3'}
                    opacity="0.85"
                  />
                  <polygon
                    points="120,2 114,13 126,13"
                    fill={solved ? '#4ade80' : '#facc15'}
                  />

                  {/* Concentric Rotating Rings */}
                  {ringAngles.map((sector, idx) => {
                    const radius = 98 - idx * 21;
                    const angleDeg = sector * 45;
                    const isAligned = ((sector % 8) + 8) % 8 === targets[idx];
                    const isLocked = lockedRings.includes(idx);
                    return (
                      <g
                        key={idx}
                        style={{
                          transform: `rotate(${angleDeg}deg)`,
                          transformOrigin: '120px 120px',
                          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                        onClick={() => rotateRing(idx, 1)}
                        className={solved || isLocked ? 'cursor-default' : 'cursor-pointer'}
                      >
                        <circle
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={isAligned ? '#0ac8b9' : '#785a28'}
                          strokeWidth="12"
                          opacity="0.35"
                        />
                        <circle
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={solved ? '#4ade80' : isAligned ? '#7ef9ee' : '#c89b3c'}
                          strokeWidth="2"
                          strokeDasharray="10 6"
                        />
                        {/* Conductive Arcane Node at top of ring (0 deg) */}
                        <circle
                          cx="120"
                          cy={120 - radius}
                          r="7.5"
                          fill={solved ? '#4ade80' : isAligned ? '#0ac8b9' : '#facc15'}
                          stroke="#010a13"
                          strokeWidth="2"
                        />
                        <circle
                          cx="120"
                          cy={120 - radius}
                          r="3"
                          fill="#ffffff"
                        />
                      </g>
                    );
                  })}

                  {/* Central Hexcore Crystal */}
                  <circle cx="120" cy="120" r="24" fill="url(#hexCoreGlow)" />
                  <polygon
                    points="120,104 132,120 120,136 108,120"
                    fill={solved ? '#4ade80' : '#0ac8b9'}
                    stroke="#f0e6d2"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="mt-2 text-xs font-mono text-[#a0b0c8] tabular-nums">
                  Conduits Aligned: <span className="text-[#0ac8b9] font-bold">{alignedCount}/{ringAngles.length}</span>
                  {' · '}Moves: {movesCount}
                </div>
              </div>

              {/* Ring Controls */}
              <div className="space-y-3">
                <div className="text-xs text-[#a0b0c8]">
                  Rotate each brass ring until every glowing node aligns along the top 12 o’clock conduit.
                  {puzzle.ringCoupled && (
                    <span className="block text-amber-300 mt-1">
                      Coupled Mechanism: Turning an outer ring counter-rotates the next inner ring by 1 notch!
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {ringAngles.map((sector, idx) => {
                    const isAligned = ((sector % 8) + 8) % 8 === targets[idx];
                    const isLocked = lockedRings.includes(idx);
                    const ringNames = ['Outer Brass Ring', 'Middle Conduit Ring', 'Inner Arcane Ring', 'Core Crystal Ring'];
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
                          isAligned
                            ? 'bg-[#08222a] border-[#0ac8b9]/70'
                            : 'bg-[#091428] border-[#1e3550]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5">
                            {isLocked ? (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#0ac8b9] shrink-0" />
                            ) : isAligned ? (
                              <Unlock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[#c89b3c] shrink-0" />
                            )}
                            <span>{ringNames[idx] || `Ring ${idx + 1}`}</span>
                          </div>
                          <div className="text-[11px] font-mono text-[#a0b0c8] tabular-nums">
                            {isLocked
                              ? 'Arcana Hint Locked (Aligned)'
                              : isAligned
                                ? 'Aligned at 12:00'
                                : `Notch ${sector}/8 (${sector * 45}°)`}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={solved || isLocked}
                            onClick={() => rotateRing(idx, -1)}
                            className="h-9 px-2.5 rounded bg-[#010a13] hover:bg-[#122645] border border-[#785a28]/70 hover:border-[#0ac8b9] text-[#f0e6d2] disabled:opacity-40 flex items-center gap-1 text-xs cursor-pointer"
                            aria-label={`Rotate Ring ${idx + 1} counter-clockwise`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>-45°</span>
                          </button>
                          <button
                            type="button"
                            disabled={solved || isLocked}
                            onClick={() => rotateRing(idx, 1)}
                            className="h-9 px-2.5 rounded bg-[#010a13] hover:bg-[#122645] border border-[#785a28]/70 hover:border-[#0ac8b9] text-[#f0e6d2] disabled:opacity-40 flex items-center gap-1 text-xs cursor-pointer"
                            aria-label={`Rotate Ring ${idx + 1} clockwise`}
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>+45°</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MINI-GAME 2: NOXIAN RUNE CIPHER */}
          {puzzle.type === 'noxian_cipher' && (
            <div className="space-y-4">
              {/* Encrypted Runes */}
              <div className="p-4 rounded-lg bg-[#091428] border border-red-900/60 space-y-2">
                <div className="text-[11px] font-mono text-red-300 flex items-center justify-between gap-2">
                  <span>Intercepted Noxian Cipher</span>
                  {puzzle.cipherClue && <span className="text-[#c89b3c]">Clue: {puzzle.cipherClue}</span>}
                </div>
                <div className="font-mono text-base sm:text-xl font-bold tracking-[0.22em] text-[#f0e6d2] break-words">
                  {encodedText}
                </div>
              </div>

              {/* Interactive Cipher Wheel Decoder */}
              <div className="p-4 rounded-lg bg-[#071122] border border-[#1e3550] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#f0e6d2] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#0ac8b9]" />
                    <span>Runic Shift Wheel</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playPuzzleTone(320, 60);
                        setTestShift((s) => (s + 25) % 26);
                      }}
                      className="h-9 px-3 rounded bg-[#010a13] hover:bg-[#102542] border border-[#785a28] text-xs font-mono text-[#f0e6d2] cursor-pointer"
                    >
                      −1
                    </button>
                    <span className="font-mono text-sm font-bold text-[#0ac8b9] tabular-nums w-20 text-center">
                      Shift +{testShift}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playPuzzleTone(360, 60);
                        setTestShift((s) => (s + 1) % 26);
                      }}
                      className="h-9 px-3 rounded bg-[#010a13] hover:bg-[#102542] border border-[#785a28] text-xs font-mono text-[#f0e6d2] cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswerInput(decodedPreview)}
                      className="h-9 px-3 rounded bg-[#0f223d] hover:bg-[#17365e] border border-[#0ac8b9]/70 text-xs font-semibold text-[#7ef9ee] cursor-pointer whitespace-nowrap"
                    >
                      Copy Preview
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={25}
                  value={testShift}
                  onChange={(e) => setTestShift(Number(e.target.value))}
                  className="w-full accent-[#0ac8b9] cursor-pointer"
                  aria-label="Cipher shift wheel"
                />

                <div className="p-3 rounded bg-[#010a13] border border-[#1e3550]">
                  <div className="text-[10px] font-mono text-[#a0b0c8] mb-1">Live Decoded Preview</div>
                  <div className="font-mono text-sm sm:text-base tracking-[0.18em] text-[#7ef9ee] font-semibold">
                    {decodedPreview}
                  </div>
                </div>
              </div>

              {cipherHintMessages.length > 0 && (
                <div className="space-y-1.5">
                  {cipherHintMessages.map((msg, i) => (
                    <div key={i} className="p-2.5 rounded bg-[#0a222a] border border-[#0ac8b9]/50 text-xs text-[#7ef9ee]">
                      {msg}
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitCipher} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={answerInput}
                  onChange={(e) => {
                    setAnswerInput(e.target.value);
                    setCipherError(null);
                  }}
                  disabled={solved}
                  placeholder="Enter decoded passphrase..."
                  className="flex-1 bg-[#091428] border border-[#785a28] focus:border-[#0ac8b9] rounded px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider text-[#f0e6d2] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={solved || !answerInput.trim()}
                  className="hextech-btn-gold px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Unlock Seal
                </button>
              </form>

              {cipherError && (
                <p className="text-xs text-rose-300 font-medium">{cipherError}</p>
              )}
            </div>
          )}

          {/* Solved State Celebration */}
          {solved && (
            <div className="p-4 rounded-lg bg-emerald-950/50 border border-emerald-400/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-display font-bold text-base text-emerald-200">
                    Vault Unsealed!
                  </div>
                  <div className="text-xs text-emerald-100/90">
                    Cracked by {puzzle.solvedByName || activeChar?.name || 'the party'}
                    {puzzle.rewardGold ? ` · +${puzzle.rewardGold} Gold Gears awarded` : ''}
                    {puzzle.rewardNote ? ` · ${puzzle.rewardNote}` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-[#010a13] font-bold text-xs cursor-pointer"
              >
                Continue Adventure
              </button>
            </div>
          )}

          {!solved && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e3550] text-xs text-[#a0b0c8]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#c89b3c]" />
                <span>
                  {puzzle.rewardNote || 'Solve to unlock the vault'}
                  {puzzle.rewardGold ? ` (+${puzzle.rewardGold} GG)` : ''}
                </span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded bg-[#091428] hover:bg-[#112440] border border-[#1e3550] text-xs text-[#a0b0c8] hover:text-white cursor-pointer"
              >
                Minimize
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
