// Web Audio API Synthesizer for high-fidelity Bard's Lute simulation
// Uses a persistent singleton AudioContext with acoustic resonant harmonics

let luteAudioCtx: AudioContext | null = null;

export function getLuteAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!luteAudioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      luteAudioCtx = new AudioContextClass();
    }
  }
  if (luteAudioCtx && luteAudioCtx.state === 'suspended') {
    luteAudioCtx.resume().catch(() => {});
  }
  return luteAudioCtx;
}

export interface LuteNoteEvent {
  note: string; // chord or string note
  type: 'chord' | 'string';
  time: number; // millisecond timestamp relative to start
}

// Lute Open Strings frequencies (Medieval / Renaissance lute tuning)
export const LUTE_STRINGS = [
  { id: 'str-1', label: '1st (Chanterelle)', note: 'G4', freq: 392.00, gauge: 1 },
  { id: 'str-2', label: '2nd String', note: 'D4', freq: 293.66, gauge: 1.5 },
  { id: 'str-3', label: '3rd String', note: 'A3', freq: 220.00, gauge: 2 },
  { id: 'str-4', label: '4th String', note: 'F3', freq: 174.61, gauge: 2.5 },
  { id: 'str-5', label: '5th String', note: 'C3', freq: 130.81, gauge: 3 },
  { id: 'str-6', label: '6th (Bass Drone)', note: 'G2', freq: 98.00, gauge: 3.5 },
];

export const LUTE_CHORDS: Record<string, { name: string; label: string; freqs: number[]; mood: string }> = {
  'C': { name: 'C Major', label: 'Bright Dawn', freqs: [130.81, 196.00, 261.63, 329.63, 392.00], mood: 'Uplifting' },
  'G': { name: 'G Major', label: 'Tavern Hall', freqs: [98.00, 146.83, 196.00, 246.94, 293.66, 392.00], mood: 'Festive' },
  'Am': { name: 'A Minor', label: 'Somber Legend', freqs: [110.00, 164.81, 220.00, 261.63, 329.63], mood: 'Melancholic' },
  'F': { name: 'F Major', label: 'Wildwood Road', freqs: [174.61, 220.00, 261.63, 349.23], mood: 'Advising' },
  'Em': { name: 'E Minor', label: 'Deep Mountain', freqs: [82.41, 123.47, 164.81, 196.00, 246.94, 329.63], mood: 'Mysterious' },
  'D': { name: 'D Major', label: 'Royal Triumph', freqs: [146.83, 220.00, 293.66, 369.99], mood: 'Victorious' },
  'Dm': { name: 'D Minor', label: 'Forsaken Ruins', freqs: [146.83, 220.00, 293.66, 349.23], mood: 'Ominous' },
  'E7': { name: 'E Dominant', label: 'Bard’s Flourish', freqs: [82.41, 123.47, 164.81, 207.65, 293.66], mood: 'Dramatic' },
};

export const PRESET_SONGS: Array<{ id: string; title: string; desc: string; events: LuteNoteEvent[] }> = [
  {
    id: 'hearth_jig',
    title: 'The Bilgewater Slaughter-Dock Jig',
    desc: 'Brisk, rowdy shanty strummed in Bilgewater taverns over grog and dice.',
    events: [
      { note: 'G', type: 'chord', time: 0 },
      { note: 'C', type: 'chord', time: 450 },
      { note: 'D', type: 'chord', time: 900 },
      { note: 'G', type: 'chord', time: 1350 },
      { note: 'G4', type: 'string', time: 1800 },
      { note: 'D4', type: 'string', time: 2020 },
      { note: 'C', type: 'chord', time: 2250 },
      { note: 'D', type: 'chord', time: 2700 },
      { note: 'G', type: 'chord', time: 3150 },
    ],
  },
  {
    id: 'twisted_fate_gold_card',
    title: 'Ballad of Twisted Fate’s Gold Card',
    desc: 'Lively gambler’s serenade celebrating quick sleeves and Silver Serpents.',
    events: [
      { note: 'Am', type: 'chord', time: 0 },
      { note: 'F', type: 'chord', time: 500 },
      { note: 'C', type: 'chord', time: 1000 },
      { note: 'G', type: 'chord', time: 1500 },
      { note: 'Am', type: 'chord', time: 2000 },
      { note: 'E7', type: 'chord', time: 2500 },
      { note: 'Am', type: 'chord', time: 3000 },
    ],
  },
  {
    id: 'ancient_wyrm',
    title: 'Chime of the Elder Dragon & Spirit Blossom',
    desc: 'Slow, majestic Ionian resonance echoing through ancient mountain shrines.',
    events: [
      { note: 'Em', type: 'chord', time: 0 },
      { note: 'G2', type: 'string', time: 600 },
      { note: 'Am', type: 'chord', time: 1200 },
      { note: 'Em', type: 'chord', time: 1800 },
      { note: 'D', type: 'chord', time: 2400 },
      { note: 'Em', type: 'chord', time: 3000 },
    ],
  },
];

// Plucks a single string or synthesized note with realistic acoustic lute harmonics
export function pluckLuteNote(freq: number, volume: number = 0.7, duration: number = 1.4) {
  try {
    const ctx = getLuteAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Resonator Chamber Filter (Simulates wooden pear-shaped lute body resonance)
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.setValueAtTime(320, now);
    bodyFilter.Q.setValueAtTime(2.5, now);
    bodyFilter.gain.setValueAtTime(4.0, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.4, now);
    masterGain.gain.linearRampToValueAtTime(volume * 0.6, now + 0.008);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    bodyFilter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Fundamental string frequency (Triangle wave for rich wood string warmth)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    // Harmonic overtone 1 (Octave / 2nd harmonic)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    // Harmonic overtone 2 (Fifth / 3rd harmonic)
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.7, now);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.35, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.6);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.18, now);
    g3.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.4);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);

    g1.connect(bodyFilter);
    g2.connect(bodyFilter);
    g3.connect(bodyFilter);

    // Plectrum / Fingernail snap transient (subtle white noise click at attack)
    const snapBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.012), ctx.sampleRate);
    const snapData = snapBuffer.getChannelData(0);
    for (let i = 0; i < snapData.length; i++) {
      snapData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.002));
    }
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = snapBuffer;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(volume * 0.25, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
    snapSrc.connect(snapGain);
    snapGain.connect(bodyFilter);

    snapSrc.start(now);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    osc1.stop(now + duration);
    osc2.stop(now + duration);
    osc3.stop(now + duration);
  } catch (e) {
    // Audio autoplay or inactive context
  }
}

// Strums a full lute chord with staggered nylon/gut plucks
export function strumLuteChord(chordKey: string, volume: number = 0.8) {
  const chordDef = LUTE_CHORDS[chordKey];
  if (!chordDef) return;

  chordDef.freqs.forEach((freq, idx) => {
    // 25ms finger roll between consecutive strings
    setTimeout(() => {
      pluckLuteNote(freq, volume * 0.85, 1.6);
    }, idx * 26);
  });
}
