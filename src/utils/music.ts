import type { MapConfig } from "@/data/maps";

const BGM_KEY = "monopoli-dunia:bgm:v1";

type BgmStyle = MapConfig["bgmStyle"];

let bgmCtx: AudioContext | null = null;
let bgmTimer: number | null = null;
let bgmStep = 0;
let bgmEnabled = true;
let currentStyle: BgmStyle = "lounge";

try {
  const saved = localStorage.getItem(BGM_KEY);
  if (saved === "0") bgmEnabled = false;
} catch {
  bgmEnabled = true;
}

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!bgmCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    bgmCtx = new Ctx();
  }
  if (bgmCtx.state === "suspended") {
    void bgmCtx.resume();
  }
  return bgmCtx;
}

function playNote(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.03);
}

// Upbeat board-game loops per map vibe (16-step patterns, frequencies in Hz)
const PATTERNS: Record<
  BgmStyle,
  {
    tempoMs: number;
    leadType: OscillatorType;
    bassType: OscillatorType;
    melody: Array<number | null>;
    bass: Array<number | null>;
  }
> = {
  // Warm cheerful jazz-lounge (World Map)
  lounge: {
    tempoMs: 250,
    leadType: "triangle",
    bassType: "sine",
    melody: [
      523.25, null, 659.25, 783.99, null, 659.25, 587.33, null,
      493.88, null, 587.33, 698.46, 659.25, null, 523.25, null,
    ],
    bass: [
      130.81, null, null, 196.0, 146.83, null, null, 220.0,
      196.0, null, null, 146.83, 130.81, null, 196.0, null,
    ],
  },
  // Bright pentatonic marimba vibe (Nusantara & Asia Map)
  tropical: {
    tempoMs: 230,
    leadType: "sine",
    bassType: "triangle",
    melody: [
      523.25, 587.33, 659.25, null, 783.99, null, 659.25, 587.33,
      523.25, null, 440.0, 523.25, 659.25, null, 587.33, null,
    ],
    bass: [
      130.81, null, 196.0, null, 174.61, null, 196.0, null,
      146.83, null, 196.0, null, 130.81, null, 164.81, null,
    ],
  },
  // Dreamy sci-fi arpeggio (Galaxy Map)
  synth: {
    tempoMs: 215,
    leadType: "triangle",
    bassType: "sawtooth",
    melody: [
      440.0, 523.25, 659.25, 880.0, 659.25, null, 587.33, 659.25,
      392.0, 493.88, 587.33, 783.99, 659.25, null, 523.25, null,
    ],
    bass: [
      110.0, null, null, 110.0, 87.31, null, null, 87.31,
      98.0, null, null, 98.0, 130.81, null, 98.0, null,
    ],
  },
};

export function isBgmEnabled(): boolean {
  return bgmEnabled;
}

export function setBgmEnabled(enabled: boolean): void {
  bgmEnabled = enabled;
  try {
    localStorage.setItem(BGM_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
  if (!enabled) {
    stopBgm();
  }
}

export function startBgm(style: BgmStyle = currentStyle): void {
  currentStyle = style;
  if (!bgmEnabled) return;
  stopBgm();

  const ctx = ensureCtx();
  if (!ctx) return;

  const pattern = PATTERNS[style];
  bgmStep = 0;

  const tick = () => {
    if (!bgmEnabled || !bgmCtx) return;
    if (bgmCtx.state === "suspended") return;
    const idx = bgmStep % pattern.melody.length;
    const leadFreq = pattern.melody[idx];
    const bassFreq = pattern.bass[idx];

    if (leadFreq) {
      playNote(bgmCtx, leadFreq, 0.24, pattern.leadType, 0.032);
    }
    if (bassFreq) {
      playNote(
        bgmCtx,
        bassFreq,
        0.32,
        pattern.bassType,
        pattern.bassType === "sawtooth" ? 0.014 : 0.035,
      );
    }
    bgmStep += 1;
  };

  tick();
  bgmTimer = window.setInterval(tick, pattern.tempoMs);
}

export function stopBgm(): void {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}
