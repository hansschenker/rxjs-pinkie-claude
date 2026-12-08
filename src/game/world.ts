import { scrollCoins, touches } from './coins.ts';
import { SCROLL_SPEED } from './constants.ts';
import { applyGravity, jump, land, standingPinky } from './pinky.ts';
import type { GameAction, GameEvent, World } from './types.ts';

export const initialWorld: World = {
  time: 0,
  distance: 0,
  pinky: standingPinky,
  coins: [],
  score: 0,
  events: [],
};

/** Pure reducer: the whole game is a fold of actions over this function. */
export function reduceWorld(world: World, action: GameAction): World {
  switch (action.type) {
    case 'tick':
      return tick(world, action.dt);
    case 'jump':
      return requestJump(world);
    case 'spawn-coin':
      return { ...world, coins: [...world.coins, action.coin], events: [] };
  }
}

function requestJump(world: World): World {
  const pinky = jump(world.pinky);
  const events: readonly GameEvent[] = pinky === world.pinky ? [] : [{ type: 'jumped' }];
  return { ...world, pinky, events };
}

function tick(world: World, dt: number): World {
  const events: GameEvent[] = [];

  const airborne = applyGravity(world.pinky, dt);
  const pinky = land(airborne);
  if (!airborne.grounded && pinky.grounded) events.push({ type: 'landed' });

  const scrolled = scrollCoins(world.coins, dt);
  const collected = scrolled.filter((coin) => touches(pinky, coin));
  const coins = scrolled.filter((coin) => !touches(pinky, coin));
  for (const coin of collected) events.push({ type: 'coin-collected', coin });

  return {
    time: world.time + dt,
    distance: world.distance + SCROLL_SPEED * dt,
    pinky,
    coins,
    score: world.score + collected.length,
    events,
  };
}
