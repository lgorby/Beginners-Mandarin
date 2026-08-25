import { describe, expect, it } from "vitest";
import {
  LESSONS,
  STAGES,
  WORDS,
  getWord,
  lessonById,
  lessonIndex,
  lessonsFor,
  sentenceText,
  stageById,
  stageIndex,
  stageOf,
  pictureOf,
  sharePicture,
  stagesFor,
  surfaceAt,
  surfaceForms,
  wordsTaughtBefore,
} from "@/lib/curriculum";
import { agreementAt, inflects } from "@/lib/agreement";
import { LANG_CODES } from "@/lib/languages";

describe("WORDS", () => {
  it("keys every word by its own text", () => {
    for (const [key, word] of Object.entries(WORDS)) {
      expect(word.text).toBe(key);
    }
  });

  // The merge relies on this: hanzi and Latin script cannot collide, and
  // a future language must not silently shadow an existing word.
  it("never lets two courses share a word text", () => {
    const perCourse = LANG_CODES.map(
      (lang) => Object.values(WORDS).filter((w) => w.lang === lang).length
    );
    expect(perCourse.reduce((a, b) => a + b, 0)).toBe(
      Object.keys(WORDS).length
    );
  });

  it("gives every word a unique ascii id for its picture filename", () => {
    const ids = Object.values(WORDS).map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it("stores numbered pinyin on Mandarin words, never diacritics", () => {
    for (const word of Object.values(WORDS)) {
      if (word.lang === "zh") {
        expect(word.pinyin, word.text).toMatch(/^[a-zA-Z:1-5\s]+$/);
      } else {
        // A Spanish word is already its own pronunciation.
        expect(word.pinyin, word.text).toBeUndefined();
      }
    }
  });
});

describe("LESSONS", () => {
  it("covers every language and stamps each lesson with its own", () => {
    for (const lang of LANG_CODES) {
      const lessons = lessonsFor(lang);
      expect(lessons.length).toBeGreaterThan(0);
      for (const lesson of lessons) expect(lesson.lang).toBe(lang);
    }
    expect(LESSONS.length).toBe(
      LANG_CODES.reduce((n, lang) => n + lessonsFor(lang).length, 0)
    );
  });

  it("has globally unique lesson ids — progress storage relies on it", () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("introduces every new word from WORDS, in the lesson's own language", () => {
    for (const lesson of LESSONS) {
      for (const text of lesson.newWords) {
        expect(WORDS[text], `${lesson.id}: ${text}`).toBeDefined();
        expect(WORDS[text].lang, `${lesson.id}: ${text}`).toBe(lesson.lang);
      }
    }
  });

  it("shows a taught word of its own language as each lesson's icon", () => {
    for (const lesson of LESSONS) {
      expect(WORDS[lesson.icon], `${lesson.id}: ${lesson.icon}`).toBeDefined();
      expect(WORDS[lesson.icon].lang).toBe(lesson.lang);
    }
  });

  it("never teaches the same word twice within a language", () => {
    for (const lang of LANG_CODES) {
      const seen = new Set<string>();
      for (const lesson of lessonsFor(lang)) {
        for (const text of lesson.newWords) {
          expect(seen.has(text), `${lesson.id}: ${text}`).toBe(false);
          seen.add(text);
        }
      }
    }
  });

  // THE GUARDRAIL — the reason the schema uses refs instead of strings.
  it("never uses a word before it is taught", () => {
    for (const lang of LANG_CODES) {
      lessonsFor(lang).forEach((lesson, i) => {
        const known = wordsTaughtBefore(lang, i);
        for (const text of lesson.newWords) known.add(text);
        for (const sentence of [lesson.build, ...lesson.swaps]) {
          for (const text of sentence.words) {
            expect(
              known.has(text),
              `Lesson ${i + 1} (${lesson.id}) uses "${text}" before it is taught`
            ).toBe(true);
          }
        }
      });
    }
  });

  it("builds sentences of at least two words", () => {
    for (const lesson of LESSONS) {
      expect(lesson.build.words.length, lesson.id).toBeGreaterThanOrEqual(2);
    }
  });

  // The 🎉 reveal after a partial build reads from ladderEn — a missing
  // gloss would leave "yo soy" assembled and unexplained.
  it("glosses every ladder prefix of a longer build sentence", () => {
    for (const lesson of LESSONS) {
      expect((lesson.ladderEn ?? []).length, lesson.id).toBe(
        Math.max(0, lesson.build.words.length - 2)
      );
      for (const en of lesson.ladderEn ?? []) {
        expect(en, lesson.id).not.toBe("");
      }
    }
  });

  // Every swap must differ somewhere, or SWAP has no slot to blank.
  // Note it may differ in MORE than one place: lesson 6's 你喝茶吗
  // differs from 你喜欢猫吗 in two positions. buildSteps blanks the
  // FIRST difference, which is always a valid exercise.
  it("makes every swap differ from the sentence it is built from", () => {
    for (const lesson of LESSONS) {
      for (const swap of lesson.swaps) {
        const base = lesson.build.words;
        const firstDiff = swap.words.findIndex((text, i) => text !== base[i]);
        expect(
          firstDiff,
          `${lesson.id}: swap "${swap.en}" is identical to the build sentence`
        ).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("STAGES", () => {
  it("covers every language and stamps each stage with its own", () => {
    for (const lang of LANG_CODES) {
      const stages = stagesFor(lang);
      expect(stages.length).toBeGreaterThan(0);
      for (const stage of stages) {
        expect(stage.lang).toBe(lang);
        expect(stage.lessons.length, stage.id).toBeGreaterThan(0);
      }
    }
    expect(STAGES.length).toBe(
      LANG_CODES.reduce((n, lang) => n + stagesFor(lang).length, 0)
    );
  });

  it("has globally unique stage ids", () => {
    const ids = STAGES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // THE GUARDRAIL for stages: the flat path is the stages concatenated,
  // so lesson order — and everything derived from it, wordsTaughtBefore
  // above all — cannot drift from what the map shows.
  it("lays its stages end to end to make the flat path", () => {
    for (const lang of LANG_CODES) {
      expect(stagesFor(lang).flatMap((s) => s.lessons.map((l) => l.id))).toEqual(
        lessonsFor(lang).map((l) => l.id)
      );
    }
  });

  it("puts every lesson in exactly one stage, and stamps it", () => {
    for (const lesson of LESSONS) {
      const stage = stageOf(lesson.id);
      expect(stage, lesson.id).toBeDefined();
      expect(stage!.id).toBe(lesson.stageId);
      expect(stage!.lang).toBe(lesson.lang);
      expect(STAGES.filter((s) => s.lessons.some((l) => l.id === lesson.id))
        .length).toBe(1);
    }
  });

  it("shows a taught word of its own language as each stage's icon", () => {
    for (const stage of STAGES) {
      expect(WORDS[stage.icon], `${stage.id}: ${stage.icon}`).toBeDefined();
      expect(WORDS[stage.icon].lang).toBe(stage.lang);
    }
  });

  it("gives every stage a goal the grown-up can read", () => {
    for (const stage of STAGES) {
      expect(stage.title.length, stage.id).toBeGreaterThan(0);
      expect(stage.goal.length, stage.id).toBeGreaterThan(0);
    }
  });

  it("finds a stage's position within its own language", () => {
    for (const lang of LANG_CODES) {
      stagesFor(lang).forEach((stage, i) => {
        expect(stageIndex(stage.id)).toBe(i);
        expect(stageById(stage.id)).toBe(stage);
      });
    }
    expect(stageIndex("nope")).toBe(-1);
    expect(stageById("nope")).toBeUndefined();
    expect(stageOf("nope")).toBeUndefined();
  });
});

describe("sentenceText", () => {
  it("runs Mandarin words together", () => {
    expect(sentenceText(["我", "喝", "茶"])).toBe("我喝茶");
  });

  it("separates Spanish words with spaces", () => {
    expect(sentenceText(["yo", "bebo", "té"])).toBe("yo bebo té");
  });

  it("wraps a Spanish question in ¿…? so the TTS intonation rises", () => {
    expect(sentenceText(["tú", "quieres", "té"], { question: true })).toBe(
      "¿tú quieres té?"
    );
  });

  it("leaves a Mandarin question alone — 吗 already asks it", () => {
    expect(sentenceText(["你", "喝", "茶", "吗"], { question: true })).toBe(
      "你喝茶吗"
    );
  });
});

describe("agreement", () => {
  /** Every sentence the courses contain — builds and swaps alike. */
  const sentences = LESSONS.flatMap((l) => [l.build, ...l.swaps]);

  // THE GUARDRAIL. A word that inflects and finds no noun silently ships
  // its citation form, which is a wrong answer nobody sees. Authoring a
  // sentence that strands one must fail here, not in front of a child.
  it("gives every inflecting word a noun to agree with", () => {
    for (const sentence of sentences) {
      const words = sentence.words.map(getWord);
      words.forEach((word, i) => {
        if (!inflects(word)) return;
        expect(
          agreementAt(words, i),
          `${sentence.en}: "${word.text}" has no noun to agree with`
        ).toBeDefined();
      });
    }
  });

  it("only ever lets a noun carry an agreement", () => {
    for (const word of Object.values(WORDS)) {
      expect(
        word.agreement && word.forms,
        `${word.text} both carries an agreement and takes one`
      ).toBeFalsy();
    }
  });

  it("never lists a form identical to the citation form", () => {
    // A key that repeats `text` is dead weight, and the next person to
    // read it will assume the word really changes there.
    for (const word of Object.values(WORDS)) {
      for (const [key, form] of Object.entries(word.forms ?? {})) {
        expect(form, `${word.text}.${key}`).not.toBe(word.text);
      }
    }
  });

  it("writes the Spanish course's sentences out in agreement", () => {
    expect(surfaceForms(["un", "gato"])).toEqual(["un", "gato"]);
    expect(surfaceForms(["yo", "quiero", "manzanas", "pequeño"])).toEqual([
      "yo",
      "quiero",
      "manzanas",
      "pequeñas",
    ]);
    expect(surfaceAt(["yo", "quiero", "un", "gato", "grande"], 4)).toBe(
      "grande"
    );
  });

  it("speaks and scores the agreed form, not the ref", () => {
    expect(sentenceText(["yo", "quiero", "manzanas", "pequeño"])).toBe(
      "yo quiero manzanas pequeñas"
    );
  });

  // Stage 3 is where agreement stops being theoretical: every one of
  // these is authored with a masculine-looking ref and read out feminine
  // or plural. If the rule ever regresses, this is what says so.
  it("reads stage 3 out the way Spanish is actually spoken", () => {
    const said = (words: string[]) => sentenceText(words);
    expect(said(["yo", "quiero", "un", "flor", "pequeño"])).toBe(
      "yo quiero una flor pequeña"
    );
    expect(said(["yo", "quiero", "un", "hermana"])).toBe(
      "yo quiero una hermana"
    );
    expect(said(["yo", "quiero", "un", "flor", "rojo"])).toBe(
      "yo quiero una flor roja"
    );
    expect(said(["yo", "quiero", "tres", "flores", "verde"])).toBe(
      "yo quiero tres flores verdes"
    );
    // Unchanged where nothing moves — the masculine IS the citation form.
    expect(said(["yo", "quiero", "un", "gato", "rojo"])).toBe(
      "yo quiero un gato rojo"
    );
  });

  it("reads stage 4 out the same way", () => {
    const said = (words: string[]) => sentenceText(words);
    expect(said(["yo", "tengo", "un", "hermana"])).toBe("yo tengo una hermana");
    expect(said(["yo", "tengo", "tres", "flores", "rojo"])).toBe(
      "yo tengo tres flores rojas"
    );
    expect(said(["yo", "tengo", "cinco", "flores", "azul"])).toBe(
      "yo tengo cinco flores azules"
    );
  });

  it("wraps a Spanish question the child asks someone else", () => {
    // Spanish asks by intonation alone, so the TTS needs ¿…? to rise —
    // and stage 4 is the first stage that is mostly questions.
    expect(sentenceText(["tú", "comes", "arroz"], { question: true })).toBe(
      "¿tú comes arroz?"
    );
    expect(sentenceText(["dónde", "estás"], { question: true })).toBe(
      "¿dónde estás?"
    );
  });

  it("leaves Mandarin untouched — nothing there agrees with anything", () => {
    for (const word of Object.values(WORDS)) {
      if (word.lang !== "zh") continue;
      expect(word.forms, word.text).toBeUndefined();
      expect(word.agreement, word.text).toBeUndefined();
    }
    expect(surfaceForms(["我", "是", "学生"])).toEqual(["我", "是", "学生"]);
  });
});

describe("pictures", () => {
  it("follows a copy to the drawing actually shown", () => {
    // "comes" ships its own file but shows the drawing "como" uses.
    expect(pictureOf(getWord("comes"))).toBe("chi");
    expect(pictureOf(getWord("gato"))).toBe("gato");
  });

  it("knows which words are drawn identically", () => {
    expect(sharePicture("como", "comes")).toBe(true);
    expect(sharePicture("tengo", "tienes")).toBe(true);
    expect(sharePicture("estoy", "estás")).toBe(true);
    expect(sharePicture("gato", "perro")).toBe(false);
  });
});

describe("helpers", () => {
  it("looks a word up by its text in either language", () => {
    expect(getWord("猫").en).toBe("cat");
    expect(getWord("gato").en).toBe("cat");
    expect(getWord("gato").lang).toBe("es");
  });

  it("throws on an unknown word rather than returning undefined", () => {
    expect(() => getWord("龘")).toThrow();
  });

  it("finds a lesson's position within its own language", () => {
    expect(lessonIndex(lessonsFor("zh")[2].id)).toBe(2);
    expect(lessonIndex(lessonsFor("es")[2].id)).toBe(2);
    expect(lessonIndex("nope")).toBe(-1);
  });

  it("finds a lesson by id across languages", () => {
    expect(lessonById("i-drink")?.lang).toBe("zh");
    expect(lessonById("bebo")?.lang).toBe("es");
    expect(lessonById("nope")).toBeUndefined();
  });

  it("collects everything taught before a lesson, per language", () => {
    expect(wordsTaughtBefore("zh", 0).size).toBe(0);
    expect(wordsTaughtBefore("zh", 1)).toEqual(
      new Set(lessonsFor("zh")[0].newWords)
    );
    expect(wordsTaughtBefore("es", 1)).toEqual(
      new Set(lessonsFor("es")[0].newWords)
    );
  });
});
