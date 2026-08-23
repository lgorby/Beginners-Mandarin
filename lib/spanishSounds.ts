// Scores Spanish speech by the sounds it makes, not by the letters the
// recognizer happened to choose.
//
// This is the Spanish half of what lib/pronounce.ts does for Mandarin.
// The kid path used to compare Spanish transcripts letter for letter,
// reasoning that Spanish is spelled the way it sounds. That is true of
// the LANGUAGE and false of the RECOGNIZER: asked for a word on its own,
// with no sentence around it to disambiguate, it writes "té" down as
// "te", "the", "dé" or the bare letter "T" more or less at whim. On a
// two-letter word one such choice costs half the score — which is how a
// child could say "té" correctly all evening and never once be told so.
//
// Folding is deliberately generous: it is scoring a five-year-old, and
// every rule here turns a distinction they cannot yet hear into one
// they are not punished for.

import { normalizeSpeech, scoreMatch } from "./match";

/**
 * How Spanish names each letter. A recognizer with no context often
 * writes a one-syllable word down as the letter that sounds like it —
 * "T" for "té" — and the letter's NAME is what was actually said.
 */
const LETTER_NAMES: Record<string, string> = {
  a: "a",
  b: "be",
  c: "ce",
  d: "de",
  e: "e",
  f: "efe",
  g: "ge",
  h: "hache",
  i: "i",
  j: "jota",
  k: "ka",
  l: "ele",
  m: "eme",
  n: "ene",
  o: "o",
  p: "pe",
  q: "cu",
  r: "erre",
  s: "ese",
  t: "te",
  u: "u",
  v: "ve",
  w: "doble ve",
  x: "equis",
  y: "i",
  z: "zeta",
};

/**
 * One normalized word folded to the sounds it makes. American (Latin
 * American) Spanish, matching the variety the course teaches and its
 * voices speak: c and z before a front vowel are an s, never the
 * Castilian th.
 */
function fold(word: string): string {
  return (
    word
      // The u of gue/gui is spelling, not a sound — and the g stays
      // hard. Parked on an uppercase G (the input is lowercase) so the
      // ge/gi rule below cannot then soften it.
      .replace(/gu([ei])/g, "G$1")
      .replace(/qu([ei])/g, "k$1")
      .replace(/c([ei])/g, "s$1")
      .replace(/c/g, "k")
      .replace(/z/g, "s")
      // ge/gi and j are one sound.
      .replace(/g([ei])/g, "j$1")
      .replace(/G/g, "g")
      .replace(/ll/g, "y")
      .replace(/ñ/g, "ny")
      .replace(/[vw]/g, "b")
      .replace(/h/g, "") // silent, always
      // A rolled rr against a tapped r is the last thing a beginner
      // gets, and the first thing they should not lose marks for.
      .replace(/rr/g, "r")
      // y is a consonant before a vowel ("yo") and the vowel i
      // otherwise ("soy", "y").
      .replace(/y(?![aeiou])/g, "i")
      .replace(/(.)\1+/g, "$1")
  );
}

/**
 * Recognizers write numbers as digits, so a perfectly-said number word
 * comes back as a numeral that matches none of its letters — "un"
 * heard as "1". Spelling them out puts them back in reach. (It also
 * keeps a digit that is NOT the word — "té" heard as "6" — scoring
 * zero, which is the honest answer.)
 */
const DIGIT_WORDS: Record<string, string> = {
  "0": "cero",
  "1": "uno",
  "2": "dos",
  "3": "tres",
  "4": "cuatro",
  "5": "cinco",
  "6": "seis",
  "7": "siete",
  "8": "ocho",
  "9": "nueve",
  "10": "diez",
  "11": "once",
  "12": "doce",
  "13": "trece",
  "14": "catorce",
  "15": "quince",
  "16": "dieciseis",
  "17": "diecisiete",
  "18": "dieciocho",
  "19": "diecinueve",
  "20": "veinte",
};

/** A phrase folded to its sounds, ready to compare with another. */
export function soundOf(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      const t = normalizeSpeech(token);
      // A lone letter is read as its name, a numeral as its word: both
      // are the recognizer writing down something that WAS said aloud.
      const spoken = (t.length === 1 && LETTER_NAMES[t]) || DIGIT_WORDS[t] || t;
      return fold(spoken);
    })
    .join("");
}

/**
 * The best a set of heard transcripts scores against the target — by
 * letters or by sound, whichever is kinder. Letters are kept as a floor
 * so folding can only ever help.
 */
export function scoreSpanish(
  target: string,
  candidates: string[],
): { score: number; transcript: string } {
  const sounds = soundOf(target);
  let best = { score: -1, transcript: "" };
  for (const candidate of candidates) {
    if (!normalizeSpeech(candidate)) continue;
    const score = Math.max(
      scoreMatch(target, candidate),
      scoreMatch(sounds, soundOf(candidate)),
    );
    if (score > best.score) best = { score, transcript: candidate };
  }
  return best.score < 0 ? { score: 0, transcript: "" } : best;
}
