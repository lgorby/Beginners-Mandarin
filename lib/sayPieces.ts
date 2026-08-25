// How a "Now you say it" target breaks into pieces the child echoes
// before attempting the whole thing. Pure and deterministic, like the
// step engine it serves.
//
// Which targets get a ladder is DERIVED — never a hand-kept list of
// hard words. The courses keep growing, and a list would quietly stop
// covering them. Length in syllables is the signal, and where a word
// breaks is its own language's business: Mandarin at the character
// (one character is one syllable), Spanish at the syllable.

import { getWord, languageOf, surfaceForms } from "./curriculum";
import { syllabify } from "./spanishSyllables";

export interface SayPiece {
  /** What is spoken and scored for this piece. */
  text: string;
  /** The word refs it covers, when it is whole words — rendered as tiles. */
  words?: string[];
  /**
   * How each of those refs is written in the WHOLE sentence, not in
   * this piece. A piece is a slice, and a slice can lose the noun an
   * adjective agrees with ("pequeñas" alone has nothing to look at) —
   * resolving it again on the slice would print a different word from
   * the one being spoken and scored.
   */
  forms?: string[];
  /** Numbered pinyin, when every part of the piece has some. */
  pinyin?: string;
  /** English, only when the piece is exactly one taught word. */
  en?: string;
}

/**
 * The most pieces a step asks for before the whole thing. A ladder is
 * only a kindness while it is short: four bits plus the whole is a
 * marathon, and SAY comes round several times a lesson.
 */
const MAX_PIECES = 3;

interface Atom {
  text: string;
  words?: string[];
  pinyin?: string;
  en?: string;
}

/** The smallest bits this target can be said in, and how they rejoin. */
function atomsOf(words: string[]): { atoms: Atom[]; joiner: string } {
  const language = languageOf(words);
  // A sentence breaks at its own tiles: the child already knows each
  // one as a picture, so a piece is a thing they can see.
  if (words.length > 1) {
    const forms = surfaceForms(words);
    return {
      joiner: language.joiner,
      atoms: words.map((ref, i) => {
        const word = getWord(ref);
        return {
          text: forms[i],
          words: [ref],
          pinyin: word.pinyin,
          en: word.en,
        };
      }),
    };
  }
  const ref = words[0];
  // A ref that is several words ("a la escuela") breaks at its spaces
  // before anything else.
  if (ref.includes(" "))
    return { joiner: " ", atoms: ref.split(/\s+/).map((text) => ({ text })) };
  if (language.code === "zh") {
    const chars = [...ref];
    const pinyin = getWord(ref).pinyin?.trim().split(/\s+/) ?? [];
    // Only pair the pinyin up when it lines up one-to-one; a mismatch
    // means guessing which syllable is which, and a wrong pinyin under
    // a character teaches the wrong sound.
    const aligned = pinyin.length === chars.length;
    return {
      joiner: "",
      atoms: chars.map((text, i) => ({
        text,
        pinyin: aligned ? pinyin[i] : undefined,
      })),
    };
  }
  return { joiner: "", atoms: syllabify(ref).map((text) => ({ text })) };
}

/** How many syllables the whole target runs to. */
export function syllableCount(words: string[]): number {
  const language = languageOf(words);
  // Counted on what will actually be SAID: "unas" is two syllables
  // where the ref "un" is one, and it is the saying that is hard.
  return surfaceForms(words).reduce((total, form, i) => {
    if (language.code === "zh") {
      const marked = getWord(words[i]).pinyin?.trim().split(/\s+/).length;
      return total + (marked ?? [...form].length);
    }
    return (
      total +
      form.split(/\s+/).reduce((n, token) => n + syllabify(token).length, 0)
    );
  }, 0);
}

/** Split into at most `max` runs, keeping order and the longest first. */
function group<T>(items: T[], max: number): T[][] {
  if (items.length <= max) return items.map((item) => [item]);
  const out: T[][] = [];
  let taken = 0;
  for (let g = 0; g < max; g++) {
    const size = Math.ceil((items.length - taken) / (max - g));
    out.push(items.slice(taken, taken + size));
    taken += size;
  }
  return out;
}

function merge(atoms: Atom[], joiner: string): SayPiece {
  const every = <K extends keyof Atom>(key: K) => atoms.every((a) => a[key]);
  return {
    text: atoms.map((a) => a.text).join(joiner),
    words: every("words") ? atoms.flatMap((a) => a.words!) : undefined,
    // A whole-word atom's text IS its surface form, one per ref.
    forms: every("words") ? atoms.map((a) => a.text) : undefined,
    pinyin: every("pinyin") ? atoms.map((a) => a.pinyin).join(" ") : undefined,
    // A gloss belongs to a word, not to a chunk of one.
    en: atoms.length === 1 ? atoms[0].en : undefined,
  };
}

/**
 * The pieces to say before the whole target — empty when the target is
 * already short enough to attempt in one go, or cannot be broken.
 */
export function sayPieces(words: string[]): SayPiece[] {
  if (syllableCount(words) < languageOf(words).sayLadderFrom) return [];
  const { atoms, joiner } = atomsOf(words);
  if (atoms.length < 2) return [];
  return group(atoms, MAX_PIECES).map((g) => merge(g, joiner));
}
