import { Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { coinAheadOfPinky, createCoinSpawner, scrollCoins, touches } from './coins.ts';
import { COIN_HEIGHTS, COIN_RADIUS, COIN_SPAWN_X, PINKY_HEIGHT, PINKY_WIDTH, PINKY_X } from './constants.ts';
import { standingPinky } from './pinky.ts';
import type { Coin } from './types.ts';

describe('touches', () => {
  it('is true when the coin overlaps Pinky', () => {
    const coin: Coin = { id: 1, x: PINKY_X + PINKY_WIDTH / 2, y: PINKY_HEIGHT / 2 };
    expect(touches(standingPinky, coin)).toBe(true);
  });

  it('is false when the coin is just out of reach', () => {
    const coin: Coin = { id: 1, x: PINKY_X + PINKY_WIDTH + COIN_RADIUS + 1, y: 10 };
    expect(touches(standingPinky, coin)).toBe(false);
  });

  it('follows Pinky when she is in the air', () => {
    const airborne = { y: 100, vy: 0, grounded: false };
    const high: Coin = { id: 1, x: PINKY_X + 10, y: 120 };
    expect(touches(standingPinky, high)).toBe(false);
    expect(touches(airborne, high)).toBe(true);
  });
});

describe('scrollCoins', () => {
  it('moves coins towards Pinky and drops them once they leave the stage', () => {
    const coins: Coin[] = [
      { id: 1, x: 400, y: 24 },
      { id: 2, x: -COIN_RADIUS + 1, y: 24 },
    ];
    const scrolled = scrollCoins(coins, 0.1);
    expect(scrolled).toHaveLength(1);
    expect(scrolled[0]?.id).toBe(1);
    expect(scrolled[0]?.x).toBeLessThan(400);
  });
});

describe('coinAheadOfPinky', () => {
  it('places the coin just outside Pinky so one frame brings it into reach', () => {
    const coin = coinAheadOfPinky(7);
    expect(touches(standingPinky, coin)).toBe(false);
    const [moved] = scrollCoins([coin], 1 / 60);
    expect(moved && touches(standingPinky, moved)).toBe(true);
  });
});

describe('createCoinSpawner', () => {
  it('spawns coins off the right edge at known heights, with increasing ids', () => {
    const tick$ = new Subject<number>();
    const spawned: Coin[] = [];
    createCoinSpawner(tick$, () => 0).subscribe((coin) => spawned.push(coin));

    // 1 s warm-up, then a coin every COIN_GAP_MIN seconds (random() === 0).
    for (let i = 0; i < 5 * 60; i += 1) tick$.next(1 / 60);

    expect(spawned.length).toBeGreaterThanOrEqual(4);
    expect(spawned.map((coin) => coin.id)).toEqual(spawned.map((_, index) => index + 1));
    for (const coin of spawned) {
      expect(coin.x).toBe(COIN_SPAWN_X);
      expect(COIN_HEIGHTS).toContain(coin.y);
    }
  });

  it('spawns nothing while the clock is silent', () => {
    const tick$ = new Subject<number>();
    const spawned: Coin[] = [];
    createCoinSpawner(tick$).subscribe((coin) => spawned.push(coin));
    expect(spawned).toEqual([]);
  });
});
