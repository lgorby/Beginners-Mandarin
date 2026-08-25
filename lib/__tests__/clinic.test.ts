import { describe, expect, it } from "vitest";
import { fill, headwordOf, variantsOf } from "@/lib/clinic/course";
import { UNITS, buildDrills, unitById, unitIndex, variantsIn } from "@/lib/clinic/drills";

const PHRASES = UNITS.flatMap((u) => u.phrases);
const DRILLS = UNITS.flatMap((u) => buildDrills(u.id));

describe("the CT course", () => {
  it("has units, and every one has phrases and a goal", () => {
    expect(UNITS.length).toBeGreaterThan(0);
    for (const unit of UNITS) {
      expect(unit.phrases.length, unit.id).toBeGreaterThan(0);
      expect(unit.title.length, unit.id).toBeGreaterThan(0);
      expect(unit.goal.length, unit.id).toBeGreaterThan(0);
    }
  });

  it("has globally unique unit and phrase ids", () => {
    const units = UNITS.map((u) => u.id);
    expect(new Set(units).size).toBe(units.length);
    const phrases = PHRASES.map((p) => p.id);
    expect(new Set(phrases).size).toBe(phrases.length);
  });

  // THE GUARDRAIL that caught the "Acuéstese" bug: a phrase declared
  // fillers but had no {} for them to go in, so every filler produced
  // the identical sentence and the slot was never actually used.
  it("gives every phrase with fillers a slot in BOTH languages", () => {
    for (const phrase of PHRASES) {
      if (!phrase.fills?.length) continue;
      expect(phrase.es, `${phrase.id} es`).toContain("{}");
      expect(phrase.en, `${phrase.id} en`).toContain("{}");
    }
  });

  it("never leaves a {} with nothing to fill it", () => {
    for (const phrase of PHRASES) {
      if (phrase.fills?.length) continue;
      expect(phrase.es, `${phrase.id} es`).not.toContain("{}");
      expect(phrase.en, `${phrase.id} en`).not.toContain("{}");
    }
  });

  it("produces one distinct sentence per filler", () => {
    for (const phrase of PHRASES) {
      const said = variantsOf(phrase).map((v) => v.es);
      expect(new Set(said).size, phrase.id).toBe(said.length);
      for (const v of variantsOf(phrase)) {
        expect(v.es, phrase.id).not.toContain("{}");
        expect(v.en, phrase.id).not.toContain("{}");
      }
    }
  });

  it("teaches usted, never tú", () => {
    // tú forms in what the LEARNER says would be the wrong register with
    // an adult patient — the single most common way to sound wrong.
    // Unicode-aware boundaries, not \b: JavaScript's \b is ASCII-only,
    // so /\btú/ happily matches the start of "túnel" — which is how
    // "no es un túnel cerrado" first failed this test.
    const banned =
      /(?<![\p{L}])(tú|tienes|eres|estás|puedes|quieres|te llamas|sientes|avísame|dime)(?![\p{L}])/iu;
    for (const phrase of PHRASES) {
      if (phrase.fromPatient) continue;
      for (const v of variantsOf(phrase)) {
        expect(banned.test(v.es), `${phrase.id}: ${v.es}`).toBe(false);
      }
    }
  });

  it("keeps asking for an interpreter as a first-class phrase", () => {
    // Not a footnote. If this ever stops being taught, the course is
    // implying its own Spanish is enough for consent. It is not.
    expect(PHRASES.some((p) => p.id === "interprete")).toBe(true);
  });

  it("marks the patient's own lines, and puts them in their own unit", () => {
    const patient = PHRASES.filter((p) => p.fromPatient);
    expect(patient.length).toBeGreaterThan(5);
    for (const p of patient) {
      expect(unitById("paciente")!.phrases, p.id).toContain(p);
    }
  });
});

describe("fill", () => {
  it("drops a slot with nothing to put in it, punctuation intact", () => {
    expect(fill("¿Tiene {}?", "dolor")).toBe("¿Tiene dolor?");
    expect(fill("¿Tiene {}?")).toBe("¿Tiene?");
    expect(fill("Buenos días.")).toBe("Buenos días.");
  });

  it("does not leave a space before the punctuation it closes", () => {
    expect(fill("Acuéstese {}, por favor.", "boca arriba")).toBe(
      "Acuéstese boca arriba, por favor."
    );
  });

  it("takes the first filler as the headword", () => {
    const alergia = PHRASES.find((p) => p.id === "alergia")!;
    expect(headwordOf(alergia).es).toBe("¿Tiene alergia a algún medicamento?");
  });
});

describe("buildDrills", () => {
  it("throws on an unknown unit rather than returning nothing", () => {
    expect(() => buildDrills("nope")).toThrow();
  });

  it("gives every unit drills, and the first unit no warm-up", () => {
    for (const unit of UNITS) {
      expect(buildDrills(unit.id).length, unit.id).toBeGreaterThan(0);
    }
    // Nothing has been taught yet, so there is nothing to bring back.
    expect(buildDrills(UNITS[0].id)[0].kind).toBe("HEAR");
  });

  it("opens every LATER unit by bringing an earlier one back", () => {
    for (const unit of UNITS.slice(1)) {
      expect(buildDrills(unit.id)[0].kind, unit.id).toBe("PICK");
    }
  });

  // THE GUARDRAIL that caught a one-option multiple choice: a phrase
  // with no sibling readings had nothing to be confused with, so the
  // question shipped with a single answer on screen.
  it("never asks a question with fewer than three answers", () => {
    for (const drill of DRILLS) {
      if (drill.kind !== "PICK" && drill.kind !== "SLOT") continue;
      expect(drill.choices.length, drill.es).toBe(3);
      expect(new Set(drill.choices).size, drill.es).toBe(3);
    }
  });

  it("always puts the right answer among the choices", () => {
    for (const drill of DRILLS) {
      if (drill.kind === "PICK") expect(drill.choices).toContain(drill.en);
      if (drill.kind === "SLOT") expect(drill.choices).toContain(drill.answer);
    }
  });

  it("does not park the answer in the same slot every time", () => {
    // "Always tap the first one" is a strategy that beats the course.
    const at = DRILLS.flatMap((d) =>
      d.kind === "PICK"
        ? [d.choices.indexOf(d.en)]
        : d.kind === "SLOT"
          ? [d.choices.indexOf(d.answer)]
          : []
    );
    expect(new Set(at).size).toBeGreaterThan(1);
  });

  it("never asks the learner to SAY or RECALL the patient's own line", () => {
    const patientSays = new Set(
      PHRASES.filter((p) => p.fromPatient).flatMap((p) =>
        variantsOf(p).map((v) => v.es)
      )
    );
    for (const drill of DRILLS) {
      if (drill.kind !== "SAY" && drill.kind !== "RECALL") continue;
      expect(patientSays.has(drill.es), drill.es).toBe(false);
    }
  });

  it("never blanks a slot that has no sentence around it", () => {
    // "Choose what goes in _____" is a question about nothing.
    for (const drill of DRILLS) {
      if (drill.kind !== "SLOT") continue;
      expect(drill.frame.replace("_____", "").trim().length).toBeGreaterThan(0);
    }
  });

  it("ends a unit on production from English alone", () => {
    for (const unit of UNITS) {
      const last = buildDrills(unit.id).slice(-1)[0];
      const producible = variantsIn(unit).some((v) => !v.fromPatient);
      // Except the comprehension-only unit, which has nothing to produce.
      expect(last.kind, unit.id).toBe(producible ? "RECALL" : "PICK");
    }
  });

  it("says every drill's Spanish somewhere in the course", () => {
    const known = new Set(
      PHRASES.flatMap((p) => variantsOf(p).map((v) => v.es))
    );
    for (const drill of DRILLS) {
      expect(known.has(drill.es), drill.es).toBe(true);
    }
  });

  it("is deterministic — the same unit builds the same drills twice", () => {
    for (const unit of UNITS) {
      expect(buildDrills(unit.id)).toEqual(buildDrills(unit.id));
    }
  });

  it("finds a unit by id and by position", () => {
    UNITS.forEach((u, i) => {
      expect(unitIndex(u.id)).toBe(i);
      expect(unitById(u.id)).toBe(u);
    });
    expect(unitIndex("nope")).toBe(-1);
    expect(unitById("nope")).toBeUndefined();
  });
});
