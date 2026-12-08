# Pinky — a reactive Gherkin game

A tiny side-scrolling game written in TypeScript and RxJS, grown from Gherkin scenarios:
the four in [`docs/Reactive-Gherkin-Pinky-Bodil-Stokke.txt`](docs/Reactive-Gherkin-Pinky-Bodil-Stokke.txt)
(after Bodil Stokke's "Reactive Game Development for the Discerning Hipster"), three more
about obstacles in [`docs/Reactive-Gherkin-Pinky-Obstacles.txt`](docs/Reactive-Gherkin-Pinky-Obstacles.txt)
and three about the start screen in [`docs/Reactive-Gherkin-Pinky-Start-Screen.txt`](docs/Reactive-Gherkin-Pinky-Start-Screen.txt).

Pinky, a pink pony, gallops through a magenta world. Press **Play**, then **Space** (or tap
the stage) to jump over thorn bushes and collect coins. Run into a bush and the game is over;
press Play again or Space to try for a better score. Each scenario lights up in the panel as
it happens.

**Play it:** https://netxpert.ch/rxjs-pinkie-claude/ (deployed to GitHub Pages by
`.github/workflows/deploy.yml` on every push to `main`).

## Run it

```sh
npm install
npm run dev        # Vite dev server
npm test           # Vitest: the Gherkin scenarios as executable tests
npm run build      # tsc type-check + Vite production build
```

Controls: **Play** button (Enter or Space while it has focus) to start, **Space** / tap to
jump (and to restart after a crash), **M** to toggle sound.

## The scenarios are the spec, the code and the tests

| Scenario                  | Pure function                              | Executable test                                    |
| ------------------------- | ------------------------------------------ | -------------------------------------------------- |
| Starting the game         | `requestStart()` in `src/game/world.ts`    | `src/scenarios/starting-the-game.scenario.test.ts` |
| Jumping                   | `jump()` in `src/game/pinky.ts`            | `src/scenarios/jumping.scenario.test.ts`           |
| Gravity                   | `applyGravity()` in `src/game/pinky.ts`    | `src/scenarios/gravity.scenario.test.ts`           |
| Landing                   | `land()` in `src/game/pinky.ts`            | `src/scenarios/landing.scenario.test.ts`           |
| Collecting a coin         | `touches()` in `src/game/coins.ts`         | `src/scenarios/collecting-a-coin.scenario.test.ts` |
| Jumping over an obstacle  | `hasPassed()` in `src/game/obstacles.ts`   | `src/scenarios/obstacles.scenario.test.ts`         |
| Hitting an obstacle       | `collides()` in `src/game/obstacles.ts`    | `src/scenarios/obstacles.scenario.test.ts`         |
| Trying again              | `requestRestart()` in `src/game/world.ts`  | `src/scenarios/obstacles.scenario.test.ts`         |

The tests use a small Gherkin vocabulary over Vitest (`src/scenarios/gherkin.ts`), so
`npx vitest run --reporter=verbose` prints the report in Given / When / Then form:

```
Scenario: Jumping > As Pinky > Given that I am standing on the ground > When the space key is pressed
  ✓ Then I jump
  ✓ And the jump sound is played
```

## How the RxJS pipeline is shaped

```
tick$ (animationFrames → dt)   ─┐
jump$ (Space / pointerdown)    ─┤
coinSpawn$ (clock-driven)      ─┼─▶ merge → actions$ → scan(reduceWorld) → transitions$
obstacleSpawn$ (clock-driven)  ─┘                                              │
                                                        ┌──────────────────────┴───────────────────┐
                                                        ▼                                          ▼
                                              world$ (shareReplay 1)                 events$ (mergeMap world.events)
                                              → canvas renderer                       → Web Audio sounds
                                              → score, best, game-over card           → scenario panel flashes
```

- **`src/game/world.ts`** is a pure reducer. Every emission carries the `events` produced by
  that one step (`jumped`, `landed`, `coin-collected`, `obstacle-cleared`, `crashed`,
  `restarted`), so sounds and UI are derived, not hand-wired. After a crash the world stands
  still until the jump key starts a new game.
- **`src/game/game.ts`** does the wiring: `createGame(inputs)` returns `world$` (state, replayed)
  and `events$` (hot, no replay). Inputs are plain observables, so tests drive the same code
  with `Subject`s and no DOM.
- **`src/game/clock.ts`, `input.ts`, `sound.ts`, `render.ts`** are the only browser-facing
  modules; `src/main.ts` connects them.

No frameworks, no audio assets: the sounds are synthesised with the Web Audio API and the
pony is drawn on a 2D canvas.
