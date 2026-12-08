import './style.css';
import { distinctUntilChanged, filter, map, take, withLatestFrom } from 'rxjs';
import { createClock } from './game/clock.ts';
import { createCoinSpawner } from './game/coins.ts';
import { createGame } from './game/game.ts';
import { createJumpInput, createMuteToggle } from './game/input.ts';
import { createRenderer } from './game/render.ts';
import { createWebAudioSounds, withSoundEffects } from './game/sound.ts';
import type { GameEvent } from './game/types.ts';

function mustFind<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const canvas = mustFind<HTMLCanvasElement>('#stage');
const scoreOutput = mustFind<HTMLOutputElement>('#score');
const hint = mustFind<HTMLElement>('#hint');
const muteButton = mustFind<HTMLButtonElement>('#mute');
const gravityItem = mustFind<HTMLElement>('[data-scenario="gravity"]');

// --- Streams in --------------------------------------------------------------

const tick$ = createClock();
const game = createGame({
  tick$,
  jump$: createJumpInput(document, canvas),
  coinSpawn$: createCoinSpawner(tick$),
});
const muted$ = createMuteToggle(document, muteButton);

// --- Effects out -------------------------------------------------------------

// Draw every frame.
game.world$.subscribe(createRenderer(canvas));

// Update the score only when it changes.
game.world$
  .pipe(
    map((world) => world.score),
    distinctUntilChanged(),
  )
  .subscribe((score) => {
    scoreOutput.value = String(score);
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
});

// Hide the hint once the player has jumped.
game.events$
  .pipe(
    filter((event) => event.type === 'jumped'),
    take(1),
  )
  .subscribe(() => {
    hint.hidden = true;
  });

// Light up each scenario in the side panel as it plays out.
const scenarioFor: Record<GameEvent['type'], string> = {
  jumped: 'jumping',
  landed: 'landing',
  'coin-collected': 'collecting-a-coin',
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
