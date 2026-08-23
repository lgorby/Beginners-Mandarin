import { describe, expect, it } from "vitest";
import { scoreSpanish, soundOf } from "@/lib/spanishSounds";
import { esCourse } from "@/lib/courses/es";

const score = (target: string, heard: string) =>
  scoreSpanish(target, [heard]).score;

describe("soundOf", () => {
  it("reads a lone letter as its Spanish name", () => {
    // The recognizer's favourite way to write a one-syllable word.
    expect(soundOf("T")).toBe("te");
    expect(soundOf("d")).toBe("de");
    expect(soundOf("q")).toBe("ku");
  });

  it("drops the silent h", () => {
    expect(soundOf("the")).toBe("te");
    expect(soundOf("hola")).toBe("ola");
  });

  it("folds the spellings that share one sound", () => {
    expect(soundOf("que")).toBe(soundOf("ke"));
    expect(soundOf("gracias")).toBe(soundOf("grasias"));
    expect(soundOf("vaca")).toBe(soundOf("baca"));
    expect(soundOf("arroz")).toBe(soundOf("aros"));
    expect(soundOf("llama")).toBe(soundOf("yama"));
    expect(soundOf("gente")).toBe(soundOf("jente"));
  });

  it("keeps the hard g of gue/gui", () => {
    expect(soundOf("guitarra")).toBe("gitara");
    expect(soundOf("guitarra")).not.toBe(soundOf("jitarra"));
  });

  it("treats y as a vowel except before one", () => {
    expect(soundOf("soy")).toBe("soi");
    expect(soundOf("yo")).toBe("yo");
  });
});

describe("scoreSpanish", () => {
  it("gives a correct té full marks however it was written down", () => {
    // Every one of these is the child saying "té" correctly; only the
    // first two used to score at all.
    for (const heard of ["té", "te", "the", "T", "tea"])
      expect(score("té", heard), heard).toBe(100);
  });

  it("still does not accept a different word", () => {
    for (const heard of ["de", "se", "que", "y", "mesa"])
      expect(score("té", heard), heard).toBeLessThan(90);
  });

  it("forgives the spellings a beginner cannot control", () => {
    expect(score("gracias", "grasias")).toBe(100);
    expect(score("arroz", "arros")).toBe(100);
    expect(score("hola", "ola")).toBe(100);
    expect(score("perro", "pero")).toBe(100);
    expect(score("voy", "boi")).toBe(100);
  });

  it("never scores below the plain letter match", () => {
    // Folding is a floor-raiser, never a trap.
    for (const word of esCourse.words) {
      expect(score(word.text, word.text), word.text).toBe(100);
    }
  });

  it("picks the best candidate and reports which it was", () => {
    const r = scoreSpanish("té", ["mesa", "the"]);
    expect(r.score).toBe(100);
    expect(r.transcript).toBe("the");
  });

  it("reads a numeral as the number word that was actually said", () => {
    // Recognizers write numbers as digits, so a correct "un" comes back
    // as "1" and used to match none of its letters.
    expect(score("un", "1")).toBe(100);
    expect(score("dos", "2")).toBe(100);
  });

  it("does not let a numeral stand in for a word it does not sound like", () => {
    // The reason té was unpassable on the reporting machine.
    expect(score("té", "6")).toBeLessThan(90);
    expect(score("gato", "8")).toBeLessThan(90);
  });

  it("survives an empty or silent result", () => {
    expect(scoreSpanish("té", [])).toEqual({ score: 0, transcript: "" });
    expect(scoreSpanish("té", ["", "  "])).toEqual({
      score: 0,
      transcript: "",
    });
  });
});
