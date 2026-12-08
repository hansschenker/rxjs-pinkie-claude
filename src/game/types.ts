/**
 * Pinky's physical state. `y` is her height above the ground (0 = standing on it),
 * `vy` is her vertical velocity; both are positive upwards.
 */
export interface Pinky {
  readonly y: number;
  readonly vy: number;
  readonly grounded: boolean;
}

/** A coin somewhere in the world. `x` is its screen position, `y` its centre height above ground. */
export interface Coin {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/** Something that happened during a single step of the world. Sounds and UI react to these. */
export type GameEvent =
  | { readonly type: 'jumped' }
  | { readonly type: 'landed' }
  | { readonly type: 'coin-collected'; readonly coin: Coin };

/** Inputs that drive the world forward. */
export type GameAction =
  | { readonly type: 'tick'; readonly dt: number }
  | { readonly type: 'jump' }
  | { readonly type: 'spawn-coin'; readonly coin: Coin };

export interface World {
  /** Total simulated time in seconds. */
  readonly time: number;
  /** Total distance scrolled in pixels. */
  readonly distance: number;
  readonly pinky: Pinky;
  readonly coins: readonly Coin[];
  readonly score: number;
  /** Events produced by the most recent action only. */
  readonly events: readonly GameEvent[];
}
