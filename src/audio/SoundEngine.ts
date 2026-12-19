export type BgmTrack =
  | 'none'
  | 'lobby'
  | 'wash'
  | 'pancake'
  | 'fruit'
  | 'dinner'
  | 'mud'
  | 'fireworks'
  | 'victory';

interface NoteStep {
  lead: number;     // Main melody Hz (0 = rest)
  harmony?: number; // Warm accordion / woodwind chord note
  bass?: number;    // Playful pizzicato cello/tuba bass
  dur: number;      // Beats
  snort?: boolean;  // Cute cartoon piggy oink accent on phrase turnaround
  instrument?: 'glock' | 'accordion' | 'marimba' | 'celesta' | 'brass';
}

/**
 * Playful British children's cartoon TV-style musical scores tailored to each scene!
 * Uses skip-beat bouncy rhythm, pizzicato bass, bright glockenspiel/accordion leads,
 * and whimsical piggy-snort phrase turnarounds.
 *
 * Also supports optional local MP3 drop-in override in public/assets/audio/
 * (e.g., bgm_lobby.mp3, bgm_wash.mp3, bgm_fruit.mp3, bgm_fireworks.mp3, bgm_victory.mp3)
 * when hosted locally!
 */
const TRACKS: Record<
  Exclude<BgmTrack, 'none'>,
  { bpm: number; instrument: 'glock' | 'accordion' | 'marimba' | 'celesta' | 'brass'; notes: NoteStep[] }
> = {
  // Sunny yellow-house cartoon opening bounce (G Major skip-beat feel)
  lobby: {
    bpm: 134,
    instrument: 'accordion',
    notes: [
      { lead: 783.99, harmony: 587.33, bass: 196.0, dur: 0.5 },   // G5
      { lead: 659.25, dur: 0.5 },                                 // E5
      { lead: 587.33, harmony: 493.88, bass: 293.66, dur: 0.5 },  // D5
      { lead: 493.88, dur: 0.5 },                                 // B4
      { lead: 523.25, harmony: 392.0, bass: 261.63, dur: 0.5 },   // C5
      { lead: 587.33, dur: 0.5 },                                 // D5
      { lead: 659.25, harmony: 523.25, bass: 196.0, dur: 1.0 },   // E5
      { lead: 783.99, harmony: 587.33, bass: 196.0, dur: 0.5 },   // G5
      { lead: 880.0, dur: 0.5 },                                  // A5
      { lead: 783.99, harmony: 587.33, bass: 293.66, dur: 0.5 },  // G5
      { lead: 659.25, dur: 0.5 },                                 // E5
      { lead: 587.33, harmony: 440.0, bass: 293.66, dur: 0.75 },  // D5
      { lead: 659.25, dur: 0.25 },                                // E5
      { lead: 783.99, harmony: 587.33, bass: 196.0, dur: 0.5 },   // G5
      { lead: 0, dur: 0.5, snort: true },                         // Playful piggy oink!
    ],
  },
  // MG1 Kitchen Wash Dishes — Bubbly staccato pizzicato + bright marimba
  wash: {
    bpm: 148,
    instrument: 'marimba',
    notes: [
      { lead: 523.25, harmony: 659.25, bass: 261.63, dur: 0.5 },
      { lead: 659.25, dur: 0.5 },
      { lead: 783.99, harmony: 523.25, bass: 196.0, dur: 0.5 },
      { lead: 1046.5, dur: 0.5 },
      { lead: 880.0, harmony: 698.46, bass: 174.61, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 659.25, harmony: 523.25, bass: 261.63, dur: 1.0 },
      { lead: 587.33, harmony: 493.88, bass: 196.0, dur: 0.5 },
      { lead: 698.46, dur: 0.5 },
      { lead: 659.25, harmony: 523.25, bass: 261.63, dur: 0.5 },
      { lead: 523.25, dur: 0.5 },
      { lead: 587.33, harmony: 440.0, bass: 293.66, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 523.25, harmony: 659.25, bass: 261.63, dur: 1.0 },
    ],
  },
  // MG2 Make Pancake — Cheerful kitchen whisking & flipping bounce
  pancake: {
    bpm: 146,
    instrument: 'glock',
    notes: [
      { lead: 587.33, harmony: 440.0, bass: 293.66, dur: 0.5 },
      { lead: 739.99, dur: 0.5 },
      { lead: 880.0, harmony: 587.33, bass: 220.0, dur: 0.5 },
      { lead: 987.77, dur: 0.5 },
      { lead: 880.0, harmony: 659.25, bass: 293.66, dur: 0.5 },
      { lead: 739.99, dur: 0.5 },
      { lead: 587.33, harmony: 440.0, bass: 220.0, dur: 1.0 },
      { lead: 659.25, harmony: 493.88, bass: 196.0, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 880.0, harmony: 587.33, bass: 220.0, dur: 0.5 },
      { lead: 739.99, dur: 0.5 },
      { lead: 587.33, harmony: 440.0, bass: 293.66, dur: 1.0 },
    ],
  },
  // MG3 Picnic Fruit Slice — Peppy sunny garden polka-accordion bounce
  fruit: {
    bpm: 152,
    instrument: 'accordion',
    notes: [
      { lead: 698.46, harmony: 523.25, bass: 174.61, dur: 0.5 }, // F5
      { lead: 880.0, dur: 0.5 },                                 // A5
      { lead: 1046.5, harmony: 698.46, bass: 261.63, dur: 0.5 }, // C6
      { lead: 880.0, dur: 0.5 },                                 // A5
      { lead: 932.33, harmony: 698.46, bass: 233.08, dur: 0.5 }, // Bb5
      { lead: 783.99, dur: 0.5 },                                // G5
      { lead: 698.46, harmony: 523.25, bass: 174.61, dur: 1.0 }, // F5
      { lead: 659.25, harmony: 523.25, bass: 261.63, dur: 0.5 }, // E5
      { lead: 783.99, dur: 0.5 },                                // G5
      { lead: 880.0, harmony: 698.46, bass: 174.61, dur: 0.5 },  // A5
      { lead: 698.46, dur: 0.5 },                                // F5
      { lead: 783.99, harmony: 523.25, bass: 261.63, dur: 0.5 }, // G5
      { lead: 1046.5, dur: 0.5 },                                // C6
      { lead: 698.46, harmony: 523.25, bass: 174.61, dur: 1.0 }, // F5
    ],
  },
  // MG4 Eat Dinner — Cozy Italian trattoria accordion feast waltz
  dinner: {
    bpm: 140,
    instrument: 'accordion',
    notes: [
      { lead: 659.25, harmony: 523.25, bass: 261.63, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 880.0, harmony: 659.25, bass: 220.0, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 698.46, harmony: 523.25, bass: 174.61, dur: 0.5 },
      { lead: 659.25, dur: 0.5 },
      { lead: 587.33, harmony: 493.88, bass: 196.0, dur: 1.0 },
      { lead: 659.25, harmony: 523.25, bass: 261.63, dur: 0.5 },
      { lead: 587.33, dur: 0.5 },
      { lead: 523.25, harmony: 392.0, bass: 261.63, dur: 0.5 },
      { lead: 0, dur: 0.5, snort: true },
    ],
  },
  // MG5 Jump Mud — Super bouncy muddy-puddle skip-hop rhythm!
  mud: {
    bpm: 156,
    instrument: 'marimba',
    notes: [
      { lead: 523.25, harmony: 392.0, bass: 196.0, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 659.25, harmony: 523.25, bass: 261.63, dur: 0.5 },
      { lead: 1046.5, dur: 0.5 },
      { lead: 880.0, harmony: 698.46, bass: 174.61, dur: 0.5 },
      { lead: 698.46, dur: 0.5 },
      { lead: 783.99, harmony: 587.33, bass: 196.0, dur: 0.5 },
      { lead: 0, dur: 0.5, snort: true },
    ],
  },
  // MG6 Night Fireworks — Magical starry celesta & glockenspiel waltz-sparkle
  fireworks: {
    bpm: 126,
    instrument: 'celesta',
    notes: [
      { lead: 783.99, harmony: 523.25, bass: 261.63, dur: 0.5 },
      { lead: 987.77, dur: 0.5 },
      { lead: 1046.5, harmony: 659.25, bass: 261.63, dur: 1.0 },
      { lead: 880.0, harmony: 698.46, bass: 174.61, dur: 0.5 },
      { lead: 1046.5, dur: 0.5 },
      { lead: 1174.66, harmony: 783.99, bass: 196.0, dur: 1.0 },
      { lead: 1318.51, harmony: 783.99, bass: 261.63, dur: 0.5 },
      { lead: 1174.66, dur: 0.5 },
      { lead: 1046.5, harmony: 659.25, bass: 220.0, dur: 0.5 },
      { lead: 987.77, dur: 0.5 },
      { lead: 880.0, harmony: 587.33, bass: 196.0, dur: 0.5 },
      { lead: 987.77, dur: 0.5 },
      { lead: 1046.5, harmony: 659.25, bass: 261.63, dur: 1.0 },
    ],
  },
  // Podium & Finale — Cheerful cartoon brass-bell victory parade
  victory: {
    bpm: 138,
    instrument: 'brass',
    notes: [
      { lead: 523.25, harmony: 392.0, bass: 261.63, dur: 0.5 },
      { lead: 659.25, dur: 0.5 },
      { lead: 783.99, harmony: 523.25, bass: 196.0, dur: 0.5 },
      { lead: 1046.5, harmony: 659.25, bass: 261.63, dur: 1.0 },
      { lead: 880.0, harmony: 698.46, bass: 174.61, dur: 0.5 },
      { lead: 1046.5, dur: 0.5 },
      { lead: 987.77, harmony: 783.99, bass: 196.0, dur: 0.5 },
      { lead: 880.0, dur: 0.5 },
      { lead: 783.99, harmony: 523.25, bass: 261.63, dur: 1.0 },
      { lead: 659.25, harmony: 523.25, bass: 196.0, dur: 0.5 },
      { lead: 783.99, dur: 0.5 },
      { lead: 1046.5, harmony: 659.25, bass: 261.63, dur: 0.5 },
      { lead: 0, dur: 0.5, snort: true },
    ],
  },
};

const OPTIONAL_CUSTOM_MP3: Record<Exclude<BgmTrack, 'none'>, string> = {
  lobby: '/assets/audio/bgm_lobby.mp3',
  wash: '/assets/audio/bgm_wash.mp3',
  pancake: '/assets/audio/bgm_pancake.mp3',
  fruit: '/assets/audio/bgm_fruit.mp3',
  dinner: '/assets/audio/bgm_dinner.mp3',
  mud: '/assets/audio/bgm_mud.mp3',
  fireworks: '/assets/audio/bgm_fireworks.mp3',
  victory: '/assets/audio/bgm_victory.mp3',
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
  private customAudioEl: HTMLAudioElement | null = null;
  private customChecked: Partial<Record<Exclude<BgmTrack, 'none'>, boolean>> = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.88;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.24;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.68;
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
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, this.ctx.currentTime, 0.02);
    }
    if (this.customAudioEl) {
      this.customAudioEl.muted = muted;
    }
  }

  startBgm(track: BgmTrack): void {
    if (this.currentTrack === track) return;
    this.stopBgm();
    this.currentTrack = track;
    this.stepIdx = 0;
    if (track === 'none') return;

    // Check once whether the user dropped a custom local MP3 into public/assets/audio/
    if (this.customChecked[track] === undefined) {
      const url = OPTIONAL_CUSTOM_MP3[track];
      fetch(url, { method: 'HEAD' })
        .then((res) => {
          const isAudio =
            res.ok && (res.headers.get('content-type') || '').includes('audio');
          this.customChecked[track] = isAudio;
          if (isAudio && this.currentTrack === track) {
            this.switchToCustomAudio(url);
          }
        })
        .catch(() => {
          this.customChecked[track] = false;
        });
    } else if (this.customChecked[track]) {
      this.switchToCustomAudio(OPTIONAL_CUSTOM_MP3[track]);
      return;
    }

    this.runSynthSequencer(track);
  }

  private switchToCustomAudio(url: string): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0.42;
    audio.muted = this.muted;
    this.customAudioEl = audio;
    audio.play().catch(() => {});
  }

  private runSynthSequencer(track: Exclude<BgmTrack, 'none'>): void {
    const scheduleNext = () => {
      if (this.currentTrack !== track) return;
      const spec = TRACKS[track];
      const step = spec.notes[this.stepIdx % spec.notes.length];
      this.stepIdx += 1;

      const beatMs = (60 / spec.bpm) * 1000;
      const durSec = (step.dur * 60) / spec.bpm;

      if (!this.muted) {
        const inst = step.instrument ?? spec.instrument;
        if (step.lead > 0) {
          this.playCartoonLead(step.lead, durSec * 0.92, inst, 0.44);
        }
        if (step.harmony) {
          this.playCartoonHarmony(step.harmony, durSec * 0.95, 0.16);
        }
        if (step.bass) {
          this.playPizzicatoBass(step.bass, durSec * 1.1, 0.3);
        }
        if (step.snort) {
          this.playSoftBgmSnort();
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
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.currentTime = 0;
      this.customAudioEl = null;
    }
  }

  private playCartoonLead(
    freq: number,
    durSec: number,
    instrument: 'glock' | 'accordion' | 'marimba' | 'celesta' | 'brass',
    gainLevel: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    if (instrument === 'accordion') {
      // Warm British storybook cartoon accordion / reed
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq * 1.003, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
    } else if (instrument === 'celesta' || instrument === 'glock') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4200, now);
    } else if (instrument === 'brass') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 0.5, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.06);
    } else {
      // Bouncy wooden marimba
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 4, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
    }

    const mix2 = ctx.createGain();
    mix2.gain.value = instrument === 'accordion' ? 0.16 : 0.14;

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.09, durSec));

    osc.connect(filter);
    osc2.connect(mix2);
    mix2.connect(filter);
    filter.connect(env);
    env.connect(this.bgmGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + durSec + 0.04);
    osc2.stop(now + durSec + 0.04);
  }

  private playCartoonHarmony(freq: number, durSec: number, gainLevel: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.1, durSec));
    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + durSec + 0.04);
  }

  private playPizzicatoBass(freq: number, durSec: number, gainLevel: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.24, durSec));
    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + Math.min(0.26, durSec) + 0.02);
  }

  private playSoftBgmSnort(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.085);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(580, now);
    filter.Q.setValueAtTime(3.0, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // ---------------------------------------------------------------------------
  // SFX Library (Spec Section 6.4)
  // ---------------------------------------------------------------------------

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

  playOinkConfirm(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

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

  playSliceFruit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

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

  playFireworkBoom(isMega = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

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

  /** sfx_pan_whoosh: Crisp upward flip swoosh for Make Pancake */
  playPanWhoosh(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.22);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** sfx_splat_ceiling: Hilarious cartoon slap when Daddy Pig flips pancake onto ceiling! */
  playSplatCeiling(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);

    const boing = ctx.createOscillator();
    const bg = ctx.createGain();
    boing.type = 'triangle';
    boing.frequency.setValueAtTime(140, now);
    boing.frequency.exponentialRampToValueAtTime(380, now + 0.12);
    boing.frequency.exponentialRampToValueAtTime(210, now + 0.28);
    bg.gain.setValueAtTime(0.26, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    boing.connect(bg);
    bg.connect(this.sfxGain);
    boing.start(now);
    boing.stop(now + 0.32);
  }

  /** sfx_munch_yummy: Cute cartoon double crunch + happy chime for Eat Dinner */
  playMunchYummy(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [0, 0.09].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 340 : 480, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 640 : 860, t + 0.065);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  /** sfx_mud_squelch: Playful muddy-puddle splash + boing (extra sparkle for golden puddle!) */
  playMudSquelch(isGold = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(isGold ? 720 : 420, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.22);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);

    if (isGold) {
      [880, 1174.66, 1567.98].forEach((f, idx) => {
        const t = now + 0.04 + idx * 0.045;
        const ch = ctx.createOscillator();
        const cg = ctx.createGain();
        ch.type = 'sine';
        ch.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(0.2, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        ch.connect(cg);
        cg.connect(this.sfxGain!);
        ch.start(t);
        ch.stop(t + 0.24);
      });
    }
  }
}

export const soundEngine = new SoundEngine();
