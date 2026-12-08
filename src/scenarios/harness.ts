import { Subject } from 'rxjs';
import { vi, type Mock } from 'vitest';
import { createGame } from '../game/game.ts';
import { withSoundEffects, type Sounds } from '../game/sound.ts';
import type { Coin, GameEvent, Obstacle, World } from '../game/types.ts';
import { initialWorld, running } from '../game/world.ts';

/** One frame of a steady 60 Hz clock, in seconds. */
export const FRAME = 1 / 60;

export interface MockSounds extends Sounds {
  readonly jump: Mock<() => void>;
  readonly coin: Mock<() => void>;
  readonly crash: Mock<() => void>;
}

export interface TestGame {
  readonly sounds: MockSounds;
  /** Every event the game has emitted so far, in order. */
  readonly events: readonly GameEvent[];
  /** Every world the game has emitted so far, in order. */
  readonly history: readonly World[];
  /** The most recent world. */
  readonly world: World;
  pressPlay(): void;
  pressSpace(): void;
  spawnCoin(coin: Coin): void;
  spawnObstacle(obstacle: Obstacle): void;
  /** Advances game time in equal steps no larger than `step`. */
  advanceTime(seconds: number, step?: number): void;
}

/**
 * Drives a real game through Subjects instead of the browser clock, keyboard and
 * buttons, and records everything that comes out of it.
 *
 * Unless overridden, the game is already in play: most scenarios start from there.
 * Pass `{ status: ready }` for the start screen.
 */
export function createTestGame(overrides: Partial<World> = {}): TestGame {
  const tick$ = new Subject<number>();
  const start$ = new Subject<void>();
  const jump$ = new Subject<void>();
  const coinSpawn$ = new Subject<Coin>();
  const obstacleSpawn$ = new Subject<Obstacle>();
  const sounds: MockSounds = { jump: vi.fn(), coin: vi.fn(), crash: vi.fn() };

  const game = createGame(
    { tick$, start$, jump$, coinSpawn$, obstacleSpawn$ },
    { ...initialWorld, status: running, ...overrides },
  );

  const history: World[] = [];
  const events: GameEvent[] = [];
  game.world$.subscribe((world) => history.push(world));
  game.events$.pipe(withSoundEffects(sounds)).subscribe((event) => events.push(event));

  return {
    sounds,
    events,
    history,
    get world(): World {
      const latest = history.at(-1);
      if (!latest) throw new Error('The game has not produced a world yet');
      return latest;
    },
    pressPlay: () => start$.next(),
    pressSpace: () => jump$.next(),
    spawnCoin: (coin) => coinSpawn$.next(coin),
    spawnObstacle: (obstacle) => obstacleSpawn$.next(obstacle),
    advanceTime: (seconds, step = FRAME) => {
      const steps = Math.max(1, Math.ceil(seconds / step - 1e-9));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i += 1) tick$.next(dt);
    },
  };
}
