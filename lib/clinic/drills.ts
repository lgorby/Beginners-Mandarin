// Turns a clinical unit into the sequence of exercises you actually
// work through. Pure and deterministic: no randomness, no Date, no
// storage — same input, same drills, so a server and client render the
// same thing and the whole file is testable.
//
// The pedagogy is the kid path's, carried over because it is the part
// that works: NOTHING IS A FLAT LIST.
//
//  · A frame is drilled across every filler it takes, so "¿Tiene
//    alergia __?" is one thing to learn and five things to say — and
//    the slot exercise makes the learner choose the filler rather than
//    read it.
//  · Earlier units come back before every new one, and the pointer into
//    them walks ONE unit per unit while the course adds several, so the
//    gap between a phrase's outings grows as the course does. That is
//    spaced repetition with nothing stored — the same trick
//    lib/steps.ts uses on the kid path.
//  · The last thing a unit asks is production from English alone. Being
//    able to pick a phrase out of a list is not the same as being able
//    to say it to a patient, and only one of those is the job.
//
// A phrase the PATIENT says is never drilled as production — you only
// ever have to recognise it.

import { pickDistractors, spreadChoices } from "../choices";
import { variantsOf, type Phrase, type Unit } from "./course";
import { CT_UNITS } from "./ct";

export type Drill =
  /** First exposure: the Spanish plays, the English is on screen. */
  | { kind: "HEAR"; es: string; en: string; note?: string }
  /** Say it into the microphone and be scored. */
  | { kind: "SAY"; es: string; en: string; note?: string }
  /** Hear the Spanish, choose what it means. Comprehension only. */
  | { kind: "PICK"; es: string; en: string; choices: string[] }
  /**
   * The frame with its slot empty; choose what goes in it. `frame` is
   * the sentence with a blank shown, `es`/`en` the whole thing once
   * filled.
   */
  | {
      kind: "SLOT";
      frame: string;
      es: string;
      en: string;
      answer: string;
      choices: string[];
    }
  /** English only — produce the Spanish from nothing. The real test. */
  | { kind: "RECALL"; es: string; en: string };

/** How many options a PICK or SLOT offers, the answer included. */
const CHOICES = 3;

/**
 * Wrong answers to draw on, most-confusable first. Kept as one object
 * so a new drill kind cannot quietly be given the wrong pool.
 */
interface Pools {
  /** English glosses, for PICK. */
  en: string[];
  /** Spanish fillers, for SLOT. */
  fillers: string[];
}
/** Phrases a unit ends by asking for from English alone. */
const RECALL_COUNT = 3;

export const UNITS: Unit[] = CT_UNITS;

export function unitById(id: string): Unit | undefined {
  return UNITS.find((u) => u.id === id);
}

export function unitIndex(id: string): number {
  return UNITS.findIndex((u) => u.id === id);
}

/** Everything sayable in one unit: every frame crossed with every filler. */
export function variantsIn(unit: Unit): {
  es: string;
  en: string;
  fromPatient: boolean;
}[] {
  return unit.phrases.flatMap((p) =>
    variantsOf(p).map((v) => ({ ...v, fromPatient: Boolean(p.fromPatient) }))
  );
}

/** Everything taught strictly before the unit at `index`. */
function variantsBefore(index: number) {
  return UNITS.slice(0, index).flatMap(variantsIn);
}

/** A phrase is worth drilling as production unless the patient says it. */
const spoken = (p: Phrase) => !p.fromPatient;

/**
 * Warm-up. Earlier units come back for real use — recognised and said —
 * before anything new is introduced.
 *
 * Both pointers advance by ONE per unit while the course grows by a
 * whole unit, so each phrase's return trips arrive at widening
 * intervals. The PICK walks forward from the start; the SAY walks
 * backward from the end, so the two never collide on the same phrase
 * and the pair covers opposite ends of what is known.
 */
function warmUp(index: number): Drill[] {
  const pool = variantsBefore(index);
  if (pool.length === 0) return [];
  const drills: Drill[] = [];

  const heard = pool[(index - 1) % pool.length];
  drills.push({
    kind: "PICK",
    es: heard.es,
    en: heard.en,
    choices: spreadChoices(
      heard.en,
      pickDistractors(
        heard.en,
        [...pool].reverse().map((v) => v.en),
        CHOICES - 1
      ),
      index
    ),
  });

  const sayable = pool.filter((v) => !v.fromPatient && v.es !== heard.es);
  if (sayable.length) {
    const said = sayable[sayable.length - 1 - ((index - 1) % sayable.length)];
    drills.push({ kind: "SAY", es: said.es, en: said.en });
  }
  return drills;
}

/**
 * Whether a slot exercise would mean anything here.
 *
 * Two kinds of phrase have fillers but must NOT get one. A template
 * that is nothing but its slot ("{}" — the greetings, the yes/no
 * answers) is a group of related phrases rather than a frame, and
 * "choose what goes in _____" with no sentence around it is a question
 * about nothing. And a phrase the PATIENT says is never a choice the
 * learner makes: you do not pick whether they said alérgico or
 * alérgica, you recognise which one they said.
 */
function hasRealSlot(phrase: Phrase): boolean {
  return (
    (phrase.fills?.length ?? 0) > 1 &&
    phrase.es.trim() !== "{}" &&
    !phrase.fromPatient
  );
}

/**
 * One phrase, taught: hear it, say it, and — if it is a frame — work
 * through every other filler it takes, choosing each one rather than
 * being shown it.
 */
function teach(
  phrase: Phrase,
  pool: Pools,
  seed: number
): Drill[] {
  const drills: Drill[] = [];
  const variants = variantsOf(phrase);
  const slots = hasRealSlot(phrase);

  const meet = (v: { es: string; en: string }, note?: string): Drill[] =>
    spoken(phrase)
      ? [
          { kind: "HEAR", es: v.es, en: v.en, note },
          { kind: "SAY", es: v.es, en: v.en, note },
        ]
      : [
          { kind: "HEAR", es: v.es, en: v.en, note },
          {
            kind: "PICK",
            es: v.es,
            en: v.en,
            // Its OWN other readings first — "Sí / No / No sé" is the
            // real confusion and makes the best question. A phrase with
            // no other readings has to borrow from the rest of the
            // course, or the question would have one answer.
            choices: spreadChoices(
              v.en,
              pickDistractors(
                v.en,
                [...variants.map((o) => o.en), ...pool.en],
                CHOICES - 1
              ),
              seed + variants.indexOf(v)
            ),
          },
        ];

  drills.push(...meet(variants[0], phrase.note));

  variants.slice(1).forEach((variant, i) => {
    if (slots) {
      const fills = phrase.fills!;
      drills.push({
        kind: "SLOT",
        frame: phrase.es.replace("{}", "_____"),
        es: variant.es,
        en: variant.en,
        answer: fills[i + 1].es,
        choices: spreadChoices(
          fills[i + 1].es,
          pickDistractors(
            fills[i + 1].es,
            [...fills.map((f) => f.es), ...pool.fillers],
            CHOICES - 1
          ),
          seed + i
        ),
      });
      drills.push({ kind: "SAY", es: variant.es, en: variant.en });
      return;
    }
    // No real slot: each variant stands on its own and is met like one.
    drills.push(...meet(variant));
  });
  return drills;
}

export function buildDrills(unitId: string): Drill[] {
  const unit = unitById(unitId);
  if (!unit) throw new Error(`No clinical unit with id "${unitId}"`);
  const index = unitIndex(unitId);

  const drills: Drill[] = warmUp(index);

  // Most recently taught first: recent phrases are the ones actually at
  // risk of being confused, and it stops unit 1 supplying the wrong
  // answer in every exercise for the rest of the course.
  const earlier = [...variantsBefore(index)].reverse();
  const pools: Pools = {
    // This unit's own phrases before anything older — a wrong answer
    // from the screen you are on is a real decision; one from six units
    // ago is a giveaway.
    en: [...variantsIn(unit).map((v) => v.en), ...earlier.map((v) => v.en)],
    fillers: UNITS.slice(0, index + 1)
      .flatMap((u) => u.phrases)
      .reverse()
      .flatMap((p) => p.fills?.map((f) => f.es) ?? []),
  };

  for (const phrase of unit.phrases) {
    drills.push(...teach(phrase, pools, index + drills.length));
  }

  // Close on production from English alone — the unit's own phrases,
  // last first, so the ones just learned are the ones tested.
  const recallable = variantsIn(unit).filter((v) => !v.fromPatient);
  for (const v of recallable.slice(-RECALL_COUNT)) {
    drills.push({ kind: "RECALL", es: v.es, en: v.en });
  }

  // A comprehension-only unit gets a closing PICK instead, since there
  // is nothing in it the learner is ever asked to produce.
  if (recallable.length === 0) {
    const last = variantsIn(unit).slice(-1)[0];
    drills.push({
      kind: "PICK",
      es: last.es,
      en: last.en,
      choices: spreadChoices(
        last.en,
        pickDistractors(last.en, pools.en, CHOICES - 1),
        index
      ),
    });
  }

  return drills;
}
