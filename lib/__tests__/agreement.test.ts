import { describe, expect, it } from "vitest";
import {
  agreementAt,
  inflects,
  surfaceForm,
  surfaceForms,
  type Agreeing,
} from "@/lib/agreement";

// Invented words, so the rule is tested rather than the Spanish course.
const article: Agreeing = {
  text: "un",
  forms: { fs: "una", mp: "unos", fp: "unas" },
};
const adjective: Agreeing = {
  text: "pequeño",
  forms: { fs: "pequeña", mp: "pequeños", fp: "pequeñas" },
};
/** Lists only its plural — the two singulars are both "grande". */
const invariant: Agreeing = {
  text: "grande",
  forms: { mp: "grandes", fp: "grandes" },
};
const verb: Agreeing = { text: "quiero" };
const catM: Agreeing = { text: "gato", agreement: "ms" };
const appleF: Agreeing = { text: "manzana", agreement: "fs" };
const applesF: Agreeing = { text: "manzanas", agreement: "fp" };

describe("agreementAt", () => {
  it("takes the nearest noun to the RIGHT — an article precedes its noun", () => {
    expect(agreementAt([article, catM], 0)).toBe("ms");
    expect(agreementAt([article, appleF], 0)).toBe("fs");
  });

  it("falls back to the left — an adjective follows its noun", () => {
    expect(agreementAt([catM, adjective], 1)).toBe("ms");
    expect(agreementAt([applesF, adjective], 1)).toBe("fp");
  });

  it("prefers the right even when a noun also sits to the left", () => {
    // "quiero un gato" inside a longer sentence: `un` must look at the
    // cat it introduces, not at whatever came before.
    expect(agreementAt([appleF, verb, article, catM], 2)).toBe("ms");
  });

  it("steps over words that carry nothing", () => {
    expect(agreementAt([article, verb, verb, appleF], 0)).toBe("fs");
    expect(agreementAt([applesF, verb, verb, adjective], 3)).toBe("fp");
  });

  it("is undefined when the sentence holds no noun at all", () => {
    expect(agreementAt([verb, adjective], 1)).toBeUndefined();
  });
});

describe("surfaceForm", () => {
  it("leaves a word with no forms exactly as it is", () => {
    expect(surfaceForm([verb, catM], 0)).toBe("quiero");
    expect(surfaceForm([verb, catM], 1)).toBe("gato");
  });

  it("writes the article and the adjective to match the noun", () => {
    expect(surfaceForms([article, catM, adjective])).toEqual([
      "un",
      "gato",
      "pequeño",
    ]);
    expect(surfaceForms([article, appleF, adjective])).toEqual([
      "una",
      "manzana",
      "pequeña",
    ]);
    expect(surfaceForms([verb, applesF, adjective])).toEqual([
      "quiero",
      "manzanas",
      "pequeñas",
    ]);
  });

  it("falls back to the citation form for an unlisted key", () => {
    // "grande" lists no singular, on purpose — both singulars are it.
    expect(surfaceForm([catM, invariant], 1)).toBe("grande");
    expect(surfaceForm([appleF, invariant], 1)).toBe("grande");
    expect(surfaceForm([applesF, invariant], 1)).toBe("grandes");
  });

  it("falls back to the citation form when nothing agrees", () => {
    expect(surfaceForm([verb, adjective], 1)).toBe("pequeño");
  });

  it("lets one word appear twice in a sentence at two shapes", () => {
    // "un gato y una manzana" — the same word, two slots, two forms.
    const y: Agreeing = { text: "y" };
    expect(
      surfaceForms([article, catM, y, article, appleF])
    ).toEqual(["un", "gato", "y", "una", "manzana"]);
  });
});

describe("inflects", () => {
  it("is true only for a word that has shapes to choose between", () => {
    expect(inflects(article)).toBe(true);
    expect(inflects(adjective)).toBe(true);
    expect(inflects(catM)).toBe(false);
    expect(inflects(verb)).toBe(false);
  });
});
