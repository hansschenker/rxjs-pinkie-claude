import { scrollCoins, touches } from './coins.ts';
import { RESTART_DELAY, SCROLL_SPEED } from './constants.ts';
import { collides, hasPassed, scrollObstacles } from './obstacles.ts';
import { applyGravity, jump, land, standingPinky } from './pinky.ts';
import type { GameAction, GameEvent, GameStatus, Pinky, World } from './types.ts';

export const ready: GameStatus = { kind: 'ready' };
export const running: GameStatus = { kind: 'running' };

/** The world as it is on the start screen: Pinky standing still, nothing coming at her. */
export const initialWorld: World = {
  time: 0,
  distance: 0,
  pinky: standingPinky,
  coins: [],
  obstacles: [],
  score: 0,
  status: ready,
  events: [],
};

export function isWaitingToStart(world: World): boolean {
  return world.status.kind === 'ready';
}

export function isRunning(world: World): boolean {
  return world.status.kind === 'running';
}

export function isGameOver(world: World): boolean {
  return world.status.kind === 'crashed';
}

/** Pure reducer: the whole game is a fold of actions over this function. */
export function reduceWorld(world: World, action: GameAction): World {
  switch (action.type) {
    case 'tick':
      return advance(world, action.dt);
    case 'start':
      return requestStart(world);
    case 'jump':
      return requestJump(world);
    case 'spawn-coin':
      return isRunning(world)
        ? { ...world, coins: [...world.coins, action.coin], events: [] }
        : { ...world, events: [] };
    case 'spawn-obstacle':
      return isRunning(world)
        ? { ...world, obstacles: [...world.obstacles, action.obstacle], events: [] }
        : { ...world, events: [] };
  }
}

/** Time passes differently on the start screen, in play, and after a crash. */
function advance(world: World, dt: number): World {
  switch (world.status.kind) {
    case 'ready':
      return { ...world, time: world.time + dt, events: [] };
    case 'running':
      return tick(world, dt);
    case 'crashed':
      return tickCrashed(world, dt);
  }
}

/**
 * Scenario: Starting the game.
 * The play button takes the world from the start screen into play. After a crash it
 * doubles as "play again".
 */
function requestStart(world: World): World {
  switch (world.status.kind) {
    case 'ready':
      return { ...world, status: running, events: [{ type: 'started' }] };
    case 'running':
      return { ...world, events: [] };
    case 'crashed':
      return requestRestart(world);
  }
}

/** The jump key only jumps in play; on the start screen it is ignored, after a crash it restarts. */
function requestJump(world: World): World {
  switch (world.status.kind) {
    case 'ready':
      return { ...world, events: [] };
    case 'running': {
      const pinky = jump(world.pinky);
      const events: readonly GameEvent[] = pinky === world.pinky ? [] : [{ type: 'jumped' }];
      return { ...world, pinky, events };
    }
    case 'crashed':
      return requestRestart(world);
  }
}

/**
 * Scenario: Trying again.
 * Once the game is over, the jump key or the play button starts a fresh game, after a
 * short delay so a press that was meant as a jump does not restart by accident.
 */
function requestRestart(world: World): World {
  if (world.status.kind !== 'crashed') return world;
  if (world.time - world.status.at < RESTART_DELAY) return { ...world, events: [] };
  return { ...initialWorld, status: running, events: [{ type: 'restarted' }] };
}

/** Pinky's physics for one step, plus the landing event if she touched down. */
function movePinky(pinky: Pinky, dt: number, events: GameEvent[]): Pinky {
  const airborne = applyGravity(pinky, dt);
  const moved = land(airborne);
  if (!airborne.grounded && moved.grounded) events.push({ type: 'landed' });
  return moved;
}

function tick(world: World, dt: number): World {
  const events: GameEvent[] = [];
  const pinky = movePinky(world.pinky, dt, events);

  const scrolledCoins = scrollCoins(world.coins, dt);
  const collected = scrolledCoins.filter((coin) => touches(pinky, coin));
  const coins = scrolledCoins.filter((coin) => !touches(pinky, coin));
  for (const coin of collected) events.push({ type: 'coin-collected', coin });

  const obstacles = scrollObstacles(world.obstacles, dt);
  for (const obstacle of obstacles) {
    const wasAhead = world.obstacles.some(
      (before) => before.id === obstacle.id && !hasPassed(world.pinky, before),
    );
    if (wasAhead && hasPassed(pinky, obstacle)) events.push({ type: 'obstacle-cleared', obstacle });
  }

  const hit = obstacles.find((obstacle) => collides(pinky, obstacle));
  const time = world.time + dt;

  if (hit) {
    events.push({ type: 'crashed', obstacle: hit });
    return {
      ...world,
      time,
      distance: world.distance + SCROLL_SPEED * dt,
      // A little bounce back into the air; she lands again on her own.
      pinky: { y: pinky.y, vy: Math.max(pinky.vy, 240), grounded: false },
      coins,
      obstacles,
      score: world.score + collected.length,
      status: { kind: 'crashed', at: time },
      events,
    };
  }

  return {
    ...world,
    time,
    distance: world.distance + SCROLL_SPEED * dt,
    pinky,
    coins,
    obstacles,
    score: world.score + collected.length,
    events,
  };
}

/** After a crash the world stands still; only Pinky keeps moving until she lands. */
function tickCrashed(world: World, dt: number): World {
  const events: GameEvent[] = [];
  const pinky = movePinky(world.pinky, dt, events);
  return { ...world, time: world.time + dt, pinky, events };
}
