import { describe, expect, it } from "vitest";
import { sayPieces, syllableCount } from "@/lib/sayPieces";
import { LESSONS, getWord, languageOf, sentenceText } from "@/lib/curriculum";
import { buildSteps } from "@/lib/steps";

const texts = (words: string[]) => sayPieces(words).map((p) => p.text);

describe("sayPieces", () => {
  it("leaves a target the child can already manage in one go", () => {
    // One Mandarin syllable, and a Spanish word spelled the way it sounds.
    expect(sayPieces(["我"])).toEqual([]);
    expect(sayPieces(["好"])).toEqual([]);
    expect(sayPieces(["hola"])).toEqual([]);
    expect(sayPieces(["gato"])).toEqual([]);
    expect(sayPieces(["té"])).toEqual([]);
  });

  it("breaks a Mandarin word at its characters", () => {
    expect(texts(["学生"])).toEqual(["学", "生"]);
    expect(texts(["喜欢"])).toEqual(["喜", "欢"]);
    expect(texts(["学校"])).toEqual(["学", "校"]);
  });

  it("carries each character's own pinyin, aligned", () => {
    expect(sayPieces(["学生"]).map((p) => p.pinyin)).toEqual([
      "xue2",
      "sheng5",
    ]);
  });

  it("breaks a long Spanish word at its syllables", () => {
    expect(texts(["estudiante"])).toEqual(["estu", "dian", "te"]);
    expect(texts(["manzanas"])).toEqual(["man", "za", "nas"]);
    expect(texts(["pequeño"])).toEqual(["pe", "que", "ño"]);
    // A ref that is several words breaks at its spaces first.
    expect(texts(["a la escuela"])).toEqual(["a", "la", "escuela"]);
  });

  it("breaks a sentence at its own word tiles", () => {
    expect(texts(["我", "是", "学生"])).toEqual(["我", "是", "学生"]);
    expect(texts(["hola", "mamá"])).toEqual(["hola", "mamá"]);
  });

  it("chunks a long sentence rather than asking for every word", () => {
    expect(texts(["你", "喜欢", "大", "狗", "吗"])).toEqual([
      "你喜欢",
      "大狗",
      "吗",
    ]);
    expect(texts(["yo", "quiero", "un", "gato", "grande"])).toEqual([
      "yo quiero",
      "un gato",
      "grande",
    ]);
  });

  it("keeps the tiles for a piece made of whole words, and drops them otherwise", () => {
    expect(sayPieces(["我", "是", "学生"])[2].words).toEqual(["学生"]);
    expect(sayPieces(["yo", "quiero", "un", "gato", "grande"])[1].words).toEqual(
      ["un", "gato"],
    );
    // A bare character is not a word the course teaches — no tile, no gloss.
    expect(sayPieces(["学生"])[0].words).toBeUndefined();
    expect(sayPieces(["学生"])[0].en).toBeUndefined();
  });

  it("glosses a piece only when it is exactly one taught word", () => {
    const pieces = sayPieces(["我", "是", "学生"]);
    expect(pieces[0].en).toBe(getWord("我").en);
    expect(sayPieces(["你", "喜欢", "大", "狗", "吗"])[0].en).toBeUndefined();
  });

  it("never asks for more than three pieces, and every piece is shorter than the whole", () => {
    for (const lesson of LESSONS) {
      for (const step of buildSteps(lesson.id)) {
        if (step.kind !== "SAY") continue;
        const pieces = sayPieces(step.words);
        expect(pieces.length, `${lesson.id}`).toBeLessThanOrEqual(3);
        const whole = sentenceText(step.words);
        for (const piece of pieces) {
          expect(piece.text.length, `${lesson.id}: ${piece.text}`).toBeLessThan(
            whole.length,
          );
          expect(piece.text.trim(), lesson.id).not.toBe("");
        }
      }
    }
  });

  it("reassembles into exactly the target it came from", () => {
    for (const lesson of LESSONS) {
      for (const step of buildSteps(lesson.id)) {
        if (step.kind !== "SAY") continue;
        const pieces = sayPieces(step.words);
        if (pieces.length === 0) continue;
        const joiner = languageOf(step.words).joiner;
        const rejoined = pieces.map((p) => p.text).join(joiner);
        // Spanish syllables inside one word rejoin without the space
        // the sentence joiner would add, so compare with spaces folded.
        const fold = (s: string) => s.replace(/\s+/g, "");
        expect(fold(rejoined), lesson.id).toBe(fold(sentenceText(step.words)));
      }
    }
  });

  it("ladders every SAY target a beginner cannot say in one breath", () => {
    // Nothing over two syllables should reach the child unbroken.
    for (const lesson of LESSONS) {
      for (const step of buildSteps(lesson.id)) {
        if (step.kind !== "SAY") continue;
        if (syllableCount(step.words) <= 2) continue;
        expect(
          sayPieces(step.words).length,
          `${lesson.id}: ${step.words.join("")}`,
        ).toBeGreaterThan(1);
      }
    }
  });
});

describe("syllableCount", () => {
  it("counts a Mandarin target by its pinyin, not its characters", () => {
    expect(syllableCount(["学生"])).toBe(2);
    expect(syllableCount(["我", "是", "学生"])).toBe(4);
  });

  it("counts a Spanish target by its syllables", () => {
    expect(syllableCount(["estudiante"])).toBe(4);
    expect(syllableCount(["a la escuela"])).toBe(5);
    expect(syllableCount(["yo", "voy", "a la escuela"])).toBe(7);
  });
});
