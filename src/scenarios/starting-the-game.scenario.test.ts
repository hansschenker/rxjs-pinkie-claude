import { expect } from 'vitest';
import { coinAheadOfPinky } from '../game/coins.ts';
import { RESTART_DELAY } from '../game/constants.ts';
import { obstacleAheadOfPinky } from '../game/obstacles.ts';
import { standingPinky } from '../game/pinky.ts';
import { isGameOver, isRunning, isWaitingToStart, ready } from '../game/world.ts';
import { And, As, Given, Scenario, Then, When } from './gherkin.ts';
import { FRAME, createTestGame, type TestGame } from './harness.ts';

Scenario('Starting the game', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that the game is waiting to start',
      () => {
        game = createTestGame({ status: ready });
        expect(isWaitingToStart(game.world)).toBe(true);
      },
      () => {
        When(
          'the play button is pressed',
          () => game.pressPlay(),
          () => {
            Then('the game starts', () => {
              expect(isRunning(game.world)).toBe(true);
              expect(game.events).toEqual([{ type: 'started' }]);
            });

            And('I start galloping', () => {
              game.advanceTime(0.5);
              expect(game.world.distance).toBeGreaterThan(0);
            });

            And('pressing play again changes nothing', () => {
              game.pressPlay();
              expect(isRunning(game.world)).toBe(true);
              expect(game.events).toEqual([{ type: 'started' }]);
            });
          },
        );
      },
    );
  });
});

Scenario('Waiting to start', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that the game is waiting to start',
      () => {
        game = createTestGame({ status: ready });
      },
      () => {
        When(
          'time advances',
          () => {
            game.spawnCoin(coinAheadOfPinky(1));
            game.spawnObstacle(obstacleAheadOfPinky(1));
            game.advanceTime(2);
          },
          () => {
            Then('nothing comes towards me', () => {
              expect(game.world.distance).toBe(0);
              expect(game.world.coins).toEqual([]);
              expect(game.world.obstacles).toEqual([]);
              expect(game.events).toEqual([]);
            });

            And('I am still standing on the ground', () => {
              expect(game.world.pinky).toEqual(standingPinky);
              expect(isWaitingToStart(game.world)).toBe(true);
            });
          },
        );

        When(
          'the space key is pressed',
          () => game.pressSpace(),
          () => {
            Then('I do not jump', () => {
              expect(game.world.pinky).toEqual(standingPinky);
              expect(game.events).toEqual([]);
              expect(game.sounds.jump).not.toHaveBeenCalled();
            });
          },
        );
      },
    );
  });
});

Scenario('Playing again', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that the game is over',
      () => {
        game = createTestGame();
        game.spawnCoin(coinAheadOfPinky(1));
        game.advanceTime(FRAME);
        game.spawnObstacle(obstacleAheadOfPinky(1));
        game.advanceTime(1);
        expect(isGameOver(game.world)).toBe(true);
        game.advanceTime(RESTART_DELAY);
      },
      () => {
        When(
          'the play button is pressed',
          () => game.pressPlay(),
          () => {
            Then('a new game starts', () => {
              expect(isRunning(game.world)).toBe(true);
              expect(game.events.at(-1)).toEqual({ type: 'restarted' });
              expect(game.world.score).toBe(0);
              expect(game.world.obstacles).toEqual([]);
            });
          },
        );
      },
    );
  });
});
