import { expect } from 'vitest';
import { coinAheadOfPinky } from '../game/coins.ts';
import { RESTART_DELAY } from '../game/constants.ts';
import { obstacleAheadOfPinky } from '../game/obstacles.ts';
import { standingPinky } from '../game/pinky.ts';
import { isGameOver } from '../game/world.ts';
import { And, As, Given, Scenario, Then, When } from './gherkin.ts';
import { FRAME, createTestGame, type TestGame } from './harness.ts';

Scenario('Jumping over an obstacle', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that an obstacle is ahead of me',
      () => {
        game = createTestGame();
        game.spawnObstacle(obstacleAheadOfPinky(1));
        expect(game.world.obstacles).toHaveLength(1);
      },
      () => {
        When(
          'I jump over it',
          () => {
            game.pressSpace();
            game.advanceTime(1);
          },
          () => {
            Then('I clear the obstacle', () => {
              expect(game.events).toContainEqual({
                type: 'obstacle-cleared',
                obstacle: expect.objectContaining({ id: 1 }),
              });
              expect(game.events.map((event) => event.type)).not.toContain('crashed');
            });

            And('I keep running', () => {
              expect(isGameOver(game.world)).toBe(false);
              const before = game.world.distance;
              game.advanceTime(0.5);
              expect(game.world.distance).toBeGreaterThan(before);
            });

            And('no crash sound is played', () => {
              expect(game.sounds.crash).not.toHaveBeenCalled();
            });
          },
        );
      },
    );
  });
});

Scenario('Hitting an obstacle', () => {
  As('Pinky', () => {
    let game: TestGame;

    Given(
      'that an obstacle is ahead of me',
      () => {
        game = createTestGame();
        game.spawnObstacle(obstacleAheadOfPinky(1));
      },
      () => {
        When(
          'I run into it',
          () => game.advanceTime(1),
          () => {
            Then('I crash', () => {
              expect(game.events).toContainEqual({
                type: 'crashed',
                obstacle: expect.objectContaining({ id: 1 }),
              });
              expect(game.world.status).toEqual({ kind: 'crashed', at: expect.any(Number) });
            });

            And('the crash sound is played', () => {
              expect(game.sounds.crash).toHaveBeenCalledTimes(1);
            });

            And('the game is over', () => {
              expect(isGameOver(game.world)).toBe(true);
              const distance = game.world.distance;
              game.advanceTime(0.5);
              expect(game.world.distance).toBe(distance);
            });

            And('I crash only once', () => {
              game.advanceTime(1);
              expect(game.events.filter((event) => event.type === 'crashed')).toHaveLength(1);
            });
          },
        );
      },
    );
  });
});

Scenario('Trying again', () => {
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
        expect(game.world.score).toBe(1);
        game.advanceTime(RESTART_DELAY);
      },
      () => {
        When(
          'the space key is pressed',
          () => game.pressSpace(),
          () => {
            Then('a new game starts', () => {
              expect(isGameOver(game.world)).toBe(false);
              expect(game.events.at(-1)).toEqual({ type: 'restarted' });
              expect(game.world.obstacles).toEqual([]);
              expect(game.world.coins).toEqual([]);
            });

            And('my score starts from zero', () => {
              expect(game.world.score).toBe(0);
            });

            And('I am standing on the ground', () => {
              expect(game.world.pinky).toEqual(standingPinky);
            });
          },
        );
      },
    );

    Given(
      'that I have only just crashed',
      () => {
        game = createTestGame();
        game.spawnObstacle(obstacleAheadOfPinky(1));
        game.advanceTime(0.5);
        expect(isGameOver(game.world)).toBe(true);
      },
      () => {
        When(
          'the space key is pressed',
          () => game.pressSpace(),
          () => {
            Then('the game stays over', () => {
              expect(isGameOver(game.world)).toBe(true);
              expect(game.events.map((event) => event.type)).not.toContain('restarted');
            });
          },
        );
      },
    );
  });
});
