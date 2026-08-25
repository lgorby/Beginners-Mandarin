// Derives the entire exercise sequence for a lesson from curriculum data.
// Pure and deterministic: no randomness, no Date, no storage. Adding a
// lesson is a data edit in lib/curriculum.ts — never a change here.

import {
  getWord,
  lessonById,
  lessonIndex,
  lessonsFor,
  pictureOf,
  surfaceForms,
  wordsTaughtBefore,
  type KidLesson,
  type Sentence,
} from "./curriculum";
import { pickDistractors, spreadChoices } from "./choices";
import type { LangCode } from "./languages";

export type Step =
  /** See a new word: big picture, characters, audio plays automatically. */
  | { kind: "MEET"; word: string }
  /** Hear a word, tap its picture out of `choices`. */
  | { kind: "MATCH"; answer: string; choices: string[] }
  /** Say a word or the whole sentence into the microphone. */
  | { kind: "SAY"; words: string[]; en: string }
  /**
   * Tap picture-tiles into order to assemble `answer`. `fromEnglish`
   * flips the direction: the prompt is the English meaning and the
   * child produces the sentence, instead of echoing what they heard.
   *
   * `forms` is how each of those words is written in the WHOLE sentence
   * this rung is a prefix of. It has to be carried, not re-derived: a
   * two-word prefix of "yo quiero una flor" holds no noun, so `un`
   * would fall back to its citation form and the tile would change
   * spelling from one rung to the next, under the child who just
   * tapped it.
   */
  | {
      kind: "BUILD";
      answer: string[];
      forms: string[];
      en: string;
      fromEnglish: boolean;
    }
  /** One slot of `sentence` is blank; pick the word that fills it. */
  | {
      kind: "SWAP";
      sentence: string[];
      blankAt: number;
      answer: string;
      choices: string[];
      en: string;
    }
  /**
   * One slot of `sentence` is blank, and the choices are SHAPES of the
   * one word that belongs there — same word, same picture, different
   * ending (un / una). So `answer` and `choices` are surface forms, not
   * word refs, and the only way through is to hear which one fits.
   */
  | {
      kind: "SHAPE";
      sentence: string[];
      blankAt: number;
      /** The surface form the slot takes here. */
      answer: string;
      /** Surface forms of that same word, the answer among them. */
      choices: string[];
      en: string;
    };

/**
 * SSOT for instruction copy. Both the on-screen label and the spoken
 * English cue read from here, so they can never drift apart.
 */
export const STEP_COPY: Record<Step["kind"], { icon: string; text: string }> = {
  MEET: { icon: "👂", text: "Listen" },
  MATCH: { icon: "👆", text: "Tap the right picture" },
  SAY: { icon: "🎤", text: "Now you say it" },
  BUILD: { icon: "🧩", text: "Put them in order" },
  SWAP: { icon: "🔄", text: "Which one fits?" },
  SHAPE: { icon: "🎧", text: "Which one sounds right?" },
};

/** How many pictures a MATCH offers, including the answer. */
const MATCH_CHOICES = 3;

/**
 * Distractors for a MATCH, no two of which are drawn the same way.
 *
 * A MATCH is "hear a word, tap its picture", so two tiles showing the
 * same drawing make it unanswerable — which is exactly what happens
 * once a course teaches both "como" and "comes", one action done by two
 * people, or "estoy" and "estás".
 *
 * Filtering against the ANSWER is not enough: two DISTRACTORS can be
 * drawn alike as easily, and "estoy / estás" turned up as the two wrong
 * answers on a triste MATCH. So the picture, not the word, is what has
 * to be unique across the whole row.
 */
function pickPictureDistractors(
  answer: string,
  pool: string[],
  count: number
): string[] {
  const seen = new Set<string>([pictureOf(getWord(answer))]);
  const picked: string[] = [];
  for (const word of pool) {
    const picture = pictureOf(getWord(word));
    if (seen.has(picture)) continue;
    seen.add(picture);
    picked.push(word);
    if (picked.length === count) break;
  }
  return picked;
}
/** A MATCH appears after every Nth new word. */
const MATCH_EVERY = 2;
/** A second warm-up MATCH joins once this many words are behind the child. */
const SECOND_MATCH_AT = 9;

/**
 * Warm-up review: earlier words and sentences come back for real use —
 * recognised (MATCH) and said (SAY) — not only as wrong answers. The
 * warm-up grows with the course: more behind the child means more to
 * keep warm, so later lessons open with a longer review.
 *
 * The first MATCH word walks forward one taught word per lesson while
 * the course adds two or three, so each word's revisits arrive at
 * growing intervals — cheap spaced repetition with no stored schedule,
 * which keeps buildSteps pure. Once enough words exist, a second MATCH
 * drawn from the opposite side of the ring joins in, reaching the
 * vocabulary the walk hasn't touched lately. The SAY word is the newest
 * earlier word: the one taught most recently is the one still settling.
 *
 * From the third lesson on, an earlier lesson's build sentence comes
 * back whole. Its pointer advances one lesson for every two completed,
 * so each sentence returns at distances that grow as the path does —
 * the same trick as the word walk, at phrase level.
 */
function reviewSteps(
  lang: LangCode,
  lessonIdx: number,
  taught: string[],
  recent: string[]
): Step[] {
  if (taught.length === 0) return [];
  const steps: Step[] = [];

  const matchWords = [taught[(lessonIdx - 1) % taught.length]];
  if (taught.length >= SECOND_MATCH_AT) {
    const half = Math.floor(taught.length / 2);
    const other = taught[(lessonIdx - 1 + half) % taught.length];
    if (other !== matchWords[0]) matchWords.push(other);
  }
  matchWords.forEach((matchWord, i) => {
    const distractors = pickPictureDistractors(
      matchWord,
      recent,
      MATCH_CHOICES - 1
    );
    if (distractors.length === 0) return;
    steps.push({
      kind: "MATCH",
      answer: matchWord,
      choices: spreadChoices(matchWord, distractors, lessonIdx + i),
    });
  });

  const sayWord =
    recent.find((zh) => !matchWords.includes(zh)) ?? matchWords[0];
  steps.push({ kind: "SAY", words: [sayWord], en: getWord(sayWord).en });

  if (lessonIdx >= 2) {
    // Pool is lessons 0..lessonIdx-2: the previous lesson's sentence is
    // the one thing guaranteed still fresh.
    const pointer = Math.floor(lessonIdx / 2) % (lessonIdx - 1);
    const earlier = lessonsFor(lang)[pointer];
    steps.push({
      kind: "SAY",
      words: earlier.build.words,
      en: earlier.build.en,
    });
  }
  return steps;
}

/**
 * The words this lesson's own sentences put in a given slot. These make
 * the best distractors for a SWAP: they genuinely fit the sentence
 * shape, so choosing between them is a real decision rather than a
 * process of elimination.
 */
function siblingWordsAt(lesson: KidLesson, slot: number): string[] {
  return [lesson.build, ...lesson.swaps]
    .map((sentence) => sentence.words[slot])
    .filter((zh): zh is string => Boolean(zh));
}

/**
 * Which slot of a swap sentence to blank.
 *
 * A lesson teaching exactly one word (吗 in lesson 6, 不 in lesson 9)
 * exists to drill that word, so it is always the blank — otherwise
 * lesson 6's swaps would ask about 喝 and 是 and never once about 吗,
 * which is the entire point of the lesson. Everything else blanks the
 * first slot that differs from the sentence just built.
 */
function chooseBlank(lesson: KidLesson, swap: string[], target: string[]): number {
  if (lesson.newWords.length === 1) {
    const drilled = swap.indexOf(lesson.newWords[0]);
    if (drilled >= 0) return drilled;
  }
  return swap.findIndex((zh, i) => zh !== target[i]);
}

/**
 * The one slot where a swap says the SAME word as the sentence just
 * built but writes it differently — un → una, pequeño → pequeña. That
 * is Spanish agreement moving, and it is the only thing in the course a
 * child cannot see: the app always writes the right shape, so without a
 * step like this they never have to produce one.
 *
 * Derived, never authored. A lesson earns this step by containing a
 * swap that moves an ending, and stops earning it the moment it does
 * not — so no course file has to remember to ask.
 *
 * Slots holding a DIFFERENT word are skipped: choosing between two
 * words is what SWAP already does, and the choices here are two shapes
 * of one word sharing one picture, which only works when the word is
 * the same. At most one per swap — the point lands once.
 *
 * Where a swap moves more than one ending, the lesson drills what IT
 * teaches: "una flor roja" moves both `un` and `rojo`, and in the
 * colours lesson it is the colour that is worth asking about — the
 * article was drilled two lessons ago.
 */
function shapeStepFor(
  lesson: KidLesson,
  swap: Sentence,
  target: string[],
  seed: number
): Step | undefined {
  const swapForms = surfaceForms(swap.words);
  const builtForms = surfaceForms(target);
  const moved = swap.words.flatMap((word, i) =>
    i < target.length && word === target[i] && swapForms[i] !== builtForms[i]
      ? [i]
      : []
  );
  const at =
    moved.find((i) => lesson.newWords.includes(swap.words[i])) ?? moved[0] ?? -1;
  if (at < 0) return undefined;
  return {
    kind: "SHAPE",
    sentence: swap.words,
    blankAt: at,
    answer: swapForms[at],
    choices: spreadChoices(swapForms[at], [builtForms[at]], seed),
    en: swap.en,
  };
}

export function buildSteps(lessonId: string): Step[] {
  const lesson: KidLesson | undefined = lessonById(lessonId);
  if (!lesson) throw new Error(`No lesson with id "${lessonId}"`);
  const index = lessonIndex(lessonId);

  const taught = [...wordsTaughtBefore(lesson.lang, index)];
  // Most recently taught first: recent words are the ones worth confusing
  // the answer with, and it stops lesson 1's words being the distractor in
  // every exercise for the rest of the course.
  const recent = [...taught].reverse();

  // 0. Warm up on earlier lessons' words and sentences before anything new.
  const steps: Step[] = reviewSteps(lesson.lang, index, taught, recent);
  const metThisLesson: string[] = [];

  // 1 & 2. Meet each new word, say it, and MATCH after every second one.
  lesson.newWords.forEach((word, i) => {
    steps.push({ kind: "MEET", word });
    // A single-word SAY shows the word's own gloss — "soy" with nothing
    // under it left the learner saying sounds they couldn't place.
    steps.push({ kind: "SAY", words: [word], en: getWord(word).en });
    metThisLesson.push(word);

    const isCheckpoint = (i + 1) % MATCH_EVERY === 0;
    // A lesson teaching one word (吗, 不) never reaches a checkpoint.
    if (!isCheckpoint) return;

    // This lesson's other new words first — they are the ones actually at
    // risk of being confused — then recent lessons. Lesson 1 has no
    // earlier material, so it leans entirely on its own words.
    const pool = [...metThisLesson, ...recent];
    const distractors = pickPictureDistractors(word, pool, MATCH_CHOICES - 1);
    if (distractors.length < MATCH_CHOICES - 1) return; // too early to test
    steps.push({
      kind: "MATCH",
      answer: word,
      choices: spreadChoices(word, distractors, index + steps.length),
    });
  });

  // 3. Ladder the build sentence: one BUILD per prefix of length 2..N.
  // Prefixes are built by ear, revealing their authored gloss once
  // assembled; the full sentence is built from its English meaning —
  // the child produces it rather than echoing it, the way translation
  // apps mix listening and translating exercises.
  const target = lesson.build.words;
  const targetForms = surfaceForms(target);
  for (let n = 2; n <= target.length; n++) {
    const isFull = n === target.length;
    steps.push({
      kind: "BUILD",
      answer: target.slice(0, n),
      forms: targetForms.slice(0, n),
      en: isFull ? lesson.build.en : (lesson.ladderEn?.[n - 2] ?? ""),
      fromEnglish: isFull,
    });
  }

  // 4. One SWAP per swap sentence.
  for (const swap of lesson.swaps) {
    const blankAt = chooseBlank(lesson, swap.words, target);
    // A swap identical to the build teaches nothing; skip it.
    if (blankAt < 0) continue;
    const answer = swap.words[blankAt];
    // Words that fit this slot in the lesson's other sentences make the
    // best wrong answers; top up from recent lessons if there are too few.
    const pool = [
      ...siblingWordsAt(lesson, blankAt),
      ...lesson.newWords,
      ...recent,
    ];
    const distractors = pickDistractors(answer, pool, MATCH_CHOICES - 1);
    steps.push({
      kind: "SWAP",
      sentence: swap.words,
      blankAt,
      answer,
      choices: spreadChoices(answer, distractors, index + steps.length),
      en: swap.en,
    });

    // 4b. If this swap moved an ending, ask about the ending — right
    // here, while the sentence it happened in is still on screen.
    const shape = shapeStepFor(lesson, swap, target, index + steps.length);
    if (shape) steps.push(shape);
  }

  // 5. Say the whole thing.
  steps.push({ kind: "SAY", words: target, en: lesson.build.en });

  return steps;
}
