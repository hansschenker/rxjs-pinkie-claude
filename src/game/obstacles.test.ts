import { Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import {
  OBSTACLE_SIZES,
  OBSTACLE_SPAWN_X,
  PINKY_HITBOX_INSET,
  PINKY_HITBOX_WIDTH,
  PINKY_X,
} from './constants.ts';
import {
  collides,
  createObstacleSpawner,
  hasPassed,
  obstacleAheadOfPinky,
  scrollObstacles,
} from './obstacles.ts';
import { standingPinky } from './pinky.ts';
import type { Obstacle } from './types.ts';

const underPinky: Obstacle = { id: 1, x: PINKY_X + 20, width: 30, height: 36 };

describe('collides', () => {
  it('is true when Pinky stands in an obstacle', () => {
    expect(collides(standingPinky, underPinky)).toBe(true);
  });

  it('is false when Pinky is higher than the obstacle', () => {
    const airborne = { y: 40, vy: 0, grounded: false };
    expect(collides(airborne, underPinky)).toBe(false);
  });

  it('ignores anything outside her hitbox', () => {
    const justPastHerNose: Obstacle = {
      ...underPinky,
      x: PINKY_X + PINKY_HITBOX_INSET + PINKY_HITBOX_WIDTH,
    };
    expect(collides(standingPinky, justPastHerNose)).toBe(false);
  });
});

describe('hasPassed', () => {
  it('is true once the obstacle is entirely behind her hitbox', () => {
    const behind: Obstacle = { ...underPinky, x: PINKY_X + PINKY_HITBOX_INSET - 31 };
    expect(hasPassed(standingPinky, behind)).toBe(true);
    expect(hasPassed(standingPinky, underPinky)).toBe(false);
  });
});

describe('scrollObstacles', () => {
  it('moves obstacles towards Pinky and drops them once they leave the stage', () => {
    const obstacles: Obstacle[] = [
      { id: 1, x: 400, width: 30, height: 36 },
      { id: 2, x: -80, width: 30, height: 36 },
    ];
    const scrolled = scrollObstacles(obstacles, 0.1);
    expect(scrolled).toHaveLength(1);
    expect(scrolled[0]?.id).toBe(1);
    expect(scrolled[0]?.x).toBeLessThan(400);
  });
});

describe('obstacleAheadOfPinky', () => {
  it('is not touching her when it appears', () => {
    expect(collides(standingPinky, obstacleAheadOfPinky(1))).toBe(false);
  });
});

describe('createObstacleSpawner', () => {
  it('spawns obstacles off the right edge in known sizes, with increasing ids', () => {
    const tick$ = new Subject<number>();
    const spawned: Obstacle[] = [];
    createObstacleSpawner(tick$, () => 0).subscribe((obstacle) => spawned.push(obstacle));

    // 2.5 s warm-up, then one every OBSTACLE_GAP_MIN seconds (random() === 0).
    for (let i = 0; i < 8 * 60; i += 1) tick$.next(1 / 60);

    expect(spawned.length).toBeGreaterThanOrEqual(3);
    expect(spawned.map((obstacle) => obstacle.id)).toEqual(spawned.map((_, index) => index + 1));
    for (const obstacle of spawned) {
      expect(obstacle.x).toBe(OBSTACLE_SPAWN_X);
      expect(OBSTACLE_SIZES).toContainEqual({ width: obstacle.width, height: obstacle.height });
    }
  });

  it('spawns nothing while the clock is silent', () => {
    const tick$ = new Subject<number>();
    const spawned: Obstacle[] = [];
    createObstacleSpawner(tick$).subscribe((obstacle) => spawned.push(obstacle));
    expect(spawned).toEqual([]);
  });
});
