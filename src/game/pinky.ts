import { GRAVITY, JUMP_VELOCITY } from './constants.ts';
import type { Pinky } from './types.ts';

export const standingPinky: Pinky = { y: 0, vy: 0, grounded: true };

export function isStanding(pinky: Pinky): boolean {
  return pinky.grounded;
}

export function isFalling(pinky: Pinky): boolean {
  return !pinky.grounded && pinky.vy < 0;
}

/**
 * Scenario: Jumping.
 * Pinky can only jump while standing on the ground; in the air the request is ignored.
 */
export function jump(pinky: Pinky): Pinky {
  if (!pinky.grounded) return pinky;
  return { ...pinky, vy: JUMP_VELOCITY, grounded: false };
}

/**
 * Scenario: Gravity.
 * While airborne, Pinky is bound to gravity: it accelerates her downwards as time advances.
 * Semi-implicit Euler keeps the integration stable across varying frame times.
 */
export function applyGravity(pinky: Pinky, dt: number): Pinky {
  if (pinky.grounded) return pinky;
  const vy = pinky.vy - GRAVITY * dt;
  return { ...pinky, vy, y: pinky.y + vy * dt };
}

/**
 * Scenario: Landing.
 * When a falling Pinky reaches the ground she stops falling.
 */
export function land(pinky: Pinky): Pinky {
  if (pinky.grounded) return pinky;
  if (pinky.y > 0 || pinky.vy > 0) return pinky;
  return { y: 0, vy: 0, grounded: true };
}

/** One physics step for Pinky: gravity, then a landing check. */
export function stepPinky(pinky: Pinky, dt: number): Pinky {
  return land(applyGravity(pinky, dt));
}
