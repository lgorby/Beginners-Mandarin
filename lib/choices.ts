// How a multiple-choice exercise picks its wrong answers and where it
// puts the right one. Pure, deterministic, and shared by both courses —
// the kid path (lib/steps.ts) and the clinical path
// (lib/clinic/drills.ts) — because getting either of these wrong fails
// the same way in both: the learner stops reading the question and
// starts reading the layout.

/**
 * Wrong answers drawn from a pool the learner already knows.
 *
 * Order matters pedagogically: taking the EARLIEST known items would
 * offer the same two distractors in every exercise for the rest of the
 * course, and the learner would learn "never pick the first two"
 * instead of learning the answer. Callers pass the pool
 * most-relevant-first.
 */
export function pickDistractors(
  answer: string,
  pool: string[],
  count: number
): string[] {
  const seen = new Set<string>([answer]);
  const picked: string[] = [];
  for (const item of pool) {
    if (seen.has(item)) continue;
    seen.add(item);
    picked.push(item);
    if (picked.length === count) break;
  }
  return picked;
}

/**
 * Answer + distractors, with the answer's position rotating by `seed`.
 * `[answer, ...distractors]` would put the right choice first in every
 * exercise, and a learner works that out in about three of them.
 * Deterministic, so a server and client render the same list.
 */
export function spreadChoices(
  answer: string,
  distractors: string[],
  seed: number
): string[] {
  const choices = [...distractors];
  choices.splice(seed % (distractors.length + 1), 0, answer);
  return choices;
}
