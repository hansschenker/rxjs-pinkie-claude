/**
 * Pinky's physical state. `y` is her height above the ground (0 = standing on it),
 * `vy` is her vertical velocity; both are positive upwards.
 */
export interface Pinky {
  readonly y: number;
  readonly vy: number;
  readonly grounded: boolean;
}

/** An axis-aligned box in world coordinates: x on screen, y as height above ground. */
export interface Box {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** A coin somewhere in the world. `x` is its screen position, `y` its centre height above ground. */
export interface Coin {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/** A thorn bush standing on the ground. `x` is the screen position of its left edge. */
export interface Obstacle {
  readonly id: number;
  readonly x: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Where the game is: waiting on the start screen, being played, or ended in a crash
 * (at the given game time).
 */
export type GameStatus =
  | { readonly kind: 'ready' }
  | { readonly kind: 'running' }
  | { readonly kind: 'crashed'; readonly at: number };

/** Something that happened during a single step of the world. Sounds and UI react to these. */
export type GameEvent =
  | { readonly type: 'started' }
  | { readonly type: 'jumped' }
  | { readonly type: 'landed' }
  | { readonly type: 'coin-collected'; readonly coin: Coin }
  | { readonly type: 'obstacle-cleared'; readonly obstacle: Obstacle }
  | { readonly type: 'crashed'; readonly obstacle: Obstacle }
  | { readonly type: 'restarted' };

/** Inputs that drive the world forward. */
export type GameAction =
  | { readonly type: 'tick'; readonly dt: number }
  | { readonly type: 'start' }
  | { readonly type: 'jump' }
  | { readonly type: 'spawn-coin'; readonly coin: Coin }
  | { readonly type: 'spawn-obstacle'; readonly obstacle: Obstacle };

export interface World {
  /** Total simulated time in seconds. */
  readonly time: number;
  /** Total distance scrolled in pixels. */
  readonly distance: number;
  readonly pinky: Pinky;
  readonly coins: readonly Coin[];
  readonly obstacles: readonly Obstacle[];
  readonly score: number;
  readonly status: GameStatus;
  /** Events produced by the most recent action only. */
  readonly events: readonly GameEvent[];
}
