// SSOT for the clinical Spanish path — the phrases a healthcare worker
// says to a patient, and the ones they have to understand coming back.
//
// This is NOT the kid curriculum and deliberately does not reuse it.
// Two things are different all the way down:
//
//  1. REGISTER. The kid course teaches `tú` and asks questions by
//     intonation. Clinical Spanish is `usted` throughout, and leans on
//     usted commands the kid path never touches — respire, sostenga,
//     avíseme, acuéstese, no se mueva.
//  2. THE UNIT. A child builds a sentence out of pictured words. An
//     adult learns a phrase whole — nobody assembles "sostenga la
//     respiración" from tiles — so there are no pictures here and
//     nothing to ladder.
//
// What IS shared is the pedagogy, because it is the part that works:
// nothing is learned as a flat list. A PHRASE is a frame with at most
// one slot, and the slot takes several FILLERS, so "¿Tiene alergia __?"
// is one thing to learn and five things to say. Frames come back in
// later units with new fillers, and lib/clinic/drills.ts brings earlier
// units round again at growing intervals.
//
// THE BOUNDARY. This teaches rapport, simple instructions and the
// replies a patient gives. It is not a tool for consent, history-taking
// or anything where a misunderstanding changes care — those need a
// qualified interpreter, and asking for one is taught here as a
// first-class phrase rather than a footnote.

/** A word or phrase that fills a frame's slot. */
export interface Filler {
  /**
   * The Spanish, carrying any preposition it needs — "al yodo", not
   * "yodo". Spanish contracts a + el into al, and a frame that had to
   * work that out would be a grammar engine nobody needs: the fillers
   * simply arrive ready to drop in.
   */
  es: string;
  /** The English, likewise carrying its preposition. */
  en: string;
}

export interface Phrase {
  id: string;
  /**
   * The Spanish. `{}` marks the slot, if it has one. A phrase with no
   * `{}` is said one way and taught whole.
   */
  es: string;
  /** The English, with `{}` in the matching place. */
  en: string;
  /**
   * What can go in the slot, in teaching order. The first is the one
   * introduced with the frame itself; the rest are what make it worth
   * having a frame at all.
   */
  fills?: Filler[];
  /**
   * Anything the learner would otherwise get wrong: a regional variant,
   * a gender trap, or why the phrase is worded the way it is. Shown on
   * the card, never spoken.
   */
  note?: string;
  /**
   * The patient says this, not you. Comprehension only — these are
   * never drilled as things to produce.
   */
  fromPatient?: boolean;
}

export interface Unit {
  id: string;
  /** English, and the moment in the encounter this covers. */
  title: string;
  /** One line on what you can do by the end of it. */
  goal: string;
  icon: string;
  phrases: Phrase[];
}

/** Frame + filler as one sentence. `{}` with nothing to put in it is dropped. */
export function fill(template: string, filler?: string): string {
  if (!template.includes("{}")) return template;
  return template.replace("{}", filler ?? "").replace(/\s+([?.,!])/g, "$1").trim();
}

/** Every way a phrase can be said: one per filler, or just itself. */
export function variantsOf(phrase: Phrase): { es: string; en: string }[] {
  if (!phrase.fills?.length) {
    return [{ es: fill(phrase.es), en: fill(phrase.en) }];
  }
  return phrase.fills.map((f) => ({
    es: fill(phrase.es, f.es),
    en: fill(phrase.en, f.en),
  }));
}

/** The phrase as first taught: the frame with its first filler in place. */
export function headwordOf(phrase: Phrase): { es: string; en: string } {
  return variantsOf(phrase)[0];
}
