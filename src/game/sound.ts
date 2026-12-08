import { tap, type MonoTypeOperatorFunction } from 'rxjs';
import type { GameEvent } from './types.ts';

export interface Sounds {
  readonly jump: () => void;
  readonly coin: () => void;
  readonly crash: () => void;
}

export const silentSounds: Sounds = {
  jump: () => undefined,
  coin: () => undefined,
  crash: () => undefined,
};

/** Plays the sound each event calls for and passes the event through untouched. */
export function withSoundEffects(sounds: Sounds): MonoTypeOperatorFunction<GameEvent> {
  return tap((event) => {
    switch (event.type) {
      case 'jumped':
        sounds.jump();
        break;
      case 'coin-collected':
        sounds.coin();
        break;
      case 'crashed':
        sounds.crash();
        break;
      case 'started':
      case 'landed':
      case 'obstacle-cleared':
      case 'restarted':
        break;
    }
  });
}

interface Tone {
  readonly type: OscillatorType;
  readonly from: number;
  readonly to?: number;
  /** Delay before the tone starts, in seconds. */
  readonly start?: number;
  readonly duration: number;
  readonly gain?: number;
}

/**
 * Tiny synthesiser built on the Web Audio API, so the game needs no audio files.
 * The AudioContext is created lazily on the first sound, which always follows a user gesture.
 */
export function createWebAudioSounds(): Sounds {
  let context: AudioContext | null = null;

  const ensureContext = (): AudioContext => {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    return context;
  };

  const play = (tone: Tone): void => {
    const ctx = ensureContext();
    const at = ctx.currentTime + (tone.start ?? 0);
    const oscillator = ctx.createOscillator();
    const amp = ctx.createGain();

    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.from, at);
    if (tone.to !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(tone.to, at + tone.duration);
    }

    amp.gain.setValueAtTime(tone.gain ?? 0.08, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + tone.duration);

    oscillator.connect(amp).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + tone.duration + 0.02);
  };

  return {
    jump: () => play({ type: 'square', from: 320, to: 760, duration: 0.16, gain: 0.06 }),
    coin: () => {
      play({ type: 'square', from: 988, duration: 0.09, gain: 0.05 });
      play({ type: 'square', from: 1319, start: 0.08, duration: 0.3, gain: 0.05 });
    },
    crash: () => {
      play({ type: 'sawtooth', from: 220, to: 55, duration: 0.4, gain: 0.08 });
      play({ type: 'square', from: 110, to: 40, start: 0.05, duration: 0.35, gain: 0.05 });
    },
  };
}
