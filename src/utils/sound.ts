const MUTE_KEY = "monopoli-dunia:muted:v1";

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedState: boolean = false;

try {
  mutedState = localStorage.getItem(MUTE_KEY) === "1";
} catch {
  mutedState = false;
}

function getContext(): AudioContext | null {
  if (mutedState || typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  return mutedState;
}

export function setSoundMuted(muted: boolean): void {
  mutedState = muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // ignore
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playNoise(
  duration: number,
  options?: {
    filterType?: BiquadFilterType;
    freq?: number;
    endFreq?: number;
    q?: number;
    volume?: number;
    delay?: number;
  },
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + (options?.delay ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = options?.filterType ?? "bandpass";
  const startF = options?.freq ?? 1200;
  filter.frequency.setValueAtTime(startF, now);
  if (options?.endFreq) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, options.endFreq),
      now + duration,
    );
  }
  if (options?.q) filter.Q.setValueAtTime(options.q, now);

  const gain = ctx.createGain();
  const vol = options?.volume ?? 0.14;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + duration + 0.03);
}

function playTone(
  freq: number,
  duration: number,
  options?: {
    type?: OscillatorType;
    volume?: number;
    delay?: number;
    endFreq?: number;
  },
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + (options?.delay ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = options?.type ?? "sine";
  osc.frequency.setValueAtTime(freq, now);
  if (options?.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFreq),
      now + duration,
    );
  }

  const vol = options?.volume ?? 0.14;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  click() {
    playTone(540, 0.055, { type: "triangle", volume: 0.08, endFreq: 420 });
  },

  chargeTick(powerPct: number) {
    const freq = 280 + (powerPct / 100) * 420;
    playTone(freq, 0.04, { type: "sine", volume: 0.05 });
  },

  diceToss(
    isDouble: boolean,
    skinId: "classic" | "gold" | "frost" | "dragon" | "cyber" = "classic",
  ) {
    if (skinId === "cyber") {
      // 1. High-voltage charge-up sweep
      playTone(180, 0.28, { type: "sawtooth", volume: 0.09, delay: 0.01, endFreq: 1350 });
      playNoise(0.24, { filterType: "highpass", freq: 3200, endFreq: 6000, volume: 0.08, delay: 0.02 });
      // 2. Massive lightning strike + sub-bass thunderclap on landing!
      playNoise(0.38, { filterType: "bandpass", freq: 2600, endFreq: 420, q: 1.2, volume: 0.24, delay: 0.34 });
      playTone(135, 0.36, { type: "sine", volume: 0.24, delay: 0.34, endFreq: 36 });
      // 3. Secondary electric crackles & synth sparkle
      playNoise(0.14, { filterType: "highpass", freq: 4200, volume: 0.14, delay: 0.56 });
      playTone(988, 0.12, { type: "square", volume: 0.06, delay: 0.58, endFreq: 1480 });
      playTone(1318, 0.16, { type: "triangle", volume: 0.1, delay: 0.68, endFreq: 1760 });
    } else if (skinId === "dragon") {
      // 1. Roaring flame whoosh as dice launch
      playNoise(0.42, { filterType: "bandpass", freq: 340, endFreq: 1500, q: 1.5, volume: 0.2, delay: 0.02 });
      playTone(110, 0.32, { type: "sawtooth", volume: 0.09, delay: 0.04, endFreq: 68 });
      // 2. Volcanic fiery boom on table impact
      playTone(150, 0.38, { type: "sine", volume: 0.26, delay: 0.35, endFreq: 38 });
      playNoise(0.45, { filterType: "lowpass", freq: 1400, endFreq: 220, volume: 0.24, delay: 0.35 });
      // 3. Crackling ember pops
      playNoise(0.06, { filterType: "highpass", freq: 3400, volume: 0.12, delay: 0.55 });
      playNoise(0.05, { filterType: "highpass", freq: 4200, volume: 0.1, delay: 0.64 });
      playNoise(0.06, { filterType: "highpass", freq: 3000, volume: 0.09, delay: 0.74 });
    } else if (skinId === "frost") {
      // 1. Icy blizzard wind swirl
      playNoise(0.55, { filterType: "bandpass", freq: 1800, endFreq: 4800, q: 2.2, volume: 0.14, delay: 0.02 });
      // 2. Crisp crystalline shatter + shimmering ice bells cascade
      playNoise(0.16, { filterType: "highpass", freq: 5000, volume: 0.12, delay: 0.36 });
      const iceNotes = [1046.5, 1318.5, 1568, 1975.5, 2093, 2637];
      iceNotes.forEach((n, i) => {
        playTone(n, 0.24, {
          type: "sine",
          volume: 0.1 - i * 0.01,
          delay: 0.36 + i * 0.055,
        });
      });
    } else if (skinId === "gold") {
      // 1. Royal chime lift + metallic coin cascade!
      const coins = [1396.9, 1760, 2093, 1568, 2349.3, 1975.5, 2637, 2093];
      coins.forEach((n, i) => {
        playTone(n, 0.18, {
          type: "sine",
          volume: 0.11,
          delay: 0.04 + i * 0.075,
        });
      });
      // 2. Heavy golden chest thud + royal chord on landing
      playTone(160, 0.22, { type: "triangle", volume: 0.18, delay: 0.36, endFreq: 75 });
      playTone(523.25, 0.28, { type: "triangle", volume: 0.11, delay: 0.42 });
      playTone(659.25, 0.28, { type: "triangle", volume: 0.11, delay: 0.46 });
      playTone(783.99, 0.34, { type: "sine", volume: 0.12, delay: 0.5 });
    } else {
      // Classic rich wooden cup rattle + solid tabletop double bounce
      playNoise(0.08, { filterType: "bandpass", freq: 1400, volume: 0.12, delay: 0.02 });
      playNoise(0.08, { filterType: "bandpass", freq: 1800, volume: 0.1, delay: 0.11 });
      playTone(185, 0.14, { type: "triangle", volume: 0.22, delay: 0.35, endFreq: 78 });
      playNoise(0.07, { filterType: "lowpass", freq: 1200, volume: 0.15, delay: 0.35 });
      playTone(230, 0.11, { type: "triangle", volume: 0.17, delay: 0.41, endFreq: 105 });
      playTone(255, 0.08, { type: "triangle", volume: 0.12, delay: 0.59, endFreq: 145 });
      playNoise(0.04, { filterType: "bandpass", freq: 1600, volume: 0.09, delay: 0.62 });
      playTone(300, 0.05, { type: "triangle", volume: 0.08, delay: 0.76, endFreq: 195 });
    }
    if (isDouble) {
      playTone(587.33, 0.16, { type: "sine", volume: 0.14, delay: 0.85 });
      playTone(880, 0.2, { type: "sine", volume: 0.15, delay: 0.94 });
      playTone(1174.66, 0.3, { type: "sine", volume: 0.15, delay: 1.03 });
    }
  },

  step(stepIndex: number) {
    // Gentle wooden pawn hop with subtle ascending musical scale
    const scale = [330, 350, 392, 440, 494, 523, 587, 659];
    const freq = scale[stepIndex % scale.length];
    playTone(freq, 0.09, {
      type: "triangle",
      volume: 0.13,
      endFreq: freq * 1.15,
    });
  },

  passGo() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, 0.18, { type: "sine", volume: 0.14, delay: i * 0.075 });
    });
  },

  buy() {
    playTone(659.25, 0.12, { type: "sine", volume: 0.14 });
    playTone(987.77, 0.22, { type: "sine", volume: 0.15, delay: 0.08 });
  },

  payMoney() {
    playTone(440, 0.11, { type: "triangle", volume: 0.12, endFreq: 310 });
    playTone(310, 0.16, {
      type: "triangle",
      volume: 0.11,
      delay: 0.09,
      endFreq: 220,
    });
  },

  cardFlip() {
    playTone(380, 0.08, { type: "sine", volume: 0.1, endFreq: 720 });
    playTone(720, 0.16, { type: "triangle", volume: 0.11, delay: 0.07 });
  },

  build() {
    playTone(392, 0.08, { type: "square", volume: 0.06 });
    playTone(523.25, 0.1, { type: "triangle", volume: 0.13, delay: 0.07 });
    playTone(659.25, 0.18, { type: "sine", volume: 0.14, delay: 0.14 });
  },

  auctionBid() {
    playTone(310, 0.06, { type: "triangle", volume: 0.14, endFreq: 180 });
    playTone(420, 0.07, { type: "triangle", volume: 0.1, delay: 0.06 });
  },

  auctionWin() {
    playTone(523.25, 0.11, { type: "triangle", volume: 0.14 });
    playTone(659.25, 0.11, { type: "triangle", volume: 0.14, delay: 0.09 });
    playTone(783.99, 0.24, { type: "sine", volume: 0.16, delay: 0.18 });
  },

  jail() {
    playTone(220, 0.18, { type: "sawtooth", volume: 0.08, endFreq: 145 });
    playTone(155, 0.32, {
      type: "sawtooth",
      volume: 0.09,
      delay: 0.16,
      endFreq: 105,
    });
  },

  bankrupt() {
    const notes = [311.13, 293.66, 277.18, 220];
    notes.forEach((n, i) => {
      playTone(n, i === 3 ? 0.45 : 0.16, {
        type: "sawtooth",
        volume: 0.08,
        delay: i * 0.14,
      });
    });
  },

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    notes.forEach((n, i) => {
      playTone(n, i === notes.length - 1 ? 0.45 : 0.15, {
        type: "sine",
        volume: 0.16,
        delay: delays[i],
      });
    });
  },

  endTurn() {
    playTone(480, 0.08, { type: "sine", volume: 0.09, endFreq: 560 });
  },
};
