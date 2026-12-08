// Synthesized Web Audio fallback melodies used only when an <audio> track URL
// fails to load (e.g., default demo when cake-music.mp3 / memories-music.mp3 aren't present).

type NoteEvent = {
  freq: number;
  duration: number;
  delay: number;
};

const CAKE_MELODY: NoteEvent[] = [
  { freq: 261.63, duration: 0.35, delay: 0.0 },
  { freq: 261.63, duration: 0.25, delay: 0.4 },
  { freq: 293.66, duration: 0.55, delay: 0.7 },
  { freq: 261.63, duration: 0.55, delay: 1.3 },
  { freq: 349.23, duration: 0.55, delay: 1.9 },
  { freq: 329.63, duration: 1.0, delay: 2.5 },

  { freq: 261.63, duration: 0.35, delay: 3.7 },
  { freq: 261.63, duration: 0.25, delay: 4.1 },
  { freq: 293.66, duration: 0.55, delay: 4.4 },
  { freq: 261.63, duration: 0.55, delay: 5.0 },
  { freq: 392.0, duration: 0.55, delay: 5.6 },
  { freq: 349.23, duration: 1.0, delay: 6.2 },

  { freq: 261.63, duration: 0.35, delay: 7.4 },
  { freq: 261.63, duration: 0.25, delay: 7.8 },
  { freq: 523.25, duration: 0.55, delay: 8.1 },
  { freq: 440.0, duration: 0.55, delay: 8.7 },
  { freq: 349.23, duration: 0.55, delay: 9.3 },
  { freq: 329.63, duration: 0.55, delay: 9.9 },
  { freq: 293.66, duration: 0.9, delay: 10.5 },

  { freq: 466.16, duration: 0.35, delay: 11.6 },
  { freq: 466.16, duration: 0.25, delay: 12.0 },
  { freq: 440.0, duration: 0.55, delay: 12.3 },
  { freq: 349.23, duration: 0.55, delay: 12.9 },
  { freq: 392.0, duration: 0.55, delay: 13.5 },
  { freq: 349.23, duration: 1.25, delay: 14.1 },
];

const MEMORIES_MELODY: NoteEvent[] = [
  { freq: 293.66, duration: 0.9, delay: 0.0 },
  { freq: 440.0, duration: 0.8, delay: 0.6 },
  { freq: 554.37, duration: 0.9, delay: 1.2 },
  { freq: 659.25, duration: 1.3, delay: 1.8 },

  { freq: 246.94, duration: 0.9, delay: 3.4 },
  { freq: 369.99, duration: 0.8, delay: 4.0 },
  { freq: 440.0, duration: 0.9, delay: 4.6 },
  { freq: 587.33, duration: 1.3, delay: 5.2 },

  { freq: 196.0, duration: 0.9, delay: 6.8 },
  { freq: 293.66, duration: 0.8, delay: 7.4 },
  { freq: 493.88, duration: 0.9, delay: 8.0 },
  { freq: 587.33, duration: 1.3, delay: 8.6 },

  { freq: 220.0, duration: 0.9, delay: 10.2 },
  { freq: 329.63, duration: 0.8, delay: 10.8 },
  { freq: 440.0, duration: 0.9, delay: 11.4 },
  { freq: 554.37, duration: 1.4, delay: 12.0 },
];

export type TrackSlot = 'cake' | 'memories';

const SYNTH_GAIN = 0.22;

export class SynthMelodyFallback {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private activeOscillators: Set<OscillatorNode> = new Set();
  private activeSlot: TrackSlot | null = null;
  private muted = false;

  public start(slot: TrackSlot, muted: boolean) {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.stop();
    this.activeSlot = slot;
    this.muted = muted;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }

    if (!this.masterGain) {
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.connect(this.audioCtx.destination);
    }

    const now = this.audioCtx.currentTime;
    this.masterGain.gain.setValueAtTime(muted ? 0 : SYNTH_GAIN, now);

    const melody = slot === 'cake' ? CAKE_MELODY : MEMORIES_MELODY;
    const loopDurationMs = slot === 'cake' ? 16200 : 14000;

    this.scheduleMelodyPass(melody, slot === 'memories' ? 'sine' : 'triangle');
    this.loopTimer = window.setInterval(() => {
      if (this.activeSlot === slot) {
        this.scheduleMelodyPass(melody, slot === 'memories' ? 'sine' : 'triangle');
      }
    }, loopDurationMs);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : SYNTH_GAIN,
        this.audioCtx.currentTime,
        0.04
      );
    }
  }

  public stop(fadeMs = 0) {
    this.activeSlot = null;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }

    const cleanup = () => {
      for (const osc of this.activeOscillators) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      }
      this.activeOscillators.clear();
    };

    if (fadeMs > 0 && this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.audioCtx.currentTime, fadeMs / 3000);
      window.setTimeout(cleanup, fadeMs);
    } else {
      cleanup();
    }
  }

  private scheduleMelodyPass(notes: NoteEvent[], overtoneType: OscillatorType) {
    if (!this.audioCtx || !this.masterGain) return;
    const now = this.audioCtx.currentTime + 0.05;

    for (const note of notes) {
      const osc = this.audioCtx.createOscillator();
      const overtone = this.audioCtx.createOscillator();
      const noteGain = this.audioCtx.createGain();
      const overtoneGain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delay);

      overtone.type = overtoneType;
      overtone.frequency.setValueAtTime(note.freq * 2, now + note.delay);
      overtoneGain.gain.setValueAtTime(0.12, now + note.delay);

      const startAt = now + note.delay;
      const endAt = startAt + note.duration + 0.45;

      noteGain.gain.setValueAtTime(0.0001, startAt);
      noteGain.gain.exponentialRampToValueAtTime(0.65, startAt + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc.connect(noteGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(this.masterGain);

      osc.start(startAt);
      overtone.start(startAt);
      osc.stop(endAt + 0.05);
      overtone.stop(endAt + 0.05);

      this.activeOscillators.add(osc);
      this.activeOscillators.add(overtone);

      osc.onended = () => {
        this.activeOscillators.delete(osc);
        this.activeOscillators.delete(overtone);
      };
    }
  }
}
