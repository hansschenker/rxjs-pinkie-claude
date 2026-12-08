import { expect } from 'vitest';
import { coinAheadOfPinky } from '../game/coins.ts';
import { And, As, Given, Scenario, Then, When } from './gherkin.ts';
import { FRAME, createTestGame, type TestGame } from './harness.ts';

Scenario('Collecting a coin', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that a coin is available',
      () => {
        game = createTestGame();
        game.spawnCoin(coinAheadOfPinky(1));
        expect(game.world.coins).toHaveLength(1);
      },
      () => {
        When(
          'I touch the coin',
          () => game.advanceTime(FRAME),
          () => {
            Then('I collect the coin', () => {
              expect(game.world.coins).toHaveLength(0);
              expect(game.events).toEqual([
                { type: 'coin-collected', coin: expect.objectContaining({ id: 1 }) },
              ]);
            });

            And('my score increases', () => {
              expect(game.world.score).toBe(1);
            });

            And('the collection sound is played', () => {
              expect(game.sounds.coin).toHaveBeenCalledTimes(1);
              expect(game.sounds.jump).not.toHaveBeenCalled();
            });
          },
        );
      },
    );

    Given(
      'that a coin is available high above my head',
      () => {
        game = createTestGame();
        game.spawnCoin(coinAheadOfPinky(2, 112));
      },
      () => {
        When(
          'it scrolls past while I stay on the ground',
          () => game.advanceTime(3),
          () => {
            Then('I do not collect the coin', () => {
              expect(game.events).toEqual([]);
              expect(game.world.coins).toHaveLength(0);
            });

            And('my score stays the same', () => {
              expect(game.world.score).toBe(0);
            });

            And('no collection sound is played', () => {
              expect(game.sounds.coin).not.toHaveBeenCalled();
            });
          },
        );
      },
    );
  });
});
