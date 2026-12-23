import { ElementType } from '../types/game';

export type MusicTrack =
  | 'title'
  | 'town'
  | 'meadow'
  | 'forest'
  | 'cave'
  | 'city'
  | 'mountain'
  | 'desert'
  | 'snow'
  | 'ruins'
  | 'battle'
  | 'champion'
  | 'victory';

interface TrackPattern {
  tempoMs: number;
  wave: OscillatorType;
  bassWave: OscillatorType;
  melody: number[]; // MIDI notes, 0 = rest
  bass: number[];
}

const TRACKS: Record<MusicTrack, TrackPattern> = {
  title: {
    tempoMs: 220,
    wave: 'square',
    bassWave: 'triangle',
    melody: [67, 71, 74, 79, 76, 74, 71, 0, 69, 72, 76, 79, 78, 76, 74, 0],
    bass: [43, 43, 50, 50, 48, 48, 55, 50, 45, 45, 52, 52, 50, 50, 43, 50],
  },
  town: {
    tempoMs: 240,
    wave: 'triangle',
    bassWave: 'sine',
    melody: [64, 67, 72, 71, 69, 67, 64, 0, 65, 69, 72, 74, 72, 69, 67, 0],
    bass: [48, 55, 48, 55, 45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 50],
  },
  meadow: {
    tempoMs: 205,
    wave: 'triangle',
    bassWave: 'sine',
    melody: [67, 71, 74, 76, 74, 71, 69, 67, 69, 72, 76, 79, 76, 74, 71, 0],
    bass: [43, 50, 43, 50, 48, 55, 48, 55, 45, 52, 45, 52, 50, 57, 43, 50],
  },
  forest: {
    tempoMs: 200,
    wave: 'triangle',
    bassWave: 'triangle',
    melody: [62, 65, 69, 74, 72, 69, 65, 67, 69, 72, 74, 77, 76, 74, 72, 69],
    bass: [50, 57, 50, 57, 48, 55, 48, 55, 46, 53, 46, 53, 45, 52, 45, 52],
  },
  cave: {
    tempoMs: 290,
    wave: 'sine',
    bassWave: 'triangle',
    melody: [60, 0, 63, 67, 0, 66, 63, 0, 58, 0, 62, 65, 0, 63, 60, 0],
    bass: [36, 43, 36, 43, 39, 46, 39, 46, 34, 41, 34, 41, 36, 43, 36, 43],
  },
  city: {
    tempoMs: 165,
    wave: 'square',
    bassWave: 'triangle',
    melody: [69, 72, 76, 79, 76, 74, 72, 76, 69, 72, 76, 81, 79, 76, 74, 72],
    bass: [45, 57, 45, 57, 48, 60, 48, 60, 43, 55, 43, 55, 40, 52, 43, 55],
  },
  mountain: {
    tempoMs: 195,
    wave: 'square',
    bassWave: 'triangle',
    melody: [64, 67, 71, 76, 74, 71, 69, 67, 64, 69, 72, 76, 74, 72, 71, 67],
    bass: [40, 47, 40, 47, 43, 50, 43, 50, 45, 52, 45, 52, 47, 54, 47, 54],
  },
  desert: {
    tempoMs: 210,
    wave: 'sawtooth',
    bassWave: 'triangle',
    melody: [62, 63, 66, 69, 66, 63, 62, 0, 65, 67, 70, 74, 70, 69, 66, 0],
    bass: [38, 45, 38, 45, 39, 46, 39, 46, 41, 48, 41, 48, 38, 45, 38, 45],
  },
  snow: {
    tempoMs: 250,
    wave: 'sine',
    bassWave: 'sine',
    melody: [76, 79, 83, 79, 74, 78, 81, 78, 72, 76, 79, 76, 71, 74, 79, 74],
    bass: [52, 59, 52, 59, 50, 57, 50, 57, 48, 55, 48, 55, 47, 55, 47, 55],
  },
  ruins: {
    tempoMs: 230,
    wave: 'triangle',
    bassWave: 'sawtooth',
    melody: [60, 64, 67, 71, 72, 71, 67, 64, 59, 62, 66, 69, 71, 69, 66, 62],
    bass: [36, 48, 36, 48, 35, 47, 35, 47, 33, 45, 33, 45, 31, 43, 35, 47],
  },
  battle: {
    tempoMs: 135,
    wave: 'square',
    bassWave: 'sawtooth',
    melody: [64, 64, 67, 69, 71, 69, 67, 64, 65, 65, 69, 71, 72, 71, 69, 67],
    bass: [40, 52, 40, 52, 40, 52, 43, 55, 41, 53, 41, 53, 43, 55, 47, 59],
  },
  champion: {
    tempoMs: 120,
    wave: 'square',
    bassWave: 'sawtooth',
    melody: [69, 72, 76, 81, 79, 76, 74, 76, 69, 74, 77, 81, 83, 81, 79, 76],
    bass: [45, 57, 45, 57, 43, 55, 43, 55, 41, 53, 41, 53, 40, 52, 43, 55],
  },
  victory: {
    tempoMs: 160,
    wave: 'square',
    bassWave: 'triangle',
    melody: [72, 76, 79, 84, 0, 79, 84, 0, 76, 79, 84, 88, 0, 84, 88, 0],
    bass: [48, 55, 60, 55, 48, 55, 60, 55, 48, 55, 60, 55, 48, 55, 60, 67],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicVolume = 0.22;
  private sfxVolume = 0.4;
  private currentTrack: MusicTrack | null = null;
  private timerId: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setSettings(muted: boolean, musicVol: number, sfxVol: number): void {
    this.muted = muted;
    this.musicVolume = musicVol;
    this.sfxVolume = sfxVol;
    if (muted) {
      this.stopMusic();
    } else if (this.currentTrack) {
      const t = this.currentTrack;
      this.currentTrack = null;
      this.playMusic(t);
    }
  }

  public playMusic(track: MusicTrack): void {
    if (this.currentTrack === track && this.timerId !== null) return;
    this.stopMusic();
    this.currentTrack = track;
    if (this.muted) return;

    const pattern = TRACKS[track];
    this.step = 0;
    this.timerId = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.step % pattern.melody.length;
      const mNote = pattern.melody[idx];
      const bNote = pattern.bass[idx];
      const now = ctx.currentTime;
      const dur = (pattern.tempoMs / 1000) * 0.85;

      if (mNote > 0) {
        this.playTone(ctx, midiToFreq(mNote), pattern.wave, now, dur, this.musicVolume * 0.25);
      }
      if (bNote > 0) {
        this.playTone(ctx, midiToFreq(bNote), pattern.bassWave, now, dur, this.musicVolume * 0.18);
      }
      this.step++;
    }, pattern.tempoMs);
  }

  public stopMusic(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    gainVal: number,
    endFreq?: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainVal), startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playUiClick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 680, 'square', ctx.currentTime, 0.055, this.sfxVolume * 0.18, 920);
  }

  public playStep(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 140 + Math.random() * 30, 'triangle', ctx.currentTime, 0.04, this.sfxVolume * 0.08, 90);
  }

  public playEncounter(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554, 659, 880, 659, 880].forEach((f, i) => {
      this.playTone(ctx, f, 'square', now + i * 0.055, 0.07, this.sfxVolume * 0.25);
    });
  }

  public playHit(superEffective = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (superEffective) {
      this.playTone(ctx, 320, 'sawtooth', now, 0.18, this.sfxVolume * 0.36, 70);
      this.playTone(ctx, 640, 'square', now + 0.05, 0.14, this.sfxVolume * 0.25, 220);
    } else {
      this.playTone(ctx, 210, 'sawtooth', now, 0.13, this.sfxVolume * 0.28, 75);
    }
  }

  public playHeal(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(ctx, f, 'triangle', now + i * 0.1, 0.16, this.sfxVolume * 0.28);
    });
  }

  public playThrow(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 260, 'sine', ctx.currentTime, 0.22, this.sfxVolume * 0.25, 740);
  }

  public playWobble(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 330, 'triangle', ctx.currentTime, 0.09, this.sfxVolume * 0.22, 240);
  }

  public playCatchSuccess(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.playTone(ctx, f, 'square', now + i * 0.09, 0.18, this.sfxVolume * 0.26);
    });
  }

  public playLevelUp(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this.playTone(ctx, f, 'square', now + i * 0.075, 0.14, this.sfxVolume * 0.24);
    });
  }

  public playAttackSfx(
    element: ElementType,
    category: 'Physical' | 'Special' | 'Status',
    moveId?: string
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume * 0.24;

    if (category === 'Status') {
      this.playTone(ctx, 520, 'sine', now, 0.14, vol, 880);
      this.playTone(ctx, 740, 'triangle', now + 0.08, 0.16, vol * 0.85, 1040);
      if (element === 'Electric') this.playTone(ctx, 1180, 'square', now + 0.12, 0.09, vol * 0.5, 760);
      else if (element === 'Poison') this.playTone(ctx, 290, 'sine', now + 0.09, 0.16, vol * 0.7, 420);
      else if (element === 'Fire') this.playTone(ctx, 420, 'triangle', now + 0.1, 0.16, vol * 0.65, 620);
      else if (element === 'Psychic') this.playTone(ctx, 640, 'sine', now + 0.06, 0.22, vol * 0.75, 980);
      return;
    }

    // Physical contact whoosh accent
    if (category === 'Physical') {
      this.playTone(ctx, 165, 'triangle', now, 0.085, vol * 0.75, 95);
    }

    // Extra dramatic multi-layer synthesis for signature moves
    const sig = moveId ?? '';
    if (sig === 'thunder' || sig === 'thunderbolt' || sig === 'thunder_lance' || sig === 'storm_tempest') {
      this.playTone(ctx, 1180, 'square', now, 0.08, vol, 520);
      this.playTone(ctx, 1680, 'sawtooth', now + 0.04, 0.12, vol * 0.85, 360);
      this.playTone(ctx, 240, 'sawtooth', now + 0.12, 0.2, vol * 0.9, 65);
      return;
    }
    if (sig === 'flamethrower' || sig === 'fire_blast' || sig === 'magma_burst' || sig === 'solar_flare') {
      this.playTone(ctx, 150, 'sawtooth', now, 0.28, vol * 1.05, 580);
      this.playTone(ctx, 320, 'sawtooth', now + 0.07, 0.24, vol * 0.9, 120);
      return;
    }
    if (sig === 'hydro_pump' || sig === 'surf' || sig === 'hydro_cannon' || sig === 'abyss_maelstrom' || sig === 'tidal_surge') {
      this.playTone(ctx, 280, 'sine', now, 0.24, vol, 110);
      this.playTone(ctx, 560, 'sine', now + 0.05, 0.22, vol * 0.95, 240);
      this.playTone(ctx, 840, 'triangle', now + 0.1, 0.18, vol * 0.75, 380);
      return;
    }
    if (sig === 'solar_beam' || sig === 'hyper_beam' || sig === 'emerald_bloom' || sig === 'forest_wrath') {
      this.playTone(ctx, 360, 'sine', now, 0.14, vol * 0.85, 960);
      this.playTone(ctx, 640, 'sawtooth', now + 0.12, 0.24, vol, 260);
      return;
    }
    if (sig === 'earthquake' || sig === 'tectonic_crush') {
      this.playTone(ctx, 95, 'sawtooth', now, 0.26, vol * 1.15, 42);
      this.playTone(ctx, 145, 'triangle', now + 0.08, 0.24, vol * 0.95, 55);
      return;
    }
    if (sig === 'blizzard' || sig === 'blizzard_crown') {
      this.playTone(ctx, 920, 'triangle', now, 0.22, vol * 0.9, 1840);
      this.playTone(ctx, 1420, 'sine', now + 0.07, 0.2, vol * 0.85, 760);
      return;
    }
    if (sig === 'psychic' || sig === 'astral_ruin' || sig === 'shadow_ball' || sig === 'shade_pulse') {
      this.playTone(ctx, 480, 'sine', now, 0.22, vol, 1120);
      this.playTone(ctx, 310, 'triangle', now + 0.06, 0.22, vol * 0.85, 160);
      return;
    }
    if (sig === 'dragon_claw' || sig === 'draco_meteor') {
      this.playTone(ctx, 390, 'sawtooth', now, 0.16, vol, 920);
      this.playTone(ctx, 680, 'square', now + 0.08, 0.18, vol * 0.9, 190);
      return;
    }

    switch (element) {
      case 'Fire':
        this.playTone(ctx, 180, 'sawtooth', now, 0.22, vol, 520);
        this.playTone(ctx, 310, 'sawtooth', now + 0.06, 0.18, vol * 0.8, 110);
        break;
      case 'Water':
        this.playTone(ctx, 460, 'sine', now, 0.16, vol, 210);
        this.playTone(ctx, 640, 'sine', now + 0.07, 0.16, vol * 0.85, 320);
        break;
      case 'Electric':
        this.playTone(ctx, 980, 'square', now, 0.08, vol, 440);
        this.playTone(ctx, 1320, 'square', now + 0.06, 0.12, vol * 0.9, 580);
        break;
      case 'Grass':
        this.playTone(ctx, 620, 'triangle', now, 0.12, vol, 880);
        this.playTone(ctx, 760, 'triangle', now + 0.05, 0.12, vol * 0.8, 540);
        break;
      case 'Ice':
        this.playTone(ctx, 1180, 'sine', now, 0.1, vol, 1760);
        this.playTone(ctx, 1480, 'triangle', now + 0.06, 0.14, vol * 0.8, 920);
        break;
      case 'Fighting':
        this.playTone(ctx, 220, 'sawtooth', now, 0.1, vol * 1.05, 90);
        this.playTone(ctx, 380, 'square', now + 0.05, 0.11, vol * 0.85, 130);
        break;
      case 'Poison':
        this.playTone(ctx, 320, 'sine', now, 0.14, vol, 540);
        this.playTone(ctx, 260, 'square', now + 0.07, 0.14, vol * 0.75, 410);
        break;
      case 'Ground':
        this.playTone(ctx, 130, 'sawtooth', now, 0.18, vol * 1.05, 58);
        this.playTone(ctx, 185, 'triangle', now + 0.06, 0.16, vol * 0.85, 72);
        break;
      case 'Flying':
        this.playTone(ctx, 420, 'sine', now, 0.14, vol * 0.95, 980);
        this.playTone(ctx, 760, 'triangle', now + 0.05, 0.14, vol * 0.75, 360);
        break;
      case 'Psychic':
        this.playTone(ctx, 560, 'sine', now, 0.2, vol, 1140);
        this.playTone(ctx, 840, 'sine', now + 0.05, 0.22, vol * 0.8, 620);
        break;
      case 'Bug':
        this.playTone(ctx, 680, 'square', now, 0.06, vol * 0.8, 860);
        this.playTone(ctx, 740, 'square', now + 0.05, 0.06, vol * 0.8, 920);
        this.playTone(ctx, 690, 'triangle', now + 0.1, 0.08, vol * 0.75, 520);
        break;
      case 'Rock':
        this.playTone(ctx, 175, 'sawtooth', now, 0.12, vol * 0.95, 75);
        this.playTone(ctx, 250, 'square', now + 0.05, 0.11, vol * 0.8, 95);
        break;
      case 'Ghost':
        this.playTone(ctx, 310, 'sine', now, 0.18, vol * 0.9, 170);
        this.playTone(ctx, 490, 'triangle', now + 0.06, 0.18, vol * 0.75, 280);
        break;
      case 'Dragon':
        this.playTone(ctx, 340, 'sawtooth', now, 0.2, vol, 780);
        this.playTone(ctx, 520, 'square', now + 0.07, 0.18, vol * 0.85, 220);
        break;
      case 'Dark':
        this.playTone(ctx, 240, 'square', now, 0.16, vol, 85);
        this.playTone(ctx, 175, 'sawtooth', now + 0.06, 0.18, vol * 0.85, 65);
        break;
      case 'Steel':
        this.playTone(ctx, 980, 'triangle', now, 0.1, vol * 0.9, 1480);
        this.playTone(ctx, 1320, 'sine', now + 0.03, 0.16, vol * 0.85, 880);
        break;
      case 'Fairy':
        this.playTone(ctx, 780, 'sine', now, 0.14, vol * 0.9, 1320);
        this.playTone(ctx, 1046, 'triangle', now + 0.06, 0.16, vol * 0.8, 1568);
        break;
      default:
        // Normal
        this.playTone(ctx, category === 'Special' ? 480 : 280, 'triangle', now, 0.14, vol, 140);
        this.playTone(ctx, 420, 'sine', now + 0.04, 0.1, vol * 0.7, 210);
        break;
    }
  }

  public playEvolutionFanfare(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this.playTone(ctx, f, 'square', now + i * 0.11, i === notes.length - 1 ? 0.42 : 0.14, this.sfxVolume * 0.25);
      this.playTone(ctx, f * 0.5, 'triangle', now + i * 0.11, 0.16, this.sfxVolume * 0.16);
    });
  }

  public playCry(speciesId: number, element: ElementType): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 240 + ((speciesId * 37) % 380);
    const waveMap: Record<ElementType, OscillatorType> = {
      Normal: 'triangle',
      Fire: 'sawtooth',
      Water: 'sine',
      Grass: 'triangle',
      Electric: 'square',
      Ice: 'sine',
      Fighting: 'sawtooth',
      Poison: 'square',
      Ground: 'sawtooth',
      Flying: 'sine',
      Psychic: 'sine',
      Bug: 'square',
      Rock: 'sawtooth',
      Ghost: 'square',
      Dragon: 'sawtooth',
      Dark: 'square',
      Steel: 'triangle',
      Fairy: 'sine',
    };
    const wave = waveMap[element] ?? 'triangle';
    this.playTone(ctx, base, wave, now, 0.12, this.sfxVolume * 0.24, base * 1.35);
    this.playTone(ctx, base * 1.25, wave, now + 0.11, 0.16, this.sfxVolume * 0.22, base * 0.85);
  }

  public playMegaEvolve(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume * 0.28;
    const chord = [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    chord.forEach((f, i) => {
      this.playTone(ctx, f, 'sine', now + i * 0.08, 0.34, vol, f * 1.06);
      this.playTone(ctx, f * 0.5, 'triangle', now + i * 0.08, 0.36, vol * 0.55);
    });
    this.playTone(ctx, 220, 'sawtooth', now + 0.45, 0.48, vol * 0.65, 880);
  }

  public playZMove(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume * 0.32;
    this.playTone(ctx, 180, 'sawtooth', now, 0.36, vol, 920);
    this.playTone(ctx, 360, 'square', now + 0.12, 0.32, vol * 0.8, 1280);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playTone(ctx, f, 'sawtooth', now + 0.3 + i * 0.05, 0.42, vol * 0.65);
    });
    this.playTone(ctx, 110, 'sawtooth', now + 0.48, 0.45, vol, 48);
  }

  public playDynamax(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume * 0.35;
    this.playTone(ctx, 160, 'sawtooth', now, 0.55, vol, 46);
    this.playTone(ctx, 240, 'triangle', now + 0.08, 0.5, vol * 0.9, 68);
    this.playTone(ctx, 88, 'square', now + 0.25, 0.46, vol * 0.7, 36);
  }

  public playBossPhaseShift(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume * 0.32;
    this.playTone(ctx, 130, 'sawtooth', now, 0.4, vol, 65);
    this.playTone(ctx, 195, 'square', now + 0.12, 0.35, vol * 0.85, 390);
    this.playTone(ctx, 98, 'sawtooth', now + 0.28, 0.45, vol, 42);
  }

  public playEggHatch(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume * 0.26;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this.playTone(ctx, f, 'triangle', now + i * 0.085, 0.28, vol);
    });
  }
}

export const soundEngine = new SoundEngine();
