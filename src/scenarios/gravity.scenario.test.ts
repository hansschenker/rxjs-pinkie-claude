import { expect } from 'vitest';
import { GRAVITY } from '../game/constants.ts';
import type { Pinky } from '../game/types.ts';
import { And, As, Given, Scenario, Then, When } from './gherkin.ts';
import { FRAME, createTestGame, type TestGame } from './harness.ts';

Scenario('Gravity', () => {
  As('Pinky', () => {
    let game: TestGame;
    let before: Pinky;

    Given(
      'that I am Bound to Gravity',
      () => {
        // Anything off the ground is bound to gravity.
        game = createTestGame({ pinky: { y: 100, vy: 0, grounded: false } });
        before = game.world.pinky;
      },
      () => {
        When(
          'time advances',
          () => game.advanceTime(FRAME),
          () => {
            Then('gravity accelerates me downwards', () => {
              const after = game.world.pinky;
              expect(after.vy).toBeLessThan(before.vy);
              expect(after.vy).toBeCloseTo(before.vy - GRAVITY * FRAME, 6);
              expect(after.y).toBeLessThan(before.y);
            });

            And('I keep accelerating the longer time advances', () => {
              const earlier = game.world.pinky.vy;
              game.advanceTime(FRAME);
              expect(game.world.pinky.vy).toBeLessThan(earlier);
            });
          },
        );
      },
    );

    Given(
      'that I am standing on the ground',
      () => {
        game = createTestGame();
      },
      () => {
        When(
          'time advances',
          () => game.advanceTime(1),
          () => {
            Then('gravity leaves me standing where I am', () => {
              expect(game.world.pinky).toEqual({ y: 0, vy: 0, grounded: true });
            });
          },
        );
      },
    );
  });
});
