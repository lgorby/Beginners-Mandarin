// SSOT for the kid learning path: every word, lesson, and sentence, in
// every language the path teaches. Nothing else in the kid path defines
// a word. See the Global Constraints in
// docs/superpowers/plans/2026-08-20-kid-learning-path.md.
//
// Course content lives in lib/courses/{zh,es}.ts; this module stamps each
// course with its language and merges them. Word text is the key in
// WORDS — hanzi and Latin script can never collide, and a test guards
// uniqueness so a future language cannot silently shadow a word.
//
// lib/vocab.ts and lib/lessons.ts drive the grown-up section and are
// deliberately left alone.

import {
  surfaceForms as formsOf,
  type Agreement,
  type Agreeing,
} from "./agreement";
import { LANGUAGES, LANG_CODES, type LangCode } from "./languages";
import { zhCourse } from "./courses/zh";
import { esCourse } from "./courses/es";

/** A word as a course file writes it — the language is stamped on merge. */
export interface CourseWord {
  /** The word in its own script. Also the key in WORDS. */
  text: string;
  /** Unique ASCII slug. Sole source of the picture filename: /pics/{id}.svg */
  id: string;
  /**
   * CC-CEDICT numbered pinyin. Diacritics are derived, never stored.
   * Mandarin only — a Spanish word is already its own pronunciation.
   */
  pinyin?: string;
  en: string;
  /**
   * Where the picture comes from. Read only by scripts/fetch-pics.mjs;
   * the app never looks at it — it uses /pics/{id}.svg.
   * - openmoji: hex codepoint(s) of the source SVG in the openmoji package
   * - custom:   hand-authored, already committed to public/pics/
   * - copy:     duplicate of another word's committed picture, by id
   */
  art:
    | { from: "openmoji"; hex: string }
    | { from: "custom" }
    | { from: "copy"; of: string };
  /** Rendered if the SVG is missing, so a broken asset degrades. */
  emoji: string;
  /**
   * A noun's own gender and number, which the words around it must
   * match. Spanish only, and nouns only — see lib/agreement.ts for why
   * an inflected form is never its own word.
   */
  agreement?: Agreement;
  /**
   * The shapes this word takes when it agrees with a noun, keyed by
   * that noun's agreement. Articles and adjectives have it; nothing
   * else does. A key left out falls back to `text`.
   */
  forms?: Partial<Record<Agreement, string>>;
}

export interface Word extends CourseWord {
  lang: LangCode;
}

export interface Sentence {
  /** Refs into WORDS — never a flat string. This is what makes the ladder work. */
  words: string[];
  en: string;
}

/** A lesson as a course file writes it — the language is stamped on merge. */
export interface CourseLesson {
  id: string;
  /** English, shown to the parent on the star path — not to the child. */
  title: string;
  /** Word (by text ref) whose picture represents the lesson on the star path. */
  icon: string;
  /** Refs, introduced in this order. */
  newWords: string[];
  /** The sentence the ladder assembles. */
  build: Sentence;
  /**
   * English for each ladder prefix of `build` (lengths 2..N-1, in
   * order), shown when the child assembles it — "yo soy" put together
   * means "I am…". Authored, not derived: word glosses ("I / me" +
   * "to be") do not join into English. Required whenever `build` is
   * longer than two words; a test enforces the exact count.
   */
  ladderEn?: string[];
  /** Same shape, one word changed (or one word added, for 吗 and no). */
  swaps: Sentence[];
}

export interface KidLesson extends CourseLesson {
  lang: LangCode;
  /** The stage this lesson belongs to. Stamped on merge, never authored. */
  stageId: string;
}

/**
 * A band of the path, the unit the child graduates from. Stages exist
 * so a course can grow past the ten lessons one screen holds without
 * the map becoming a list nobody can see the end of: the star path
 * shows ONE stage at a time.
 *
 * A stage is presentation and pacing only. Lesson order — and therefore
 * everything derived from it, `wordsTaughtBefore` above all — is still
 * the flat sequence, read straight out of the stages in order. Nothing
 * in the step engine knows stages exist.
 *
 * Stages are deliberately not called "years" or given ages. A child
 * moves on by finishing, not by turning six.
 */
export interface CourseStage {
  id: string;
  /** English, shown to the grown-up on the stage header. */
  title: string;
  /** One line, in the child's terms, on what they can do by the end. */
  goal: string;
  /** Word (by text ref) whose picture represents the stage. */
  icon: string;
  /** Order is array position, exactly as with lessons. */
  lessons: CourseLesson[];
}

export interface KidStage extends Omit<CourseStage, "lessons"> {
  lang: LangCode;
  lessons: KidLesson[];
}

export interface Course {
  words: CourseWord[];
  stages: CourseStage[];
}

const COURSES: Record<LangCode, Course> = { zh: zhCourse, es: esCourse };

export const WORDS: Record<string, Word> = {};
const STAGES_BY_LANG = {} as Record<LangCode, KidStage[]>;
const LESSONS_BY_LANG = {} as Record<LangCode, KidLesson[]>;
for (const lang of LANG_CODES) {
  const course = COURSES[lang];
  for (const word of course.words) WORDS[word.text] = { ...word, lang };
  STAGES_BY_LANG[lang] = course.stages.map((stage) => ({
    ...stage,
    lang,
    lessons: stage.lessons.map((l) => ({ ...l, lang, stageId: stage.id })),
  }));
  // The flat path IS the stages laid end to end. Deriving it rather
  // than authoring it twice is what stops a lesson sitting in two
  // stages, or in none, and keeps every index-based helper below —
  // and the whole step engine — working exactly as before stages.
  LESSONS_BY_LANG[lang] = STAGES_BY_LANG[lang].flatMap((s) => s.lessons);
}

/** Every lesson in every language, for static params and generic tests. */
export const LESSONS: KidLesson[] = LANG_CODES.flatMap(
  (lang) => LESSONS_BY_LANG[lang]
);

/** Every stage in every language, for generic tests. */
export const STAGES: KidStage[] = LANG_CODES.flatMap(
  (lang) => STAGES_BY_LANG[lang]
);

export function lessonsFor(lang: LangCode): KidLesson[] {
  return LESSONS_BY_LANG[lang];
}

export function stagesFor(lang: LangCode): KidStage[] {
  return STAGES_BY_LANG[lang];
}

export function stageById(id: string): KidStage | undefined {
  return STAGES.find((s) => s.id === id);
}

/** The stage a lesson belongs to. Undefined only for an unknown lesson. */
export function stageOf(lessonId: string): KidStage | undefined {
  const lesson = lessonById(lessonId);
  return lesson && stageById(lesson.stageId);
}

/** A stage's position within ITS OWN language's path. -1 if unknown. */
export function stageIndex(id: string): number {
  const stage = stageById(id);
  if (!stage) return -1;
  return STAGES_BY_LANG[stage.lang].findIndex((s) => s.id === id);
}

export function getWord(text: string): Word {
  const word = WORDS[text];
  if (!word) throw new Error(`No word in any curriculum for "${text}"`);
  return word;
}

export function lessonById(id: string): KidLesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/**
 * The DRAWING a word shows, as opposed to the file it loads. An
 * `art: { from: "copy" }` word ships its own SVG under its own id, but
 * the picture on screen is the one it was copied from.
 *
 * This matters because the picture is what a MATCH asks about. Spanish
 * conjugates by person, so "como" and "comes" are the same action done
 * by different people — one drawing, correctly — and the pronoun tile
 * beside them is what says who. Offering both in one MATCH would be a
 * question with two right answers and no way to tell them apart.
 */
export function pictureOf(word: Word): string {
  return word.art.from === "copy" ? word.art.of : word.id;
}

/** Whether two words are drawn identically. See pictureOf. */
export function sharePicture(a: string, b: string): boolean {
  return pictureOf(getWord(a)) === pictureOf(getWord(b));
}

/** A lesson's position within ITS OWN language's path. -1 if unknown. */
export function lessonIndex(id: string): number {
  const lesson = lessonById(id);
  if (!lesson) return -1;
  return LESSONS_BY_LANG[lesson.lang].findIndex((l) => l.id === id);
}

/** Every word introduced strictly before the lesson at `index` in `lang`. */
export function wordsTaughtBefore(lang: LangCode, index: number): Set<string> {
  const known = new Set<string>();
  for (const lesson of LESSONS_BY_LANG[lang].slice(0, index)) {
    for (const text of lesson.newWords) known.add(text);
  }
  return known;
}

/**
 * How each word of a sentence is actually written, once Spanish
 * agreement has been applied (lib/agreement.ts). This is the ONE way a
 * ref becomes visible or audible text — everything that draws a tile,
 * speaks a sentence or scores an attempt goes through here, so the
 * child can never see one form and hear another.
 *
 * A word ref is still the identity; the form is only its shape in this
 * sentence. Never look a word up by what came out of this.
 */
export function surfaceForms(words: string[]): string[] {
  return formsOf(words.map((ref): Agreeing => getWord(ref)));
}

/** One slot's surface form — the same rule, for a caller with an index. */
export function surfaceAt(words: string[], index: number): string {
  return surfaceForms(words)[index];
}

/**
 * A sentence's word refs as one speakable, scoreable string, joined the
 * way the words' language joins (Mandarin runs together, Spanish takes
 * spaces). `question` applies the language's question wrap, if it has
 * one — the caller derives it from the sentence's English gloss ending
 * in "?", the SSOT for questionness.
 *
 * `forms` is the same escape hatch SentenceRow has, for the same
 * reason: when `words` is a SLICE of a longer sentence, resolving
 * agreement from the slice reads the wrong noun, or none at all. The
 * eye and the ear must be given the same shapes, so whatever drew the
 * tiles passes them here too.
 */
export function sentenceText(
  words: string[],
  opts?: { question?: boolean; forms?: string[] }
): string {
  const language = LANGUAGES[getWord(words[0]).lang];
  const text = (opts?.forms ?? surfaceForms(words)).join(language.joiner);
  return opts?.question && language.wrapQuestion
    ? language.wrapQuestion(text)
    : text;
}

/** The Language of a sentence's words (a sentence never mixes languages). */
export function languageOf(words: string[]) {
  return LANGUAGES[getWord(words[0]).lang];
}
