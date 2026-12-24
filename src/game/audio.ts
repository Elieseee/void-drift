import type { SoundCue } from "./types";

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  private xpStep = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.02);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  playMany(cues: readonly SoundCue[]): void {
    if (this.muted || !this.ctx || !this.master) return;
    // Limit simultaneous cues per frame for clean mix.
    const unique = new Set(cues);
    for (const cue of unique) {
      this.play(cue);
    }
  }

  private play(cue: SoundCue): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;

    switch (cue) {
      case "shoot":
        this.tone("triangle", 620, 210, 0.07, 0.16, now);
        break;
      case "hit":
        this.tone("square", 280, 110, 0.045, 0.08, now);
        break;
      case "kill":
        this.tone("sawtooth", 210, 55, 0.18, 0.22, now);
        this.tone("sine", 420, 140, 0.12, 0.1, now);
        break;
      case "dash":
        this.tone("sine", 240, 760, 0.14, 0.18, now);
        break;
      case "xp": {
        const freq = PENTATONIC[this.xpStep % PENTATONIC.length];
        this.xpStep += 1;
        this.tone("sine", freq, freq * 1.18, 0.09, 0.12, now);
        break;
      }
      case "levelup":
        this.tone("triangle", 523.25, 523.25, 0.18, 0.2, now);
        this.tone("triangle", 659.25, 659.25, 0.2, 0.2, now + 0.07);
        this.tone("triangle", 783.99, 1046.5, 0.34, 0.24, now + 0.14);
        break;
      case "hurt":
        this.tone("sawtooth", 160, 48, 0.24, 0.3, now);
        break;
      case "boss":
        this.tone("sawtooth", 110, 75, 0.5, 0.28, now);
        this.tone("sawtooth", 146.8, 92, 0.5, 0.22, now + 0.22);
        break;
      case "gameover":
        this.tone("triangle", 320, 180, 0.25, 0.22, now);
        this.tone("triangle", 220, 95, 0.45, 0.24, now + 0.18);
        break;
    }
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    startTime: number,
  ): void {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
