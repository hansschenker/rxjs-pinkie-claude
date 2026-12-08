import { beforeEach, describe, it } from 'vitest';

/**
 * A thin Gherkin vocabulary over Vitest, so the tests read exactly like the
 * scenarios in docs/Reactive-Gherkin-Pinky-Bodil-Stokke.txt and the test report
 * prints them that way too.
 *
 * The step functions are capitalised, as in Cucumber. That is not only tradition:
 * a module exporting a lower-case `then` becomes a thenable, and `await import()`
 * of it never resolves.
 */

type Block = () => void;

/** `Scenario <name>` groups the steps below it. */
export function Scenario(name: string, body: Block): void {
  describe(`Scenario: ${name}`, body);
}

/** `As <who>` names the actor the scenario is about. */
export function As(who: string, body: Block): void {
  describe(`As ${who}`, body);
}

/** `Given <context>` runs `setup` before every step below it. */
export function Given(context: string, setup: Block, body: Block): void {
  describe(`Given ${context}`, () => {
    beforeEach(setup);
    body();
  });
}

/** `When <action>` runs `act` before every step below it, after the `Given` setup. */
export function When(action: string, act: Block, body: Block): void {
  describe(`When ${action}`, () => {
    beforeEach(act);
    body();
  });
}

/** `Then <outcome>` is a single assertion. */
export function Then(outcome: string, assertion: Block): void {
  it(`Then ${outcome}`, assertion);
}

/** `And <outcome>` is a further assertion in the same step. */
export function And(outcome: string, assertion: Block): void {
  it(`And ${outcome}`, assertion);
}
