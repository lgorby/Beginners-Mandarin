// Splits a Spanish word into syllables, from the rules rather than a
// word list — the courses keep growing, and a list would quietly stop
// covering them. Used to break a hard "Now you say it" target into
// pieces the child echoes one at a time (lib/sayPieces.ts).
//
// lib/spanishStress.ts's hand-authored QUIZ is the fixture: every word
// in it has to come back out of this splitter unchanged.

const STRONG = "aáeéoó";
/** Weak and unaccented — the only vowels that will share a nucleus. */
const WEAK = "iuü";
/** An accent on a weak vowel breaks the diphthong: "mú·si·ca", "dí·a". */
const WEAK_ACCENTED = "íú";

/**
 * Consonant pairs that never take a syllable break between them: a
 * consonant plus l or r, the three digraphs, and qu/gu — where the u is
 * a spelling device rather than a vowel (see silentU).
 */
const INSEPARABLE = new Set([
  "bl", "cl", "fl", "gl", "kl", "pl", "tl",
  "br", "cr", "dr", "fr", "gr", "kr", "pr", "tr",
  "ch", "ll", "rr",
  "qu", "gu",
]);

const isWeak = (c: string) => WEAK.includes(c);
const isVowel = (c: string) =>
  STRONG.includes(c) || WEAK.includes(c) || WEAK_ACCENTED.includes(c);

/**
 * The u of "que", "qui", "gue", "gui" is silent — it spells the hard
 * c/g sound and is not a syllable nucleus. "agua" and "pingüino" keep
 * theirs: a plain u before a or o, and ü, are both pronounced.
 */
function silentU(s: string, i: number): boolean {
  if (s[i] !== "u") return false;
  if (s[i - 1] === "q") return true;
  return s[i - 1] === "g" && /[eéií]/.test(s[i + 1] ?? "");
}

/** Where the break falls inside the consonant run between two nuclei. */
function breakAt(run: string): number {
  switch (run.length) {
    // 0: hiatus, the break is between the vowels. 1: the lone consonant
    // opens the next syllable ("ca·sa").
    case 0:
    case 1:
      return 0;
    case 2:
      return INSEPARABLE.has(run) ? 0 : 1;
    // "es·tro": the cluster travels with the vowel it opens, the rest
    // closes the syllable behind it.
    case 3:
      return INSEPARABLE.has(run.slice(1)) ? 1 : 2;
    default:
      return 2;
  }
}

/** A word split into syllables, accents and case intact. */
export function syllabify(word: string): string[] {
  const s = word.toLowerCase();
  const n = s.length;
  const nucleus = (i: number) => isVowel(s[i]) && !silentU(s, i);

  // 1. Gather vowels into nuclei. Two vowels share one only when at
  //    least one of them is an unaccented weak vowel: "cie·lo" and
  //    "ciu·dad", but "ma·es·tro" (two strong) and "dí·a" (accented weak).
  const nuclei: [number, number][] = [];
  for (let i = 0; i < n; ) {
    if (!nucleus(i)) {
      i++;
      continue;
    }
    const start = i++;
    while (i < n && nucleus(i) && (isWeak(s[i - 1]) || isWeak(s[i]))) i++;
    nuclei.push([start, i]);
  }
  if (nuclei.length < 2) return [word];

  // 2. Cut the consonant run between each pair of nuclei. Consonants
  //    before the first nucleus and after the last just ride along.
  const out: string[] = [];
  let prev = 0;
  for (let k = 0; k + 1 < nuclei.length; k++) {
    const from = nuclei[k][1];
    const cut = from + breakAt(s.slice(from, nuclei[k + 1][0]));
    out.push(word.slice(prev, cut));
    prev = cut;
  }
  out.push(word.slice(prev));
  return out;
}
