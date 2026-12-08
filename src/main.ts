import './style.css';
import {
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  scan,
  startWith,
  take,
  withLatestFrom,
} from 'rxjs';
import { createClock } from './game/clock.ts';
import { createCoinSpawner } from './game/coins.ts';
import { createGame } from './game/game.ts';
import { createJumpInput, createMuteToggle, createStartInput } from './game/input.ts';
import { createObstacleSpawner } from './game/obstacles.ts';
import { createRenderer } from './game/render.ts';
import { createWebAudioSounds, withSoundEffects } from './game/sound.ts';
import type { GameEvent, GameStatus } from './game/types.ts';
import { isGameOver } from './game/world.ts';

function mustFind<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const canvas = mustFind<HTMLCanvasElement>('#stage');
const scoreOutput = mustFind<HTMLOutputElement>('#score');
const bestOutput = mustFind<HTMLOutputElement>('#best');
const startScreen = mustFind<HTMLElement>('#start');
const playButton = mustFind<HTMLButtonElement>('#play');
const hint = mustFind<HTMLElement>('#hint');
const gameOver = mustFind<HTMLElement>('#gameover');
const playAgainButton = mustFind<HTMLButtonElement>('#play-again');
const finalScore = mustFind<HTMLElement>('#final-score');
const muteButton = mustFind<HTMLButtonElement>('#mute');
const gravityItem = mustFind<HTMLElement>('[data-scenario="gravity"]');

// --- Streams in --------------------------------------------------------------

const tick$ = createClock();
const game = createGame({
  tick$,
  start$: createStartInput(playButton, playAgainButton),
  jump$: createJumpInput(document, canvas),
  coinSpawn$: createCoinSpawner(tick$),
  obstacleSpawn$: createObstacleSpawner(tick$),
});
const muted$ = createMuteToggle(document, muteButton);

// --- Effects out -------------------------------------------------------------

// Draw every frame.
game.world$.subscribe(createRenderer(canvas));

const status$ = game.world$.pipe(
  map((world): GameStatus['kind'] => world.status.kind),
  distinctUntilChanged(),
);

// The start screen shows until play is pressed; its button takes focus so Enter or Space starts.
status$.subscribe((kind) => {
  startScreen.hidden = kind !== 'ready';
  if (kind === 'ready') playButton.focus();
  else playButton.blur();
});

// Update the score only when it changes, and remember the best one.
const score$ = game.world$.pipe(
  map((world) => world.score),
  distinctUntilChanged(),
);

score$.subscribe((score) => {
  scoreOutput.value = String(score);
});

score$
  .pipe(
    scan((best, score) => Math.max(best, score), 0),
    distinctUntilChanged(),
  )
  .subscribe((best) => {
    bestOutput.value = String(best);
  });

// Show the game-over card with the final score while the game is over.
game.world$
  .pipe(
    map((world) => (isGameOver(world) ? world.score : null)),
    distinctUntilChanged(),
  )
  .subscribe((score) => {
    gameOver.hidden = score === null;
    if (score === null) {
      playAgainButton.blur();
    } else {
      finalScore.textContent = String(score);
      playAgainButton.focus();
    }
  });

// Play sounds for events, unless muted.
game.events$
  .pipe(
    withLatestFrom(muted$),
    filter(([, muted]) => !muted),
    map(([event]) => event),
    withSoundEffects(createWebAudioSounds()),
  )
  .subscribe();

muted$.subscribe((muted) => {
  muteButton.textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  muteButton.setAttribute('aria-pressed', String(muted));
  // Give Space back to the game after the button has been clicked.
  muteButton.blur();
});

// Show the jump hint during play until the player has jumped once.
const jumpedOnce$ = game.events$.pipe(
  filter((event) => event.type === 'jumped'),
  take(1),
  map(() => true),
  startWith(false),
);

combineLatest([jumpedOnce$, status$])
  .pipe(
    map(([jumped, kind]) => jumped || kind !== 'running'),
    distinctUntilChanged(),
  )
  .subscribe((hide) => {
    hint.hidden = hide;
  });

// Light up each scenario in the panel as it plays out.
const scenarioFor: Record<GameEvent['type'], string> = {
  started: 'starting-the-game',
  jumped: 'jumping',
  landed: 'landing',
  'coin-collected': 'collecting-a-coin',
  'obstacle-cleared': 'jumping-over-an-obstacle',
  crashed: 'hitting-an-obstacle',
  restarted: 'trying-again',
};

game.events$.subscribe((event) => flashScenario(scenarioFor[event.type]));

game.world$
  .pipe(
    map((world) => !world.pinky.grounded),
    distinctUntilChanged(),
  )
  .subscribe((airborne) => gravityItem.classList.toggle('active', airborne));

function flashScenario(name: string): void {
  const item = document.querySelector<HTMLElement>(`[data-scenario="${name}"]`);
  item?.animate(
    [
      { backgroundColor: 'var(--accent)', color: '#fff', transform: 'scale(1.03)' },
      { backgroundColor: 'var(--card)', color: 'inherit', transform: 'scale(1)' },
    ],
    { duration: 500, easing: 'ease-out' },
  );
}
