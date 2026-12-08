import { expect } from 'vitest';
import { isFalling, standingPinky } from '../game/pinky.ts';
import { And, As, Given, Scenario, Then, When } from './gherkin.ts';
import { FRAME, createTestGame, type TestGame } from './harness.ts';

Scenario('Landing', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that I am falling',
      () => {
        game = createTestGame({ pinky: { y: 4, vy: -300, grounded: false } });
        expect(isFalling(game.world.pinky)).toBe(true);
      },
      () => {
        When(
          'I hit the ground',
          () => game.advanceTime(FRAME),
          () => {
            Then('I stop falling', () => {
              expect(isFalling(game.world.pinky)).toBe(false);
              expect(game.world.pinky).toEqual(standingPinky);
              expect(game.events).toEqual([{ type: 'landed' }]);
            });

            And('I stay on the ground as time keeps advancing', () => {
              game.advanceTime(0.5);
              expect(game.world.pinky).toEqual(standingPinky);
              expect(game.events.filter((event) => event.type === 'landed')).toHaveLength(1);
            });
          },
        );
      },
    );

    Given(
      'that I have just jumped',
      () => {
        game = createTestGame();
        game.pressSpace();
      },
      () => {
        When(
          'enough time passes for the whole jump',
          () => game.advanceTime(2),
          () => {
            Then('I am standing on the ground again', () => {
              expect(game.world.pinky).toEqual(standingPinky);
            });

            And('I went up before I came down', () => {
              const peak = Math.max(...game.history.map((world) => world.pinky.y));
              expect(peak).toBeGreaterThan(100);
            });

            And('I jumped once and landed once', () => {
              expect(game.events.map((event) => event.type)).toEqual(['jumped', 'landed']);
            });
          },
        );
      },
    );
  });
});
