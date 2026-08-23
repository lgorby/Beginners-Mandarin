import { describe, expect, it } from "vitest";
import { syllabify } from "@/lib/spanishSyllables";
import { QUIZ, wordOf } from "@/lib/spanishStress";
import { esCourse } from "@/lib/courses/es";

describe("syllabify", () => {
  it("reproduces the hand-authored stress quiz", () => {
    // The quiz's syllables were written by hand for the grown-up
    // section long before this splitter existed — so they are an
    // independent answer key, not a restatement of the rules below.
    for (const q of QUIZ) expect(syllabify(wordOf(q)), wordOf(q)).toEqual(q.syllables);
  });

  it("keeps a diphthong together and splits a hiatus", () => {
    expect(syllabify("ciudad")).toEqual(["ciu", "dad"]);
    expect(syllabify("gracias")).toEqual(["gra", "cias"]);
    expect(syllabify("maestro")).toEqual(["ma", "es", "tro"]);
    // An accent on the weak vowel breaks the pair.
    expect(syllabify("día")).toEqual(["dí", "a"]);
    expect(syllabify("adiós")).toEqual(["a", "diós"]);
  });

  it("never splits a digraph or a consonant + l/r cluster", () => {
    expect(syllabify("arroz")).toEqual(["a", "rroz"]);
    expect(syllabify("ella")).toEqual(["e", "lla"]);
    expect(syllabify("mochila")).toEqual(["mo", "chi", "la"]);
    expect(syllabify("hablar")).toEqual(["ha", "blar"]);
  });

  it("treats the u of que/qui/gue/gui as spelling, not a vowel", () => {
    expect(syllabify("pequeño")).toEqual(["pe", "que", "ño"]);
    expect(syllabify("quiero")).toEqual(["quie", "ro"]);
    expect(syllabify("guitarra")).toEqual(["gui", "ta", "rra"]);
    // ...but a pronounced u still is one.
    expect(syllabify("agua")).toEqual(["a", "gua"]);
    expect(syllabify("pingüino")).toEqual(["pin", "güi", "no"]);
  });

  it("leaves a one-syllable word whole", () => {
    for (const word of ["yo", "soy", "un", "té", "no", "voy", "tú", "él"])
      expect(syllabify(word), word).toEqual([word]);
  });

  it("splits every word in the Spanish course into non-empty pieces", () => {
    for (const word of esCourse.words) {
      for (const token of word.text.split(/\s+/)) {
        const parts = syllabify(token);
        expect(parts.join(""), token).toBe(token);
        for (const p of parts) expect(p.length, token).toBeGreaterThan(0);
      }
    }
  });
});
