import { filter, fromEvent, merge, scan, shareReplay, startWith, tap, type Observable } from 'rxjs';

/** A key press aimed at a focused button belongs to that button, not to the game. */
function aimedAtButton(event: KeyboardEvent): boolean {
  return event.target instanceof HTMLButtonElement;
}

/** Emits whenever the player presses Space or taps/clicks the stage. */
export function createJumpInput(target: Document, stage: HTMLElement): Observable<Event> {
  const space$ = fromEvent<KeyboardEvent>(target, 'keydown').pipe(
    filter((event) => event.code === 'Space' && !event.repeat && !aimedAtButton(event)),
    tap((event) => event.preventDefault()),
  );
  const tap$ = fromEvent<PointerEvent>(stage, 'pointerdown');
  return merge(space$, tap$);
}

/** Emits whenever one of the play buttons is activated, by pointer or keyboard. */
export function createStartInput(...buttons: readonly HTMLElement[]): Observable<Event> {
  return merge(...buttons.map((button) => fromEvent(button, 'click')));
}

/** Current mute state; toggled by the M key or the given button. */
export function createMuteToggle(target: Document, button: HTMLElement): Observable<boolean> {
  const key$ = fromEvent<KeyboardEvent>(target, 'keydown').pipe(
    filter((event) => event.code === 'KeyM' && !event.repeat),
  );
  const click$ = fromEvent(button, 'click');
  return merge(key$, click$).pipe(
    scan((muted) => !muted, false),
    startWith(false),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
}
