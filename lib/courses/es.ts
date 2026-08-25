// The American (Latin American) Spanish course for the kid path. Data
// only — lib/curriculum.ts stamps the language on and merges courses.
//
// Same pedagogy as the Mandarin course — pictured words laddering into
// spoken sentences, with multiplier lessons — but shaped by Spanish
// grammar. Verbs conjugate by person, so each verb is taught in the form
// the sentences actually use (bebo = "I drink"), and sentences never
// swap the subject out from under a conjugated verb. The question
// multiplier is "quieres": Spanish asks yes/no questions by intonation
// alone, so one word plus a rising voice turns anything into an offer.
//
// Type-only imports keep this file runtime-standalone, so
// scripts/fetch-pics.mjs can import it directly under Node.

import type { Course, CourseWord, Sentence } from "../curriculum";

const w = (
  text: string,
  id: string,
  en: string,
  emoji: string,
  art: CourseWord["art"],
  /** Agreement — a noun's own, or the shapes a word takes. See below. */
  grammar?: Pick<CourseWord, "agreement" | "forms">
): CourseWord => ({ text, id, en, emoji, art, ...grammar });

// Spanish makes articles and adjectives match their noun. An inflected
// form is NOT its own word — un and una share one meaning and one
// picture, so they are one entry with two shapes, resolved from the
// sentence by lib/agreement.ts. Read the header there before adding a
// noun or an adjective.
//
// Every noun carries an agreement, even where nothing agrees with it
// yet: the rule scans a sentence for the nearest noun, and a noun that
// forgot to say what it is gets stepped over silently.
const ms = { agreement: "ms" } as const; // masculine singular
const fs = { agreement: "fs" } as const; // feminine singular
const fp = { agreement: "fp" } as const; // feminine plural

const omj = (hex: string): CourseWord["art"] => ({ from: "openmoji", hex });
// Reuses a hand-authored Mandarin picture: the concept is identical and
// the drawing carries no language.
const copy = (of: string): CourseWord["art"] => ({ from: "copy", of });

const words: CourseWord[] = [
  // Lesson 1
  w("hola", "hola", "hello", "👋", omj("1F44B")),
  w("mamá", "mama", "Mom", "👩‍🍼", omj("1F469-200D-1F37C"), fs),
  w("papá", "papa", "Dad", "👨‍🍼", omj("1F468-200D-1F37C"), ms),
  // Lesson 2
  w("yo", "yo", "I / me", "🙋", copy("wo")),
  w("soy", "soy", "I am", "✅", omj("2705")),
  // Common gender (el/la estudiante). The course commits to the
  // masculine so that anything agreeing with it has one answer.
  w("estudiante", "estudiante", "student", "🎒", omj("1F392"), ms),
  // Lesson 3
  w("un", "un", "a / one", "1️⃣", omj("0031-FE0F-20E3"), {
    forms: { fs: "una", mp: "unos", fp: "unas" },
  }),
  w("gato", "gato", "cat", "🐱", omj("1F431"), ms),
  w("perro", "perro", "dog", "🐶", omj("1F436"), ms),
  // Lesson 4
  w("bebo", "bebo", "I drink", "🥤", omj("1F964")),
  // Feminine, despite taking "el" in the singular (el agua) — that
  // is a sound rule about the stressed a-, not a change of gender,
  // and anything describing it still agrees feminine.
  w("agua", "agua", "water", "💧", omj("1F4A7"), fs),
  w("té", "te", "tea", "🍵", omj("1F375"), ms),
  // Lesson 5
  w("como", "como", "I eat", "😋", copy("chi")),
  w("arroz", "arroz", "rice", "🍚", omj("1F35A"), ms),
  w("manzanas", "manzanas", "apples", "🍎", omj("1F34E"), fp),
  // Lesson 6
  w("quiero", "quiero", "I want", "🤲", omj("1F932")),
  w("quieres", "quieres", "do you want…?", "❔", copy("ma")),
  w("tú", "tu", "you", "👉", copy("ni")),
  // Lesson 7
  w("él", "el", "he", "👨", omj("1F468")),
  w("ella", "ella", "she", "👩", omj("1F469")),
  w("es", "es", "is", "🟰", omj("1F7F0")),
  w("maestro", "maestro", "teacher", "🧑‍🏫", omj("1F9D1-200D-1F3EB"), ms),
  // Lesson 8
  // Only the plural is listed: "grande" is already both genders in
  // the singular, and spelling an unchanged form out twice is two
  // more chances to write it wrong.
  w("grande", "grande", "big", "🐘", copy("da"), {
    forms: { mp: "grandes", fp: "grandes" },
  }),
  w("pequeño", "pequeno", "small", "🐭", copy("xiao"), {
    forms: { fs: "pequeña", mp: "pequeños", fp: "pequeñas" },
  }),
  // Lesson 9
  w("no", "no", "not / no", "❌", omj("274C")),
  // Lesson 10
  w("voy", "voy", "I go", "🚶", omj("1F6B6")),
  w("a la escuela", "a-la-escuela", "to school", "🏫", omj("1F3EB")),
  w("a casa", "a-casa", "home", "🏠", omj("1F3E0")),
  // Standalone phrases — taught whole, never entering the ladder.
  w("gracias", "gracias", "thank you", "🙏", omj("1F64F")),
  w("adiós", "adios", "goodbye", "👋", omj("1F44B")),

  // --- Stage 3 -------------------------------------------------------
  // Lesson 11 — counting. "One" is already taught: `un` IS one, so
  // teaching `uno` beside it would be a second word for the same idea
  // wearing the same keycap.
  w("dos", "dos", "two", "2️⃣", omj("0032-FE0F-20E3")),
  w("tres", "tres", "three", "3️⃣", omj("0033-FE0F-20E3")),
  // Lesson 12 — the first feminine noun the course leans on. Every
  // article and adjective around it changes, which is the lesson.
  w("flor", "flor", "flower", "🌸", omj("1F338"), fs),
  // Lesson 13 — a bunch, not one: its own meaning and its own picture,
  // which is what earns a plural noun a word of its own.
  w("flores", "flores", "flowers", "💐", omj("1F490"), fp),
  w("cuatro", "cuatro", "four", "4️⃣", omj("0034-FE0F-20E3")),
  w("cinco", "cinco", "five", "5️⃣", omj("0035-FE0F-20E3")),
  // Lesson 14 — the clearest -o/-a pair in the language, and two
  // genuinely different pictures, so these are two words and not two
  // shapes of one.
  w("hermano", "hermano", "brother", "👦", omj("1F466"), ms),
  w("hermana", "hermana", "sister", "👧", omj("1F467"), fs),
  // Lesson 15
  w("abuelo", "abuelo", "Grandpa", "👴", omj("1F474"), ms),
  w("abuela", "abuela", "Grandma", "👵", omj("1F475"), fs),
  w("bebé", "bebe", "baby", "👶", omj("1F476"), ms),
  // Lesson 16 — colours. rojo moves for both gender and number; azul
  // and verde only for number, so they list only their plural.
  w("rojo", "rojo", "red", "🔴", omj("1F534"), {
    forms: { fs: "roja", mp: "rojos", fp: "rojas" },
  }),
  w("azul", "azul", "blue", "🔵", omj("1F535"), {
    forms: { mp: "azules", fp: "azules" },
  }),
  w("verde", "verde", "green", "🟢", omj("1F7E2"), {
    forms: { mp: "verdes", fp: "verdes" },
  }),

  // --- Stage 4 -------------------------------------------------------
  // The tú-forms. Each SHARES the picture of its yo-form, and that is
  // right: "como" and "comes" are one action done by two people, and
  // the pronoun tile beside the verb is what says who. Sharing a
  // drawing is only a problem inside a MATCH, and lib/steps.ts drops
  // same-picture distractors so one can never be offered against its
  // own pair.
  w("comes", "comes", "you eat", "😋", copy("chi")),
  w("bebes", "bebes", "you drink", "🥤", copy("bebo")),
  w("vas", "vas", "you go", "🚶", copy("voy")),
  // Lesson 18 — feelings. estar, not ser: soy ✅ is what you ARE,
  // estoy 🎭 is how you are right now. The child never has to be told
  // that; the two pictures carry it.
  w("estoy", "estoy", "I am (right now)", "🎭", omj("1F3AD")),
  w("estás", "estas", "you are (right now)", "🎭", copy("estoy")),
  // Both are the same in the masculine and the feminine, which is
  // exactly why they are the first feelings taught: an adjective that
  // agreed here — cansado / cansada — would have to agree with the
  // SPEAKER, and a sentence does not contain its own speaker for
  // lib/agreement.ts to find.
  w("feliz", "feliz", "happy", "😃", omj("1F603")),
  w("triste", "triste", "sad", "😢", omj("1F622")),
  // Lesson 19
  w("dónde", "donde", "where?", "🔍", omj("1F50D")),
  w("está", "esta", "is (somewhere)", "📍", omj("1F4CD")),
  // Lesson 20 — 🤔 rather than a second question mark: quieres already
  // owns ❔, and two near-identical marks is a MATCH nobody can answer.
  w("qué", "que", "what?", "🤔", omj("1F914")),
  // Lesson 21
  w("tengo", "tengo", "I have", "📦", omj("1F4E6")),
  w("tienes", "tienes", "you have", "📦", copy("tengo")),
];

const s = (words: string[], en: string): Sentence => ({ words, en });

export const esCourse: Course = {
  words,
  /** Order is array position. There is deliberately no `number` field. */
  stages: [
    {
      id: "es-1",
      title: "Me and my things",
      goal: "Say hello, say who you are, and say what you eat and drink.",
      icon: "yo",
      lessons: [
        {
          id: "hola",
          title: "Hello",
          icon: "hola",
          newWords: ["hola", "mamá", "papá"],
          build: s(["hola", "mamá"], "Hello, Mom!"),
          swaps: [s(["hola", "papá"], "Hello, Dad!")],
        },
        {
          id: "yo-soy",
          title: "I am",
          icon: "estudiante",
          newWords: ["yo", "soy", "estudiante"],
          build: s(["yo", "soy", "estudiante"], "I am a student."),
          ladderEn: ["I am…"],
          // Pretend play: the child announces themselves as Mom.
          swaps: [s(["yo", "soy", "mamá"], "I am Mom!")],
        },
        {
          id: "un-gato",
          title: "A cat",
          icon: "gato",
          newWords: ["un", "gato", "perro"],
          build: s(["un", "gato"], "a cat"),
          swaps: [s(["un", "perro"], "a dog")],
        },
        {
          id: "bebo",
          title: "I drink",
          icon: "té",
          newWords: ["bebo", "agua", "té"],
          build: s(["yo", "bebo", "té"], "I drink tea."),
          ladderEn: ["I drink…"],
          swaps: [s(["yo", "bebo", "agua"], "I drink water.")],
        },
        {
          id: "como",
          title: "I eat",
          icon: "manzanas",
          newWords: ["como", "arroz", "manzanas"],
          build: s(["yo", "como", "arroz"], "I eat rice."),
          ladderEn: ["I eat…"],
          swaps: [s(["yo", "como", "manzanas"], "I eat apples.")],
        },
      ],
    },
    {
      id: "es-2",
      title: "Asking and answering",
      goal: "Offer things, talk about other people, and say no.",
      icon: "quieres",
      lessons: [
        {
          // Multiplier: quieres + rising intonation makes anything an offer.
          id: "quiero",
          title: "Do you want…?",
          icon: "quieres",
          newWords: ["quiero", "quieres", "tú"],
          build: s(["yo", "quiero", "té"], "I want tea."),
          ladderEn: ["I want…"],
          swaps: [
            s(["tú", "quieres", "té"], "Do you want tea?"),
            s(["yo", "quiero", "agua"], "I want water."),
          ],
        },
        {
          // Multiplier: él/ella + es swaps the subject on what's known.
          id: "el-y-ella",
          title: "He & she",
          icon: "ella",
          newWords: ["él", "ella", "es", "maestro"],
          build: s(["ella", "es", "estudiante"], "She is a student."),
          ladderEn: ["She is…"],
          swaps: [
            s(["él", "es", "estudiante"], "He is a student."),
            s(["él", "es", "maestro"], "He is a teacher."),
            s(["ella", "es", "mamá"], "She is Mom."),
          ],
        },
        {
          // From here on sentences lean on the whole path so far: lesson 8
          // wraps its two new words in lesson 6's quiero and lesson 3's
          // un gato, and its question swap folds in tú quieres.
          id: "grande",
          title: "Big & small",
          icon: "grande",
          newWords: ["grande", "pequeño"],
          // Spanish puts the adjective after the noun — the ladder teaches
          // that order by building it.
          build: s(["yo", "quiero", "un", "gato", "grande"], "I want a big cat."),
          ladderEn: ["I want…", "I want a…", "I want a cat…"],
          swaps: [
            s(["yo", "quiero", "un", "gato", "pequeño"], "I want a small cat."),
            s(["yo", "quiero", "un", "perro", "pequeño"], "I want a small dog."),
            s(["tú", "quieres", "un", "perro", "grande"], "Do you want a big dog?"),
            // The one sentence so far where the adjective has to move:
            // manzanas is feminine plural, so pequeño is written
            // "pequeñas". Nothing here says so — lib/agreement.ts
            // works it out from the noun.
            s(["yo", "quiero", "manzanas", "pequeño"], "I want small apples."),
          ],
        },
        {
          // Multiplier: negates everything already learned.
          id: "no",
          title: "Saying no",
          icon: "no",
          newWords: ["no"],
          build: s(["yo", "no", "como", "arroz"], "I don't eat rice."),
          ladderEn: ["I don't…", "I don't eat…"],
          swaps: [
            s(["yo", "no", "bebo", "té"], "I don't drink tea."),
            s(["yo", "no", "quiero", "agua"], "I don't want water."),
          ],
        },
        {
          id: "voy",
          title: "Going",
          icon: "a la escuela",
          newWords: ["voy", "a la escuela", "a casa"],
          build: s(["yo", "voy", "a la escuela"], "I go to school."),
          ladderEn: ["I go…"],
          swaps: [
            s(["yo", "voy", "a casa"], "I go home."),
            s(["yo", "no", "voy", "a la escuela"], "I don't go to school."),
            s(["yo", "no", "voy", "a casa"], "I don't go home."),
          ],
        },
      ],
    },
    {
      // Counting is free in Spanish in a way it is not in Mandarin: a
      // counted noun needs no measure word, so "tres gatos" is just the
      // number and the noun. The stage pairs it with the other two
      // things a child can point at — colour and family — and with the
      // grammar all three keep running into: gender.
      id: "es-3",
      title: "Counting, colours and family",
      goal: "Count to five, say what colour it is, and name your family.",
      icon: "tres",
      lessons: [
        {
          id: "dos-tres",
          title: "Two and three",
          icon: "dos",
          newWords: ["dos", "tres"],
          // Counted on manzanas, which is already plural and already
          // known — so the first counting lesson teaches counting and
          // nothing else.
          build: s(["yo", "quiero", "dos", "manzanas"], "I want two apples."),
          ladderEn: ["I want…", "I want two…"],
          swaps: [
            s(["yo", "quiero", "tres", "manzanas"], "I want three apples."),
            s(["yo", "como", "dos", "manzanas"], "I eat two apples."),
            s(
              ["tú", "quieres", "tres", "manzanas"],
              "Do you want three apples?"
            ),
          ],
        },
        {
          // Multiplier, and the one this stage rests on: a single new
          // word that changes the shape of every article and adjective
          // already learned. Taught the way 不 and no are — one word,
          // drilled everywhere.
          id: "una-flor",
          title: "Girl words",
          icon: "flor",
          newWords: ["flor"],
          // Written with the same refs as "un gato pequeño" and read
          // aloud as "una flor pequeña". Nothing here says so — the
          // noun's gender does, through lib/agreement.ts.
          build: s(
            ["yo", "quiero", "un", "flor", "pequeño"],
            "I want a small flower."
          ),
          ladderEn: ["I want…", "I want a…", "I want a flower…"],
          swaps: [
            // Same sentence, one noun swapped — so `un` and `pequeño`
            // both move back, and the lesson's SHAPE step falls out of
            // that on its own.
            s(["yo", "quiero", "un", "gato", "pequeño"], "I want a small cat."),
            s(["yo", "quiero", "un", "flor", "grande"], "I want a big flower."),
            s(["tú", "quieres", "un", "flor"], "Do you want a flower?"),
          ],
        },
        {
          id: "cuatro-cinco",
          title: "Four and five",
          icon: "cinco",
          newWords: ["cuatro", "cinco", "flores"],
          build: s(["yo", "quiero", "cuatro", "flores"], "I want four flowers."),
          ladderEn: ["I want…", "I want four…"],
          swaps: [
            s(["yo", "quiero", "cinco", "flores"], "I want five flowers."),
            s(["yo", "quiero", "cinco", "manzanas"], "I want five apples."),
            s(
              ["tú", "quieres", "cuatro", "flores"],
              "Do you want four flowers?"
            ),
          ],
        },
        {
          id: "hermanos",
          title: "Brother and sister",
          icon: "hermana",
          newWords: ["hermano", "hermana"],
          build: s(["yo", "quiero", "un", "hermano"], "I want a brother."),
          ladderEn: ["I want…", "I want a…"],
          swaps: [
            // The -o/-a pair doing its work: one letter on the noun, and
            // "un" becomes "una" with it.
            s(["yo", "quiero", "un", "hermana"], "I want a sister."),
            s(["yo", "no", "quiero", "un", "hermano"], "I don't want a brother."),
            s(["tú", "quieres", "un", "hermana"], "Do you want a sister?"),
          ],
        },
        {
          id: "abuelos",
          title: "Grandma and Grandpa",
          icon: "abuela",
          newWords: ["abuelo", "abuela", "bebé"],
          build: s(["ella", "es", "abuela"], "She is a grandma."),
          ladderEn: ["She is…"],
          swaps: [
            s(["él", "es", "abuelo"], "He is a grandpa."),
            s(["ella", "es", "mamá"], "She is Mom."),
            s(["yo", "quiero", "un", "bebé"], "I want a baby."),
          ],
        },
        {
          id: "colores",
          title: "Colours",
          icon: "rojo",
          newWords: ["rojo", "azul", "verde"],
          build: s(["yo", "quiero", "un", "gato", "rojo"], "I want a red cat."),
          ladderEn: ["I want…", "I want a…", "I want a cat…"],
          swaps: [
            s(["yo", "quiero", "un", "gato", "azul"], "I want a blue cat."),
            // Feminine: "una flor roja" — the article and the colour
            // both move, on one swapped noun.
            s(["yo", "quiero", "un", "flor", "rojo"], "I want a red flower."),
            // Plural: "tres flores verdes".
            s(
              ["yo", "quiero", "tres", "flores", "verde"],
              "I want three green flowers."
            ),
          ],
        },
      ],
    },
    {
      // Everything so far has been the child talking about themselves.
      // This stage is the other half of a conversation: the tú-forms of
      // the verbs they already know, two question words, and the verb
      // for how you feel. Nothing here is a new topic — it is the same
      // vocabulary turned around to face someone else.
      id: "es-4",
      title: "Talking to someone",
      goal: "Ask someone what they eat, where they are, how they feel and what they have.",
      icon: "qué",
      lessons: [
        {
          // Multiplier: every sentence the child can say about
          // themselves becomes a question they can ask.
          id: "tu-comes",
          title: "You eat, you drink",
          icon: "comes",
          newWords: ["comes", "bebes", "vas"],
          build: s(["tú", "comes", "arroz"], "Do you eat rice?"),
          ladderEn: ["Do you eat…?"],
          swaps: [
            s(["tú", "bebes", "agua"], "Do you drink water?"),
            s(["tú", "vas", "a la escuela"], "Do you go to school?"),
            // The contrast, side by side: same sentence, other person.
            s(["yo", "como", "arroz"], "I eat rice."),
          ],
        },
        {
          id: "estoy",
          title: "How I feel",
          icon: "feliz",
          newWords: ["estoy", "estás", "feliz", "triste"],
          build: s(["yo", "estoy", "feliz"], "I am happy."),
          ladderEn: ["I am…"],
          swaps: [
            s(["yo", "estoy", "triste"], "I am sad."),
            s(["tú", "estás", "feliz"], "Are you happy?"),
            s(["yo", "no", "estoy", "triste"], "I am not sad."),
          ],
        },
        {
          id: "donde",
          title: "Where is it?",
          icon: "dónde",
          newWords: ["dónde", "está"],
          build: s(["dónde", "está", "mamá"], "Where is Mom?"),
          ladderEn: ["Where is…?"],
          swaps: [
            s(["dónde", "está", "papá"], "Where is Dad?"),
            // Blanks está/estás — one letter, two people.
            s(["dónde", "estás"], "Where are you?"),
            s(["dónde", "está", "abuela"], "Where is Grandma?"),
          ],
        },
        {
          // Multiplier, taught the way no and flor are: one word,
          // drilled against everything already known.
          id: "que",
          title: "What?",
          icon: "qué",
          newWords: ["qué"],
          build: s(["qué", "quieres"], "What do you want?"),
          swaps: [
            s(["qué", "comes"], "What are you eating?"),
            s(["qué", "bebes"], "What are you drinking?"),
            s(["qué", "es"], "What is it?"),
          ],
        },
        {
          id: "tengo",
          title: "I have",
          icon: "tengo",
          newWords: ["tengo", "tienes"],
          build: s(["yo", "tengo", "un", "perro"], "I have a dog."),
          ladderEn: ["I have…", "I have a…"],
          swaps: [
            s(["tú", "tienes", "un", "perro"], "Do you have a dog?"),
            // "una hermana" — the article moves, so this earns a SHAPE.
            s(["yo", "tengo", "un", "hermana"], "I have a sister."),
            s(["yo", "no", "tengo", "un", "gato"], "I don't have a cat."),
          ],
        },
        {
          // No new words at all — on purpose. Everything in this lesson
          // has been taught, and the only thing it asks is that the
          // pieces go together: a number, a plural noun, a colour that
          // has to agree with it, and the person doing the having.
          id: "mezcla",
          title: "Putting it together",
          icon: "flores",
          newWords: [],
          // Read aloud "yo tengo tres flores rojas".
          build: s(
            ["yo", "tengo", "tres", "flores", "rojo"],
            "I have three red flowers."
          ),
          ladderEn: ["I have…", "I have three…", "I have three flowers…"],
          swaps: [
            s(
              ["tú", "tienes", "tres", "flores", "rojo"],
              "Do you have three red flowers?"
            ),
            s(
              ["yo", "tengo", "cinco", "flores", "azul"],
              "I have five blue flowers."
            ),
            // rojas → rojo on one swapped noun: the stage's SHAPE.
            s(["yo", "tengo", "un", "gato", "rojo"], "I have a red cat."),
            s(["qué", "tienes"], "What do you have?"),
          ],
        },
      ],
    },
  ],
};
