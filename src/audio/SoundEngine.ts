type BgmTrack = 'none' | 'lobby' | 'minigame' | 'victory';

interface NoteStep {
  freq: number; // 0 = rest
  dur: number;  // beats
  bass?: number;
}

// Cheerful music-box / xylophone storybook melodies (Hz)
const TRACKS: Record<Exclude<BgmTrack, 'none'>, { bpm: number; notes: NoteStep[] }> = {
  lobby: {
    bpm: 124,
    notes: [
      { freq: 523.25, dur: 0.5, bass: 261.63 }, // C5
      { freq: 659.25, dur: 0.5 },               // E5
      { freq: 783.99, dur: 0.5, bass: 196.0 },  // G5
      { freq: 659.25, dur: 0.5 },               // E5
      { freq: 698.46, dur: 0.5, bass: 174.61 }, // F5
      { freq: 880.0, dur: 0.5 },                // A5
      { freq: 783.99, dur: 1.0, bass: 196.0 },  // G5
      { freq: 587.33, dur: 0.5, bass: 293.66 }, // D5
      { freq: 698.46, dur: 0.5 },               // F5
      { freq: 659.25, dur: 0.5, bass: 261.63 }, // E5
      { freq: 523.25, dur: 0.5 },               // C5
      { freq: 587.33, dur: 0.5, bass: 196.0 },  // D5
      { freq: 659.25, dur: 0.5 },               // E5
      { freq: 523.25, dur: 1.0, bass: 261.63 }, // C5
    ],
  },
  minigame: {
    bpm: 144,
    notes: [
      { freq: 523.25, dur: 0.5, bass: 261.63 },
      { freq: 587.33, dur: 0.5 },
      { freq: 659.25, dur: 0.5, bass: 196.0 },
      { freq: 783.99, dur: 0.5 },
      { freq: 880.0, dur: 0.5, bass: 220.0 },
      { freq: 783.99, dur: 0.5 },
      { freq: 659.25, dur: 0.5, bass: 261.63 },
      { freq: 523.25, dur: 0.5 },
      { freq: 698.46, dur: 0.5, bass: 174.61 },
      { freq: 659.25, dur: 0.5 },
      { freq: 587.33, dur: 0.5, bass: 196.0 },
      { freq: 659.25, dur: 0.5 },
      { freq: 783.99, dur: 0.5, bass: 196.0 },
      { freq: 1046.5, dur: 0.5 },
      { freq: 783.99, dur: 1.0, bass: 261.63 },
    ],
  },
  victory: {
    bpm: 132,
    notes: [
      { freq: 523.25, dur: 0.5, bass: 261.63 },
      { freq: 659.25, dur: 0.5 },
      { freq: 783.99, dur: 0.5, bass: 196.0 },
      { freq: 1046.5, dur: 1.0, bass: 261.63 },
      { freq: 880.0, dur: 0.5 },
      { freq: 1046.5, dur: 0.5, bass: 174.61 },
      { freq: 987.77, dur: 0.5 },
      { freq: 880.0, dur: 0.5, bass: 196.0 },
      { freq: 783.99, dur: 1.0, bass: 261.63 },
      { freq: 659.25, dur: 0.5 },
      { freq: 783.99, dur: 0.5, bass: 196.0 },
      { freq: 1046.5, dur: 1.0, bass: 261.63 },
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;

  private currentTrack: BgmTrack = 'none';
  private stepIdx = 0;
  private timerId: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.22;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
    }
  }

  startBgm(track: BgmTrack): void {
    if (this.currentTrack === track) return;
    this.stopBgm();
    this.currentTrack = track;
    this.stepIdx = 0;
    if (track === 'none') return;

    const scheduleNext = () => {
      if (this.currentTrack !== track) return;
      const spec = TRACKS[track];
      const step = spec.notes[this.stepIdx % spec.notes.length];
      this.stepIdx += 1;

      const beatMs = (60 / spec.bpm) * 1000;
      const durSec = (step.dur * 60) / spec.bpm;

      if (!this.muted) {
        this.playMusicBoxTone(step.freq, durSec * 0.9, 0.45);
        if (step.bass) {
          this.playBassPluck(step.bass, durSec * 1.15, 0.25);
        }
      }

      this.timerId = window.setTimeout(scheduleNext, step.dur * beatMs);
    };

    scheduleNext();
  }

  stopBgm(): void {
    this.currentTrack = 'none';
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private playMusicBoxTone(freq: number, durSec: number, gainLevel: number): void {
    if (freq <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.16, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.08, durSec));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(this.bgmGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + durSec + 0.03);
    overtone.stop(now + durSec + 0.03);
  }

  private playBassPluck(freq: number, durSec: number, gainLevel: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + durSec + 0.03);
  }

  // ---------------------------------------------------------------------------
  // SFX Library (Spec Section 6.4)
  // ---------------------------------------------------------------------------

  /** sfx_face_change: Magical sparkle ding-dong */
  playFaceChange(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  /** sfx_oink_confirm: Cute cartoon piggy snort + joyful chord */
  playOinkConfirm(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Two short comical snort pulses
    [0, 0.11].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.05);
      osc.frequency.exponentialRampToValueAtTime(155, t + 0.09);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620, t);
      filter.Q.setValueAtTime(3.2, t);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.1);
    });

    // Happy major chord chime
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const t = now + 0.22 + idx * 0.03;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** sfx_bubble_pop: Crisp soap bubble pop */
  playBubblePop(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const base = 420 + Math.random() * 260;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.07);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** sfx_plate_stack: Sparkling ceramic chime when plate is clean */
  playPlateStack(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [783.99, 1046.5, 1318.5].forEach((f, i) => {
      const t = now + i * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.26, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  /** sfx_slice_fruit: Crisp juicy swoosh + pop */
  playSliceFruit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // White noise swoosh
    const bufferSize = Math.floor(ctx.sampleRate * 0.11);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.1);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    noise.start(now);

    // Bright fruity ping
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880 + Math.random() * 220, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.08);
    og.gain.setValueAtTime(0.22, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** sfx_ew_sock: Playful descending cartoon boing for hitting smelly sock/mud */
  playEwSock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /** sfx_firework_launch: Rising whistle whoosh */
  playFireworkLaunch(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.45);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** sfx_firework_boom: Festive low boom + glittering crackle */
  playFireworkBoom(isMega = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Soft punchy bass thump
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(isMega ? 150 : 120, now);
    boom.frequency.exponentialRampToValueAtTime(38, now + 0.35);
    bg.gain.setValueAtTime(isMega ? 0.45 : 0.34, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    boom.connect(bg);
    bg.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.4);

    // Filtered noise burst
    const duration = isMega ? 0.55 : 0.36;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(isMega ? 1600 : 1100, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);

    if (isMega) {
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
        const t = now + 0.08 + idx * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    }
  }

  /** sfx_countdown_beep */
  playCountdownBeep(isGo = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isGo ? 1046.5 : 587.33, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.3, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.34 : 0.16));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (isGo ? 0.36 : 0.18));
  }

  /** sfx_camera_shutter: Crisp mechanical shutter click */
  playCameraShutter(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [0, 0.075].forEach((offset, i) => {
      const t = now + offset;
      const len = Math.floor(ctx.sampleRate * 0.055);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let k = 0; k < len; k++) {
        data[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 2.5);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(i === 0 ? 2200 : 1500, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.45, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      src.start(t);
    });
  }

  /** Victory fanfare chord */
  playVictoryFanfare(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}

export const soundEngine = new SoundEngine();
