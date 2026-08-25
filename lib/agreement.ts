// Spanish agreement, as one pure rule over the words of a sentence.
//
// THE PROBLEM. Spanish makes articles and adjectives match the noun
// they belong to: un gato / una manzana, gato pequeño / manzanas
// pequeñas. The obvious fix — one WORDS entry per surface form — breaks
// the thing the whole kid path rests on. Every word owns a picture, and
// MATCH is "hear a word, tap its picture". `un` and `una` mean exactly
// the same thing, so they would share a drawing, and a MATCH offering
// both would be unanswerable. `pequeño` would need four entries and
// four MEET steps of the same mouse.
//
// THE MODEL. One picture is one meaning is one WORD. A noun CARRIES an
// agreement; an article or adjective TAKES one, and stores the shapes
// it can take in `forms`. Sentences still reference words, exactly as
// before — the surface form is derived at the moment the sentence is
// spoken, scored or drawn. So the vocabulary does not grow, the review
// walk does not fill with near-duplicates, and no picture is duplicated.
//
// This module knows nothing about the curriculum: it takes the words
// already looked up, so it can be tested on invented ones.

export type Agreement = "ms" | "fs" | "mp" | "fp";

/** The part of a word this rule reads. See CourseWord in curriculum.ts. */
export interface Agreeing {
  /** The citation form — what a word tile shows with no sentence around it. */
  text: string;
  /** A noun's own gender and number. Only nouns carry one. */
  agreement?: Agreement;
  /** The shapes this word takes, keyed by the agreement it is taking. */
  forms?: Partial<Record<Agreement, string>>;
}

/**
 * The agreement the word at `index` takes: the nearest noun to its
 * RIGHT, and failing that the nearest to its left.
 *
 * One rule covers both jobs because of where Spanish puts them. An
 * article precedes its noun (un gato), so looking right finds it. An
 * adjective follows it (gato pequeño), so by then there is no noun to
 * the right and the leftward scan finds the one it describes. Words
 * that carry nothing — yo, quiero, no — are simply stepped over.
 *
 * Undefined means the sentence held no noun at all, which for a word
 * that inflects is an authoring mistake; a curriculum test rejects it
 * rather than letting the citation form ship as a silent wrong answer.
 */
export function agreementAt(
  words: Agreeing[],
  index: number
): Agreement | undefined {
  for (let i = index + 1; i < words.length; i++) {
    if (words[i].agreement) return words[i].agreement;
  }
  for (let i = index - 1; i >= 0; i--) {
    if (words[i].agreement) return words[i].agreement;
  }
  return undefined;
}

/**
 * How the word at `index` is actually written here. A word with no
 * `forms` is its own text — which is every Mandarin word, and most
 * Spanish ones.
 *
 * A missing key falls back to the citation form on purpose: `grande`
 * lists only its plural, because the singular masculine and feminine
 * are both "grande", and spelling that out four times invites one of
 * the four to be wrong.
 */
export function surfaceForm(words: Agreeing[], index: number): string {
  const word = words[index];
  if (!word.forms) return word.text;
  const agreement = agreementAt(words, index);
  return (agreement && word.forms[agreement]) ?? word.text;
}

/** Every slot's surface form, in order. */
export function surfaceForms(words: Agreeing[]): string[] {
  return words.map((_, i) => surfaceForm(words, i));
}

/** Whether this word changes shape at all — i.e. whether it needs a noun. */
export function inflects(word: Agreeing): boolean {
  return Boolean(word.forms);
}
