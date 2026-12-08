import { expect } from 'vitest';
import { isStanding } from '../game/pinky.ts';
import { And, As, Given, Scenario, Then, When } from './gherkin.ts';
import { FRAME, createTestGame, type TestGame } from './harness.ts';

Scenario('Jumping', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that I am standing on the ground',
      () => {
        game = createTestGame();
        expect(isStanding(game.world.pinky)).toBe(true);
      },
      () => {
        When(
          'the space key is pressed',
          () => game.pressSpace(),
          () => {
            Then('I jump', () => {
              expect(game.world.pinky.grounded).toBe(false);
              expect(game.world.pinky.vy).toBeGreaterThan(0);
              expect(game.events).toEqual([{ type: 'jumped' }]);
            });

            And('the jump sound is played', () => {
              expect(game.sounds.jump).toHaveBeenCalledTimes(1);
              expect(game.sounds.coin).not.toHaveBeenCalled();
            });

            And('I rise above the ground as time advances', () => {
              game.advanceTime(FRAME * 5);
              expect(game.world.pinky.y).toBeGreaterThan(0);
            });
          },
        );
      },
    );

    Given(
      'that I am already in the air',
      () => {
        game = createTestGame();
        game.pressSpace();
        game.advanceTime(FRAME * 3);
        game.sounds.jump.mockClear();
      },
      () => {
        When(
          'the space key is pressed again',
          () => game.pressSpace(),
          () => {
            Then('I do not jump a second time', () => {
              expect(game.events.filter((event) => event.type === 'jumped')).toHaveLength(1);
            });

            And('no jump sound is played', () => {
              expect(game.sounds.jump).not.toHaveBeenCalled();
            });
          },
        );
      },
    );
  });
});
