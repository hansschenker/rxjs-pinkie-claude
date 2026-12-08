import { filter, map, scan, type Observable } from 'rxjs';
import {
  COIN_GAP_MAX,
  COIN_GAP_MIN,
  COIN_HEIGHTS,
  COIN_RADIUS,
  COIN_SPAWN_X,
  PINKY_HEIGHT,
  PINKY_WIDTH,
  PINKY_X,
  SCROLL_SPEED,
} from './constants.ts';
import type { Coin, Pinky } from './types.ts';

const DEFAULT_COIN_HEIGHT = COIN_HEIGHTS[0] ?? 24;

/** Moves every coin towards Pinky and drops the ones that have scrolled off screen. */
export function scrollCoins(coins: readonly Coin[], dt: number): readonly Coin[] {
  return coins
    .map((coin) => ({ ...coin, x: coin.x - SCROLL_SPEED * dt }))
    .filter((coin) => coin.x > -COIN_RADIUS);
}

/**
 * Scenario: Collecting a coin.
 * Pinky touches a coin when the coin's circle overlaps her bounding box.
 */
export function touches(pinky: Pinky, coin: Coin): boolean {
  const left = PINKY_X;
  const right = PINKY_X + PINKY_WIDTH;
  const bottom = pinky.y;
  const top = pinky.y + PINKY_HEIGHT;

  const nearestX = Math.min(Math.max(coin.x, left), right);
  const nearestY = Math.min(Math.max(coin.y, bottom), top);
  const dx = coin.x - nearestX;
  const dy = coin.y - nearestY;
  return dx * dx + dy * dy < COIN_RADIUS * COIN_RADIUS;
}

/** A coin placed just ahead of Pinky at the given height. Useful for tests and demos. */
export function coinAheadOfPinky(id: number, height: number = DEFAULT_COIN_HEIGHT): Coin {
  return { id, x: PINKY_X + PINKY_WIDTH + COIN_RADIUS + 1, y: height };
}

interface SpawnerState {
  readonly countdown: number;
  readonly nextId: number;
  readonly spawned: Coin | null;
}

/**
 * Emits a new coin every COIN_GAP_MIN to COIN_GAP_MAX seconds of game time.
 * It is driven by the game clock, so it pauses whenever the clock does.
 */
export function createCoinSpawner(
  tick$: Observable<number>,
  random: () => number = Math.random,
): Observable<Coin> {
  const pickHeight = (): number =>
    COIN_HEIGHTS[Math.floor(random() * COIN_HEIGHTS.length)] ?? DEFAULT_COIN_HEIGHT;
  const nextGap = (): number => COIN_GAP_MIN + random() * (COIN_GAP_MAX - COIN_GAP_MIN);

  const initial: SpawnerState = { countdown: 1, nextId: 1, spawned: null };

  return tick$.pipe(
    scan((state, dt): SpawnerState => {
      const countdown = state.countdown - dt;
      if (countdown > 0) return { ...state, countdown, spawned: null };
      const spawned: Coin = { id: state.nextId, x: COIN_SPAWN_X, y: pickHeight() };
      return { countdown: nextGap(), nextId: state.nextId + 1, spawned };
    }, initial),
    map((state) => state.spawned),
    filter((coin): coin is Coin => coin !== null),
  );
}
