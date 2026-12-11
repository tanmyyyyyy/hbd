import { AudioConfig } from '../types/app';

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlayingMusic = false;
  private musicTimer: number | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioSrc: string | null = null;
  private noteIndex = 0;
  private config: AudioConfig = {
    musicEnabled: false,
    sfxEnabled: true,
    volume: 0.45,
    clickSoundStyle: 'chime',
  };

  // Gentle music-box birthday & sunlit waltz melody (frequencies in Hz)
  private melody = [
    523.25, 523.25, 587.33, 523.25, 698.46, 659.25,
    523.25, 523.25, 587.33, 523.25, 783.99, 698.46,
    523.25, 1046.5, 880.0, 698.46, 659.25, 587.33,
    932.33, 932.33, 880.0, 698.46, 783.99, 698.46,
  ];

  private durations = [
    360, 240, 520, 520, 520, 900,
    360, 240, 520, 520, 520, 900,
    360, 240, 520, 520, 520, 650,
    360, 240, 520, 520, 520, 1050,
  ];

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

  public updateConfig(next: AudioConfig, customSrc?: string | null) {
    this.config = next;
    if (customSrc !== undefined && customSrc !== this.customAudioSrc) {
      this.customAudioSrc = customSrc;
      if (this.customAudioEl) {
        this.customAudioEl.pause();
        this.customAudioEl = null;
      }
      if (customSrc) {
        this.customAudioEl = new Audio(customSrc);
        this.customAudioEl.loop = true;
        this.customAudioEl.volume = next.volume;
        if (this.isPlayingMusic) {
          this.stopSynthLoop();
          this.customAudioEl.play().catch(() => {});
        }
      }
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = next.volume;
    }
  }

  public startMusic() {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.config.volume;
      this.customAudioEl.play().catch(() => {});
      return;
    }
    this.ensureContext();
    this.scheduleNextNote();
  }

  public stopMusic() {
    this.isPlayingMusic = false;
    this.stopSynthLoop();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  private stopSynthLoop() {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleNextNote() {
    if (!this.isPlayingMusic || this.customAudioEl) return;
    const freq = this.melody[this.noteIndex % this.melody.length];
    const dur = this.durations[this.noteIndex % this.durations.length];
    this.playTone(freq, (dur / 1000) * 0.9, 'sine', this.config.volume * 0.14);
    this.playTone(freq * 2, (dur / 1000) * 0.4, 'triangle', this.config.volume * 0.04);
    this.noteIndex = (this.noteIndex + 1) % this.melody.length;
    this.musicTimer = window.setTimeout(() => this.scheduleNextNote(), dur);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainLevel), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playClick() {
    if (!this.config.sfxEnabled) return;
    const vol = this.config.volume * 0.18;
    if (this.config.clickSoundStyle === 'pop') {
      this.playTone(580, 0.07, 'sine', vol, 880);
    } else if (this.config.clickSoundStyle === 'musicbox') {
      this.playTone(1046.5, 0.22, 'triangle', vol * 0.85);
    } else {
      this.playTone(784, 0.14, 'sine', vol);
    }
  }

  public playSparkle() {
    if (!this.config.sfxEnabled) return;
    const vol = this.config.volume * 0.14;
    [659.25, 783.99, 987.77, 1318.5].forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, 0.25, 'sine', vol), idx * 65);
    });
  }

  public playCrunch() {
    if (!this.config.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = ctx.sampleRate * 0.11;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.value = this.config.volume * 0.28;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playSplash() {
    if (!this.config.sfxEnabled) return;
    const vol = this.config.volume * 0.16;
    this.playTone(420, 0.16, 'sine', vol, 720);
    window.setTimeout(() => this.playTone(620, 0.14, 'sine', vol * 0.8, 940), 75);
  }

  public playCelebration() {
    if (!this.config.sfxEnabled) return;
    const vol = this.config.volume * 0.16;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, 0.35, 'triangle', vol), idx * 80);
    });
  }
}

export const audioEngine = new CozyAudioEngine();
