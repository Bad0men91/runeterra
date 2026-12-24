import React, { useState } from 'react';
import {
  Flame,
  Gavel,
  KeyRound,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCampaign } from '../context/CampaignContext';
import {
  HEXTECH_VAULT_PRESETS,
  NOXIAN_CIPHER_PRESETS,
  SENTIENT_WHISPER_PRESETS,
  createRunePuzzle,
  detectSentientGearOnCharacter,
} from '../data/campaignSystemsData';
import { ActiveRunePuzzle, SentientWeaponWhisper } from '../types';
import { HextechPuzzleModal } from './HextechPuzzleModal';

export const DMLiveEventsTab: React.FC = () => {
  const {
    campaign,
    saveCampaign,
    characters,
    setActiveSection,
    showToast,
  } = useCampaign();

  // --- 1. HEXTECH VAULT & RUNE PUZZLE LAUNCHER ---
  const [puzzleType, setPuzzleType] = useState<'hextech_rings' | 'noxian_cipher'>('hextech_rings');
  const [puzzleTitle, setPuzzleTitle] = useState('Piltover Hextech Lockbox');
  const [puzzleFlavor, setPuzzleFlavor] = useState(
    'Align the concentric brass-and-crystal conduit rings to complete the arcane circuit at 12 o’clock.'
  );
  const [puzzleDifficulty, setPuzzleDifficulty] = useState<'Apprentice' | 'Artisan' | 'Master'>('Apprentice');
  const [puzzleRewardGold, setPuzzleRewardGold] = useState<number>(150);
  const [puzzleRewardNote, setPuzzleRewardNote] = useState<string>('Unlocks the sealed vault & hidden compartment');
  const [cipherPhrase, setCipherPhrase] = useState<string>('VISION MIGHT GUILE');
  const [cipherClue, setCipherClue] = useState<string>('The three pillars of the Noxian Trifarix council.');
  const [practicePuzzle, setPracticePuzzle] = useState<ActiveRunePuzzle | null>(null);

  // --- 2. SENTIENT WEAPON & DARKIN WHISPER CONSOLE ---
  const [whisperTargetId, setWhisperTargetId] = useState<string>(characters[0]?.id || 'all');
  const [whisperWeapon, setWhisperWeapon] = useState<string>(SENTIENT_WHISPER_PRESETS[0].weaponName);
  const [whisperArchetype, setWhisperArchetype] = useState<SentientWeaponWhisper['entityArchetype']>('darkin');
  const [whisperQuote, setWhisperQuote] = useState<string>(SENTIENT_WHISPER_PRESETS[0].quote);
  const [whisperDemand, setWhisperDemand] = useState<string>(SENTIENT_WHISPER_PRESETS[0].demand);
  const [requiresWillpower, setRequiresWillpower] = useState<boolean>(true);
  const [willpowerDc, setWillpowerDc] = useState<number>(15);
  const [corruptionOnFail, setCorruptionOnFail] = useState<number>(20);

  const handleLaunchPuzzle = async (e: React.FormEvent) => {
    e.preventDefault();
    const puzzle = createRunePuzzle({
      type: puzzleType,
      title: puzzleTitle.trim() || 'Runeterran Vault Lock',
      flavor: puzzleFlavor.trim(),
      difficulty: puzzleDifficulty,
      rewardGold: Math.max(0, Number(puzzleRewardGold) || 0),
      rewardNote: puzzleRewardNote.trim(),
      cipherPlaintext: cipherPhrase,
      cipherClue,
    });
    await saveCampaign({ activePuzzle: puzzle });
    showToast(`Pushed live puzzle "${puzzle.title}" onto all players' screens!`);
  };

  const handlePreviewPractice = () => {
    const puzzle = createRunePuzzle({
      type: puzzleType,
      title: puzzleTitle.trim() || 'Practice Hextech Lock',
      flavor: puzzleFlavor.trim(),
      difficulty: puzzleDifficulty,
      rewardGold: 0,
      rewardNote: 'Practice lock preview',
      cipherPlaintext: cipherPhrase,
      cipherClue,
    });
    setPracticePuzzle(puzzle);
  };

  const handlePushWhisper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whisperQuote.trim()) return;
    const targetChar = characters.find((c) => c.id === whisperTargetId);
    const whisper: SentientWeaponWhisper = {
      id: `whisper-${Date.now()}`,
      weaponName: whisperWeapon.trim() || 'Cursed Relic',
      entityArchetype: whisperArchetype,
      targetCharacterId: whisperTargetId,
      targetCharacterName: whisperTargetId === 'all' ? 'Entire Party' : targetChar?.name || 'Champion',
      quote: whisperQuote.trim(),
      demand: whisperDemand.trim(),
      requiresWillpowerCheck: requiresWillpower,
      willpowerDc: Math.max(8, Math.min(25, Number(willpowerDc) || 15)),
      corruptionOnFail: Math.max(5, Math.min(40, Number(corruptionOnFail) || 15)),
      createdAt: new Date().toISOString(),
      status: 'active',
      resolutions: [],
    };
    await saveCampaign({
      activeWeaponWhisper: whisper,
      weaponWhisperLog: [whisper, ...(campaign.weaponWhisperLog || [])].slice(0, 25),
    });
    showToast(`Sentient whisper from ${whisper.weaponName} pushed to ${whisper.targetCharacterName}!`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Quick Jump Strip to Other Live Admin Systems */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setActiveSection('wanted')}
          className="hextech-panel p-3.5 text-left hover:border-[#c89b3c] transition-colors flex items-center gap-3 cursor-pointer"
        >
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <div className="font-display font-bold text-xs text-[#f0e6d2]">Wanted Board &amp; Heat</div>
            <div className="text-[11px] text-[#a0b0c8]">Control character bounties &amp; ambushes</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('blackmarket')}
          className="hextech-panel p-3.5 text-left hover:border-[#c89b3c] transition-colors flex items-center gap-3 cursor-pointer"
        >
          <Gavel className="w-5 h-5 text-[#facc15] shrink-0" />
          <div>
            <div className="font-display font-bold text-xs text-[#f0e6d2]">Bilgewater Black Market</div>
            <div className="text-[11px] text-[#a0b0c8]">Launch live bidding &amp; NPC rivals</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('trophies')}
          className="hextech-panel p-3.5 text-left hover:border-[#c89b3c] transition-colors flex items-center gap-3 cursor-pointer"
        >
          <Trophy className="w-5 h-5 text-[#0ac8b9] shrink-0" />
          <div>
            <div className="font-display font-bold text-xs text-[#f0e6d2]">Party Trophy Room</div>
            <div className="text-[11px] text-[#a0b0c8]">Log boss kills &amp; fallen relics</div>
          </div>
        </button>
      </div>

      {/* SECTION 1: INTERACTIVE HEXTECH VAULTS & RUNE PUZZLES */}
      <section className="hextech-panel p-5 border-[#0ac8b9]/65 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e3550]">
          <div>
            <div className="text-[11px] font-mono text-[#0ac8b9] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Live Mini-Game Push · Syncs to All Players Instantly</span>
            </div>
            <h3 className="font-display font-bold text-lg text-[#f0e6d2] mt-0.5">
              Interactive Hextech Vaults &amp; Noxian Ciphers
            </h3>
          </div>

          {campaign.activePuzzle && campaign.activePuzzle.status === 'active' && (
            <button
              type="button"
              onClick={() => saveCampaign({ activePuzzle: null })}
              className="px-3 py-1.5 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/70 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Active Puzzle ({campaign.activePuzzle.title})</span>
            </button>
          )}
        </div>

        {/* Mode & Preset Picker */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPuzzleType('hextech_rings');
              const p = HEXTECH_VAULT_PRESETS[0];
              setPuzzleTitle(p.title);
              setPuzzleFlavor(p.flavor);
              setPuzzleDifficulty(p.difficulty);
            }}
            className={`px-3.5 py-2 rounded text-xs font-semibold border cursor-pointer ${
              puzzleType === 'hextech_rings'
                ? 'bg-[#0f223d] border-[#0ac8b9] text-[#7ef9ee]'
                : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
            }`}
          >
            Concentric Hextech Circuit Rings
          </button>
          <button
            type="button"
            onClick={() => {
              setPuzzleType('noxian_cipher');
              const p = NOXIAN_CIPHER_PRESETS[0];
              setPuzzleTitle(p.title);
              setPuzzleFlavor(p.flavor);
              setPuzzleDifficulty(p.difficulty);
              setCipherPhrase(p.plaintext);
              setCipherClue(p.clue);
            }}
            className={`px-3.5 py-2 rounded text-xs font-semibold border cursor-pointer ${
              puzzleType === 'noxian_cipher'
                ? 'bg-[#250b12] border-red-500 text-rose-200'
                : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8]'
            }`}
          >
            Noxian Rune Cipher Decoder
          </button>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap gap-1.5">
          {puzzleType === 'hextech_rings'
            ? HEXTECH_VAULT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPuzzleTitle(p.title);
                    setPuzzleFlavor(p.flavor);
                    setPuzzleDifficulty(p.difficulty);
                  }}
                  className="px-2.5 py-1 rounded bg-[#010a13] hover:bg-[#10223b] border border-[#1e3550] text-[11px] text-[#c9d4e4] cursor-pointer"
                >
                  {p.title} ({p.difficulty})
                </button>
              ))
            : NOXIAN_CIPHER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPuzzleTitle(p.title);
                    setPuzzleFlavor(p.flavor);
                    setPuzzleDifficulty(p.difficulty);
                    setCipherPhrase(p.plaintext);
                    setCipherClue(p.clue);
                  }}
                  className="px-2.5 py-1 rounded bg-[#010a13] hover:bg-[#240d13] border border-[#1e3550] text-[11px] text-[#c9d4e4] cursor-pointer"
                >
                  {p.title} ({p.difficulty})
                </button>
              ))}
        </div>

        <form onSubmit={handleLaunchPuzzle} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Vault / Lock Title</label>
            <input
              type="text"
              required
              value={puzzleTitle}
              onChange={(e) => setPuzzleTitle(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Difficulty</label>
            <select
              value={puzzleDifficulty}
              onChange={(e) => setPuzzleDifficulty(e.target.value as any)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            >
              <option value="Apprentice">Apprentice (3 Free Rings / Easy Shift)</option>
              <option value="Artisan">Artisan (3 Coupled Rings / Mid Shift)</option>
              <option value="Master">Master (4 Coupled Rings / Deep Shift)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Gold Gears Reward</label>
            <input
              type="number"
              min={0}
              step={25}
              value={puzzleRewardGold}
              onChange={(e) => setPuzzleRewardGold(Number(e.target.value))}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs font-mono text-[#facc15]"
            />
          </div>

          {puzzleType === 'noxian_cipher' && (
            <>
              <div>
                <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Secret Passphrase (Plaintext)</label>
                <input
                  type="text"
                  required
                  value={cipherPhrase}
                  onChange={(e) => setCipherPhrase(e.target.value.toUpperCase())}
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs font-mono uppercase text-[#7ef9ee]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Lore Clue</label>
                <input
                  type="text"
                  value={cipherClue}
                  onChange={(e) => setCipherClue(e.target.value)}
                  className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
                />
              </div>
            </>
          )}

          <div className="md:col-span-2">
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Scene Description</label>
            <input
              type="text"
              value={puzzleFlavor}
              onChange={(e) => setPuzzleFlavor(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Unlock Outcome Note</label>
            <input
              type="text"
              value={puzzleRewardNote}
              onChange={(e) => setPuzzleRewardNote(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handlePreviewPractice}
              className="px-4 py-2 rounded bg-[#091428] hover:bg-[#122645] border border-[#0ac8b9]/70 text-[#7ef9ee] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Test / Practice Lock</span>
            </button>
            <button
              type="submit"
              className="hextech-btn-gold px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Push Puzzle Live to Players’ Screens</span>
            </button>
          </div>
        </form>
      </section>

      {/* SECTION 2: SENTIENT WEAPON & DARKIN WHISPERS */}
      <section className="hextech-panel p-5 border-rose-500/55 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1e3550]">
          <div>
            <div className="text-[11px] font-mono text-rose-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              <span>Cursed, Darkin &amp; Ancient Hextech Relic Transmissions</span>
            </div>
            <h3 className="font-display font-bold text-lg text-[#f0e6d2] mt-0.5">
              Sentient Weapon &amp; Darkin Whispers
            </h3>
          </div>

          {campaign.activeWeaponWhisper && campaign.activeWeaponWhisper.status === 'active' && (
            <button
              type="button"
              onClick={() => saveCampaign({ activeWeaponWhisper: null })}
              className="px-3 py-1.5 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/70 text-rose-200 text-xs font-semibold cursor-pointer"
            >
              Clear Active Whisper
            </button>
          )}
        </div>

        {/* Detected Sentient Gear on Party Members */}
        {characters.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs">
            {characters.map((c) => {
              const detected = detectSentientGearOnCharacter(c);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setWhisperTargetId(c.id);
                    if (detected[0]) setWhisperWeapon(detected[0]);
                  }}
                  className={`px-3 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                    whisperTargetId === c.id
                      ? 'bg-rose-950/60 border-rose-400 text-[#f0e6d2]'
                      : 'bg-[#010a13] border-[#1e3550] text-[#a0b0c8] hover:text-white'
                  }`}
                >
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-[10px] font-mono text-rose-300">
                    {detected.length > 0 ? `Relics: ${detected.slice(0, 2).join(', ')}` : 'No cursed gear detected'}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Whisper Presets */}
        <div className="flex flex-wrap gap-1.5">
          {SENTIENT_WHISPER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setWhisperWeapon(p.weaponName);
                setWhisperArchetype(p.entityArchetype);
                setWhisperQuote(p.quote);
                setWhisperDemand(p.demand);
                setWillpowerDc(p.willpowerDc);
                setCorruptionOnFail(p.corruptionOnFail);
              }}
              className="px-2.5 py-1 rounded bg-[#010a13] hover:bg-[#230b14] border border-rose-900/60 text-[11px] text-rose-200 cursor-pointer"
            >
              {p.weaponName}
            </button>
          ))}
        </div>

        <form onSubmit={handlePushWhisper} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Target Champion</label>
            <select
              value={whisperTargetId}
              onChange={(e) => setWhisperTargetId(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            >
              <option value="all">Broadcast to Entire Party</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.className})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Sentient Weapon / Relic</label>
            <input
              type="text"
              required
              value={whisperWeapon}
              onChange={(e) => setWhisperWeapon(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Entity Archetype</label>
            <select
              value={whisperArchetype}
              onChange={(e) => setWhisperArchetype(e.target.value as any)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            >
              <option value="darkin">Darkin War-Spirit (Crimson)</option>
              <option value="cursed">Shadow Isles Cursed Blade (Mist)</option>
              <option value="hextech_relic">Ancient Evolving Hexcore (Cyan)</option>
              <option value="void_artifact">Void Artifact (Violet)</option>
            </select>
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Eerie Whispered Quote</label>
            <textarea
              rows={2}
              required
              value={whisperQuote}
              onChange={(e) => setWhisperQuote(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-mono text-[#a0b0c8] mb-1">Weapon Demand / Temptation</label>
            <input
              type="text"
              value={whisperDemand}
              onChange={(e) => setWhisperDemand(e.target.value)}
              className="w-full bg-[#010a13] border border-[#1e3550] rounded px-3 py-2 text-xs text-[#f0e6d2]"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-[#f0e6d2] cursor-pointer">
              <input
                type="checkbox"
                checked={requiresWillpower}
                onChange={(e) => setRequiresWillpower(e.target.checked)}
                className="accent-rose-500"
              />
              <span>Willpower Check</span>
            </label>
            {requiresWillpower && (
              <input
                type="number"
                min={8}
                max={25}
                value={willpowerDc}
                onChange={(e) => setWillpowerDc(Number(e.target.value))}
                className="w-16 bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-[#facc15]"
                title="Willpower Save DC"
              />
            )}
            <input
              type="number"
              min={5}
              max={40}
              value={corruptionOnFail}
              onChange={(e) => setCorruptionOnFail(Number(e.target.value))}
              className="w-16 bg-[#010a13] border border-[#1e3550] rounded px-2 py-1 text-xs font-mono text-fuchsia-300"
              title="Corruption % added on fail/yield"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Push Whisper to Player’s Screen</span>
            </button>
          </div>
        </form>

        {/* Recent Whisper Resolutions */}
        {(campaign.weaponWhisperLog || []).length > 0 && (
          <div className="pt-2 border-t border-[#1e3550] space-y-2">
            <div className="text-[11px] font-mono text-[#a0b0c8]">Recent Whisper Responses</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {(campaign.weaponWhisperLog || []).slice(0, 6).map((w) => (
                <div key={w.id} className="p-2.5 rounded bg-[#010a13] border border-[#1e3550] text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="text-rose-200">{w.weaponName}</strong> →{' '}
                    <span className="text-[#f0e6d2]">{w.targetCharacterName}</span>
                    <span className="text-[#8fa2bd] ml-2 italic">{w.quote.slice(0, 60)}...</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#0ac8b9]">
                    {w.resolutions && w.resolutions.length > 0
                      ? w.resolutions
                          .map((r) => `${r.characterName}: ${r.outcome.toUpperCase()}${r.total !== undefined ? ` (${r.total})` : ''}`)
                          .join(' · ')
                      : 'Awaiting response'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {practicePuzzle && (
        <HextechPuzzleModal
          puzzle={practicePuzzle}
          characters={characters}
          isPractice
          onClose={() => setPracticePuzzle(null)}
          onSolved={(solver) => {
            showToast(`Practice lock solved by ${solver?.name || 'Tester'}!`);
          }}
        />
      )}
    </div>
  );
};
