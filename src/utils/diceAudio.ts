import { DiceSoundProfile } from '../data/diceSetsData';

// Web Audio API Synthesizer for high-fidelity physical tabletop dice bounces & fanfares
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playDiceImpactSound(
  bounceIntensity: number = 1.0,
  profile: DiceSoundProfile = 'heavy_dragon',
  volume: number = 0.8
) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gainNode = ctx.createGain();
    const finalVolume = Math.min(1, Math.max(0, volume * Math.min(1.2, bounceIntensity)));
    gainNode.gain.setValueAtTime(finalVolume * 0.45, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    gainNode.connect(ctx.destination);

    // 1. Thud Oscillator (Impact Bass)
    const osc = ctx.createOscillator();
    let baseFreq = 120;
    if (profile === 'heavy_dragon' || profile === 'ancient_stone') baseFreq = 85;
    else if (profile === 'volcanic_blast' || profile === 'iron_clang') baseFreq = 95;
    else if (profile === 'crystal_harp') baseFreq = 340;
    else if (profile === 'starlight_magic') baseFreq = 260;
    else if (profile === 'spectral_chime') baseFreq = 190;

    osc.type = profile === 'crystal_harp' || profile === 'starlight_magic' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * (1 + (bounceIntensity - 1) * 0.2), now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, now + 0.14);
    osc.connect(gainNode);
    osc.start(now);
    osc.stop(now + 0.16);

    // 2. Click / Surface Crack transient
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008));
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = profile === 'crystal_harp' || profile === 'starlight_magic' ? 'highpass' : 'bandpass';
    filter.frequency.setValueAtTime(profile === 'starlight_magic' ? 2400 : 900, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(finalVolume * 0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    whiteNoise.start(now);
    whiteNoise.stop(now + 0.06);

    // 3. Special harmonic bell for crystal / starlight / spectral
    if (profile === 'starlight_magic' || profile === 'crystal_harp' || profile === 'spectral_chime') {
      const bellOsc = ctx.createOscillator();
      bellOsc.type = 'sine';
      const chimeFreq = profile === 'starlight_magic' ? 880 : profile === 'crystal_harp' ? 1174 : 659;
      bellOsc.frequency.setValueAtTime(chimeFreq, now);

      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(finalVolume * 0.2, now);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

      bellOsc.connect(bellGain);
      bellGain.connect(ctx.destination);
      bellOsc.start(now);
      bellOsc.stop(now + 0.32);
    }
  } catch (err) {
    // AudioContext autoplay restrictions or inactive tab
  }
}

export function playNat20Celebration(profile: DiceSoundProfile = 'starlight_magic', volume: number = 0.8) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = profile === 'starlight_magic' 
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51] // C Major Starlight Arpeggio
      : [440, 554.37, 659.25, 880, 1108.73];      // A Major Royal Fanfare

    notes.forEach((freq, idx) => {
      const startTime = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = profile === 'starlight_magic' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume * 0.25, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.65);
    });
  } catch (err) {
    // Ignore audio errors
  }
}

export function playNat1Fumble(volume: number = 0.8) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.45);

    gain.gain.setValueAtTime(volume * 0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.52);
  } catch (err) {
    // Ignore audio errors
  }
}
