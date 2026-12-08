import { map, merge, mergeMap, scan, share, shareReplay, startWith, type Observable } from 'rxjs';
import type { Coin, GameAction, GameEvent, Obstacle, World } from './types.ts';
import { initialWorld, reduceWorld } from './world.ts';

export interface GameInputs {
  /** Elapsed seconds per frame. */
  readonly tick$: Observable<number>;
  /** Emits whenever the player presses play (on the start screen or after a crash). */
  readonly start$: Observable<unknown>;
  /** Emits whenever the player asks Pinky to jump (or, after a crash, to try again). */
  readonly jump$: Observable<unknown>;
  /** Coins entering the world. */
  readonly coinSpawn$: Observable<Coin>;
  /** Obstacles entering the world. */
  readonly obstacleSpawn$: Observable<Obstacle>;
}

export interface Game {
  /** Latest world state; replays the current frame to late subscribers. */
  readonly world$: Observable<World>;
  /** Things that happened, one at a time, with no replay. */
  readonly events$: Observable<GameEvent>;
}

/**
 * Wires the input streams into a single fold over the pure world reducer.
 * Everything the game does is a consequence of the actions flowing through here.
 */
export function createGame(inputs: GameInputs, initial: World = initialWorld): Game {
  const actions$ = merge(
    inputs.tick$.pipe(map((dt): GameAction => ({ type: 'tick', dt }))),
    inputs.start$.pipe(map((): GameAction => ({ type: 'start' }))),
    inputs.jump$.pipe(map((): GameAction => ({ type: 'jump' }))),
    inputs.coinSpawn$.pipe(map((coin): GameAction => ({ type: 'spawn-coin', coin }))),
    inputs.obstacleSpawn$.pipe(
      map((obstacle): GameAction => ({ type: 'spawn-obstacle', obstacle })),
    ),
  );

  const transitions$ = actions$.pipe(scan(reduceWorld, initial), share());

  const world$ = transitions$.pipe(
    startWith(initial),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  const events$ = transitions$.pipe(mergeMap((world) => world.events));

  return { world$, events$ };
}
