// The languages the kid path can teach. SSOT for everything that varies
// by language EXCEPT the course content itself (lib/courses/*) — speech
// tags, how word tiles join into a sentence, and chooser labels.
//
// Adding a language means: an entry here, a course in lib/courses/, and
// pictures. Nothing in the step engine or the components changes.

export type LangCode = "zh" | "es";

export interface Language {
  code: LangCode;
  /** English name, shown to the grown-up. */
  name: string;
  /** The language's own name, shown on the chooser. */
  nativeName: string;
  flag: string;
  /** BCP-47 tag for text-to-speech and the html lang attribute. */
  speechLang: string;
  /** BCP-47 tag the speech recognizer listens in. */
  recognitionLang: string;
  /** What separates word tiles when a sentence is spoken or scored. */
  joiner: string;
  /**
   * How many syllables a "Now you say it" target must reach before it
   * is broken into pieces to echo first (lib/sayPieces.ts). Mandarin is
   * 2: every syllable is an unfamiliar sound carrying a tone, and 学生
   * defeats a beginner as surely as a whole sentence does. Spanish is
   * 3: it is spelled the way it sounds and the child already reads
   * English, so "gato" is one look — but "estudiante" is not.
   */
  sayLadderFrom: number;
  /**
   * Wraps a spoken sentence that asks a question. Spanish marks a
   * question by intonation alone, so the TTS needs ¿…? to rise;
   * Mandarin's question is the word 吗 and needs nothing.
   */
  wrapQuestion?: (s: string) => string;
  /**
   * The Windows voice pack that provides this language's TTS voice,
   * named in the missing-voice notice so a parent knows what to install.
   */
  voicePack?: string;
  /**
   * Voice tags to try best-first when picking a TTS voice, after
   * speechLang itself — the regions that sound like this course.
   */
  preferredVoices?: string[];
  /**
   * Voice tags that teach the WRONG sounds for this course. Ranked
   * last when picking a voice, and warned about in settings when one
   * is all the system has. es-ES is Castilian: "gracias" comes out
   * "grathias", which is not the American Spanish being taught.
   */
  wrongVarietyVoices?: string[];
  /**
   * This language's grown-up section — where the floating Voice picker
   * actually lives (bottom-right on those pages, never on the kid path).
   * ParentSettings links here so the wrong-variety warning it shows
   * points somewhere a parent can reach, instead of naming a control
   * only the Mandarin section has a link to.
   */
  grownUpsPath: string;
  /**
   * Label for the link to grownUpsPath from the kid-path settings sheet.
   * Must hold for every language it's shown to — no naming a feature
   * (like Mandarin's writing practice) the other course doesn't have.
   */
  grownUpsLabel: string;
}

export const LANGUAGES: Record<LangCode, Language> = {
  zh: {
    code: "zh",
    name: "Mandarin",
    nativeName: "中文",
    flag: "🇨🇳",
    speechLang: "zh-CN",
    recognitionLang: "zh-CN",
    joiner: "",
    sayLadderFrom: 2,
    voicePack: "Chinese (Simplified, China)",
    grownUpsPath: "/mandarin-grown-ups",
    grownUpsLabel: "Tones, dictionary, writing & more →",
  },
  es: {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    flag: "🇲🇽",
    // American (Latin American) Spanish voices and recognition.
    speechLang: "es-MX",
    recognitionLang: "es-MX",
    joiner: " ",
    sayLadderFrom: 3,
    wrapQuestion: (s) => `¿${s}?`,
    voicePack: "Spanish (Mexico)",
    // Any Latin American voice beats a European one; es-US and es-419
    // ("Latin America" as a region tag) are the common installed ones.
    preferredVoices: ["es-US", "es-419"],
    wrongVarietyVoices: ["es-ES"],
    grownUpsPath: "/spanish-grown-ups",
    grownUpsLabel: "Dictionary, practice & more →",
  },
};

export const LANG_CODES = Object.keys(LANGUAGES) as LangCode[];

export function isLangCode(v: unknown): v is LangCode {
  return typeof v === "string" && v in LANGUAGES;
}
