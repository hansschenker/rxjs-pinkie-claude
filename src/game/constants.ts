/** Acceleration pulling Pinky towards the ground, in pixels per second squared. */
export const GRAVITY = 1800;

/** Upward velocity Pinky gets when she jumps, in pixels per second. */
export const JUMP_VELOCITY = 650;

/** How fast the world scrolls past Pinky, in pixels per second. */
export const SCROLL_SPEED = 260;

/** Longest time step the simulation accepts, in seconds (protects against tab switches and lag spikes). */
export const MAX_DT = 0.05;

export const STAGE_WIDTH = 800;
export const STAGE_HEIGHT = 400;

/** Screen y coordinate of the ground line. */
export const GROUND_Y = 320;

/** Pinky's fixed horizontal position on screen; the world scrolls past her. */
export const PINKY_X = 120;
export const PINKY_WIDTH = 64;
export const PINKY_HEIGHT = 56;

export const COIN_RADIUS = 14;

/** Coins enter the world just off the right edge of the stage. */
export const COIN_SPAWN_X = STAGE_WIDTH + COIN_RADIUS;

/** Possible coin centre heights above the ground, in pixels. */
export const COIN_HEIGHTS: readonly number[] = [24, 72, 112];

/** Time between coin spawns, in seconds. */
export const COIN_GAP_MIN = 0.9;
export const COIN_GAP_MAX = 2.2;
