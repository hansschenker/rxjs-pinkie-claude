import { filter, map, scan, type Observable } from 'rxjs';
import {
  OBSTACLE_GAP_MAX,
  OBSTACLE_GAP_MIN,
  OBSTACLE_SIZES,
  OBSTACLE_SPAWN_X,
  PINKY_WIDTH,
  PINKY_X,
  SCROLL_SPEED,
} from './constants.ts';
import { pinkyHitbox } from './pinky.ts';
import type { Obstacle, Pinky } from './types.ts';

const DEFAULT_SIZE = OBSTACLE_SIZES[1] ?? { width: 30, height: 36 };

/** Moves every obstacle towards Pinky and drops the ones that have scrolled off screen. */
export function scrollObstacles(obstacles: readonly Obstacle[], dt: number): readonly Obstacle[] {
  return obstacles
    .map((obstacle) => ({ ...obstacle, x: obstacle.x - SCROLL_SPEED * dt }))
    .filter((obstacle) => obstacle.x + obstacle.width > -40);
}

/**
 * Scenario: Hitting an obstacle.
 * Pinky crashes when her hitbox overlaps an obstacle. Obstacles stand on the ground,
 * so she is safe whenever she is higher than the obstacle is tall.
 */
export function collides(pinky: Pinky, obstacle: Obstacle): boolean {
  const box = pinkyHitbox(pinky);
  const horizontally = box.left < obstacle.x + obstacle.width && box.right > obstacle.x;
  const vertically = box.bottom < obstacle.height;
  return horizontally && vertically;
}

/**
 * Scenario: Jumping over an obstacle.
 * An obstacle is cleared the moment its right edge passes behind Pinky's hitbox.
 */
export function hasPassed(pinky: Pinky, obstacle: Obstacle): boolean {
  return obstacle.x + obstacle.width < pinkyHitbox(pinky).left;
}

/**
 * An obstacle placed ahead of Pinky with a gap in front of her, in pixels.
 * The default gap gives a well-timed jump room to clear it. Useful for tests and demos.
 */
export function obstacleAheadOfPinky(
  id: number,
  gap: number = 60,
  size: { readonly width: number; readonly height: number } = DEFAULT_SIZE,
): Obstacle {
  return { id, x: PINKY_X + PINKY_WIDTH + gap, width: size.width, height: size.height };
}

interface SpawnerState {
  readonly countdown: number;
  readonly nextId: number;
  readonly spawned: Obstacle | null;
}

/**
 * Emits a new obstacle every OBSTACLE_GAP_MIN to OBSTACLE_GAP_MAX seconds of game time.
 * Driven by the game clock, so it pauses whenever the clock does.
 */
export function createObstacleSpawner(
  tick$: Observable<number>,
  random: () => number = Math.random,
): Observable<Obstacle> {
  const pickSize = (): { readonly width: number; readonly height: number } =>
    OBSTACLE_SIZES[Math.floor(random() * OBSTACLE_SIZES.length)] ?? DEFAULT_SIZE;
  const nextGap = (): number => OBSTACLE_GAP_MIN + random() * (OBSTACLE_GAP_MAX - OBSTACLE_GAP_MIN);

  const initial: SpawnerState = { countdown: 2.5, nextId: 1, spawned: null };

  return tick$.pipe(
    scan((state, dt): SpawnerState => {
      const countdown = state.countdown - dt;
      if (countdown > 0) return { ...state, countdown, spawned: null };
      const spawned: Obstacle = { id: state.nextId, x: OBSTACLE_SPAWN_X, ...pickSize() };
      return { countdown: nextGap(), nextId: state.nextId + 1, spawned };
    }, initial),
    map((state) => state.spawned),
    filter((obstacle): obstacle is Obstacle => obstacle !== null),
  );
}
