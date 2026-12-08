import { animationFrames, map, pairwise, share, type Observable } from 'rxjs';
import { MAX_DT } from './constants.ts';

/**
 * Seconds elapsed between consecutive animation frames, clamped to MAX_DT.
 * Shared so that every consumer rides the same requestAnimationFrame loop.
 */
export function createClock(): Observable<number> {
  return animationFrames().pipe(
    map(({ elapsed }) => elapsed),
    pairwise(),
    map(([previous, current]) => Math.min((current - previous) / 1000, MAX_DT)),
    share(),
  );
}
