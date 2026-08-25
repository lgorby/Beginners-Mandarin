# Where this project is

**Last updated:** 2026-08-24
**Branch:** `voices-and-timing` — the kid path's lessons are grouped into
stages, Spanish agreement is modelled and taught, stages 3 (counting,
colours, family) and 4 (talking to someone) are written, and a clinical
Spanish path for healthcare workers is added at `/healthcare`. PRs #1–#3 (kid path, speaking flow, pictures)
and #4 (American Spanish behind a language chooser) are merged on
`master`.

Read this first when picking the work back up. The spec and plan below
say what was *intended*; this file says what actually happened and what
is left.

## Pick up on a new machine

```bash
git clone https://github.com/lgorby/Beginners-Mandarin.git
cd Beginners-Mandarin
npm ci
npm run dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Vitest, 311 tests across 19 suites |
| `npm run pics` | Re-vendor OpenMoji SVGs — run after adding a word |
| `npx next build` | Production build |
| `npx tsc --noEmit` | Typecheck — **must run after a build**, see gotchas |
| `npx eslint .` | Lint — clean |

## The kid path speaks two languages (2026-08-20)

The kid path now teaches **Mandarin or American (Latin American) Spanish**.
The front door shows one door per language — Mandarin red, Spanish green,
each with its own stars and next lesson — and tapping a door IS the
language choice (`two-card-home`); the ⚙️ grown-up settings keep the flag
chips (`LangSwitch`) for switching from inside the path.
How it is built (DRY/SSOT — one engine, N courses):

- `lib/languages.ts` — everything that varies by language except content:
  BCP-47 tags for TTS/recognition (`es-MX`), how word tiles join into a
  sentence (Mandarin runs together, Spanish takes spaces), and question
  intonation (Spanish asks by tone alone, so spoken questions are wrapped
  ¿…?; questionness is derived from the English gloss ending in "?").
- `lib/courses/zh.ts` / `lib/courses/es.ts` — data only. `lib/curriculum.ts`
  stamps each course with its language and merges them; word text is the
  WORDS key (hanzi and Latin script cannot collide — a test guards it).
  `lib/steps.ts` needed only a per-language lookup change; the step engine,
  step components, and every curriculum guardrail test run over both
  courses unchanged.
- The Spanish course respects conjugation: verbs are taught in the person
  the sentences use (bebo/como/quiero/voy), subjects are never swapped out
  from under a conjugated verb, and the multipliers are *quieres* (offer by
  intonation), *él/ella + es*, and *no*. Adjectives come after the noun
  ("un gato grande") and the BUILD ladder teaches that order.
- Progress: one store, per-language paths — lesson ids are globally unique
  so `mandarin-kid-v1` needed no migration; each language has its own
  stars, unlocks, and "keep going" card. `kid-lang-v1` holds the choice,
  and opening a lesson pulls the path into that lesson's language.
- Speech: `lib/kidSpeech.ts` is the kid path's only way to speak content
  (word → its language's voice). `/api/score` (pinyin+tones) stays
  Mandarin-only; Spanish SAY steps score on the normalized transcript
  (case/accents/¿? stripped), and pinyin/gentle-tones settings hide when
  Spanish is active. The grown-up toolkit remains Mandarin-only on purpose.
- Pictures: Spanish reuses the six hand-drawn SVGs via a new
  `art: { from: "copy", of }` form in `scripts/fetch-pics.mjs`; the rest
  vendor from OpenMoji under Spanish ids. `npm run pics` covers both.

## The path has stages now (2026-08-24)

The kid path was ten lessons in one list, which is all a single screen
holds. Since it has to grow towards fluency, lessons are now grouped
into **stages** — and the star path shows **one stage at a time**.

The word "stage" is deliberate: stages are never called years and never
carry an age. A child moves on by finishing, not by turning six.

- `CourseStage` in `lib/curriculum.ts` — `{ id, title, goal, icon,
  lessons }`. A course exports `stages`, not `lessons`.
- **The flat path is the stages laid end to end**, derived on merge, not
  authored twice. That is the whole trick: `lessonsFor` returns exactly
  what it always did, so `wordsTaughtBefore`, `lessonIndex`, the review
  walk, resume and the entire step engine are untouched and unaware
  stages exist. A test asserts the concatenation
  (`"lays its stages end to end to make the flat path"`); if it ever
  fails, the map and the curriculum have diverged.
- Each lesson is stamped with its `stageId` on merge, so `stageOf` is a
  lookup rather than a scan.
- Progress needed **no migration and no new storage**. Every stage
  helper — `currentStageId`, `stageDone`, `stageStars`,
  `isStageComplete`, `isStageUnlocked` — is derived from `completed`,
  exactly like the lesson helpers. A stage is never separately marked
  finished, so there is nothing to keep in sync.
- `StarPath` opens on the stage holding the current lesson and renders
  only that stage's lessons. The **stage rail** (‹ title · goal ·
  n/N · stars ›) browses forward and back; it does **not** unlock
  anything — each lesson's own 🔒 still decides what opens, so looking
  at the road ahead is safe, and a stage you are only visiting is
  marked "(part 2 of 2)".
- Which stage is shown is `browsing ?? currentStage`, resolved on every
  render. No effect keeps them in step: finishing a stage moves the map
  on by itself, and a browsed id belonging to the other language (the
  ⚙️ flag chips switch it underneath) simply stops matching and falls
  back.
- The rail renders only when a course has **more than one** stage. On a
  one-stage course it would say nothing the lesson list does not
  already show, and this screen is bounded by viewport height. It is
  sized with `short:`, not `sm:`.

**Spanish is split into two stages**; Mandarin is still one.

| Stage | Lessons | Goal |
|---|---|---|
| Me and my things | hola, yo-soy, un-gato, bebo, como | Say hello, say who you are, and say what you eat and drink. |
| Asking and answering | quiero, el-y-ella, grande, no, voy | Offer things, talk about other people, and say no. |

The split is where the course stops naming things and starts
multiplying them — the three multipliers (`quieres`, `él/ella + es`,
`no`) all live in stage 2. **No content changed**: same ten lessons,
same order, so a child mid-path keeps their place and their stars.

Verified on the running app (Edge headless, 2026-08-24): rail present
on Spanish and absent on Mandarin, map opening on stage 2 with stage 1
finished, browsing ahead showing five locked lessons, no window scroll
at 844×390 or 1280×800, kid-path smoke green, 254 tests passing.

## Spanish agreement: one picture, one word, many shapes (2026-08-24)

Spanish makes articles and adjectives match their noun — *un gato* but
*una manzana*, *gato pequeño* but *manzanas pequeñas*. Deciding how to
model that was the blocker on every stage past the second.

**The obvious answer breaks the app.** One WORDS entry per surface form
(`un` and `una` as two words) collides with the thing the whole kid path
rests on: every word owns a picture, and MATCH is *"hear a word, tap its
picture"*. `un` and `una` mean exactly the same thing, so they would
share a drawing — and a MATCH offering both is unanswerable. `pequeño`
would need four entries and four MEET steps of the same mouse, and the
review walk would fill with near-duplicates.

**The model: one picture is one meaning is one WORD.** A noun CARRIES an
agreement; an article or adjective TAKES one and lists the shapes it can
take. Sentences still reference words — the surface form is derived at
the moment the sentence is drawn, spoken or scored.

```ts
w("gato", "gato", "cat", "🐱", omj("1F431"), ms),   // carries: masc. sing.
w("un", "un", "a / one", "1️⃣", omj("..."), {        // takes:
  forms: { fs: "una", mp: "unos", fp: "unas" },
}),
```

`lib/agreement.ts` holds the whole rule, pure and curriculum-free (it
takes words already looked up, so it is tested on invented ones):

**The agreement a word takes is the nearest noun to its RIGHT, and
failing that the nearest to its left.** One rule covers both jobs
because of where Spanish puts them — an article precedes its noun, so
looking right finds it; an adjective follows it, so by then there is no
noun to the right and the leftward scan finds the one it describes.
Words that carry nothing (`yo`, `quiero`, `no`) are stepped over.

A key left out of `forms` falls back to the citation form on purpose:
`grande` lists only its plural, because both singulars are already
"grande" and writing an unchanged form out twice is two more chances to
get it wrong.

**`surfaceForms(refs)` in `lib/curriculum.ts` is the ONE way a ref
becomes visible or audible text.** Everything goes through it —
`sentenceText` (so speech and scoring get it free), `SentenceRow`,
`sayPieces`, even `syllableCount` (the SAY ladder is decided on what
will actually be said: "unas" is two syllables where the ref "un" is
one). A word ref stays the identity; the form is only its shape in this
sentence. **Never look a word up by what came out of `surfaceForms`.**

What that cost, and why each bit was necessary:

- `PicTile` gained an optional `form`. Whatever it shows is also what it
  speaks — a tile that reads "una" and says "un" is worse than no tile.
  A form is not a WORDS key, so it speaks via `speakText`, not
  `speakWord`.
- `SentenceRow` resolves the row itself, but **accepts `forms`** for the
  one caller that must override: a SAY ladder rung is a *slice* of the
  sentence, and a slice can lose the noun ("pequeñas" alone has nothing
  to look at). `SayPiece` therefore carries `forms` alongside `words`,
  and `SayStep` now types its rungs as `SayPiece` instead of restating
  the shape — the restated copy is exactly what went stale first.
- `BuildStep`'s tray became `{ ref, form }` tiles placed **by form**.
  Two things follow: one word can appear twice in a sentence at two
  shapes (*la mamá y el papá*) and still be two distinguishable tiles,
  and dropping "un" into a slot that wants "una" no longer sticks —
  which is precisely the mistake this step should catch.
- `SwapStep` draws every choice in the shape the BLANK needs, taken from
  the slot rather than from each choice. Otherwise the child taps "un"
  and watches it land as "unas".

**Guardrails** (`lib/__tests__/agreement.test.ts` and the `agreement`
block in `curriculum.test.ts`):

- **Every inflecting word in every course sentence must find a noun.**
  A stranded one silently ships its citation form — a wrong answer
  nobody sees. Verified to fail loudly: dropping `manzanas`' gender
  reports *`I want small apples.: "pequeño" has no noun to agree with`*.
- No word both carries an agreement and takes one.
- No `forms` key repeats the citation form (dead weight that reads as
  though the word really changes there).
- Mandarin has no `agreement` and no `forms` anywhere, and
  `surfaceForms` returns its refs untouched.

**Content**: every Spanish noun now declares its gender and number, even
where nothing agrees with it yet — the rule scans for the nearest noun,
and a noun that forgot to say what it is gets stepped over silently. Two
are commented because they look wrong: `estudiante` is common gender and
the course commits to masculine so anything agreeing with it has one
answer; `agua` is feminine despite taking *el* in the singular, which is
a sound rule about the stressed a-, not a change of gender.

One swap was added to lesson 8 — `yo quiero manzanas pequeño`, glossed
*"I want small apples."* — because a mechanism nothing exercises is a
mechanism nobody can see working. It renders and speaks **"yo quiero
manzanas pequeñas"**; nothing in the data says so.

Agreement is also **taught**, not only rendered — see the SHAPE step
under stage 3 below.

## Stage 3 — counting, colours and family (2026-08-24)

Six lessons, sixteen new words, and the first stage where Spanish
grammar is the point rather than a detail.

| Lesson | Teaches | Why here |
|---|---|---|
| Two and three | `dos`, `tres` | Counted on `manzanas`, already known and already plural — so the first counting lesson teaches counting and nothing else |
| **Girl words** | `flor` | **The multiplier.** One new word that changes the shape of every article and adjective already learned |
| Four and five | `cuatro`, `cinco`, `flores` | |
| Brother and sister | `hermano`, `hermana` | The clearest -o/-a pair in the language |
| Grandma and Grandpa | `abuelo`, `abuela`, `bebé` | |
| Colours | `rojo`, `azul`, `verde` | `rojo` moves for gender AND number; `azul`/`verde` only for number |

**Counting is free in Spanish** in a way it is not in Mandarin: a counted
noun needs no measure word, so "tres gatos" is just the number and the
noun. That is why this stage could open on numbers at all.

Two content rules worth keeping:

- **`un` IS one.** Teaching `uno` beside it would be a second word for
  the same idea wearing the same keycap picture.
- **`flor` and `flores` are two words** — 🌸 and 💐, one flower and a
  bunch. A plural noun earns its own entry only when its picture and its
  meaning genuinely differ; `gato`/`gatos` would not, and is not taught.

The sentences are authored with masculine-looking refs and read out
feminine or plural — `["yo","quiero","un","flor","pequeño"]` is spoken
"yo quiero una flor pequeña". Nothing in the lesson says so; the noun's
gender does. `curriculum.test.ts` pins the five that matter.

### The SHAPE step — agreement, by ear

The gap the agreement work left open is closed. The app always wrote the
right form, so the child could not get it wrong and therefore never
learned to produce one. `SHAPE` is the step that asks:

> **Which one sounds right?** — the sentence with one slot blank, and two
> tiles that are the SAME word with the SAME picture: `un` / `una`.

- **It is derived, never authored.** A lesson earns a SHAPE by containing
  a swap that says the same word as the sentence just built and writes it
  differently. `shapeStepFor` in `lib/steps.ts` finds those slots. No
  course file has to remember to ask, and a lesson stops earning one the
  moment it stops moving an ending.
- Slots holding a *different* word are skipped — choosing between two
  words is what SWAP already does, and two shapes sharing one picture
  only works when the word is the same.
- At most one per swap, and where a swap moves two endings the lesson
  **drills what it teaches**: "una flor roja" moves `un` and `rojo`, and
  the colours lesson asks about the colour, because the article was
  drilled two lessons earlier.
- `answer` and `choices` are **surface forms, not word refs** — "una" is
  not a key in `WORDS`. The step-engine test that walks every step
  looking for foreign words had to learn that, which is the invariant
  doing its job.

**It is the one step that must speak its sentence before it is solved** —
the exact opposite of SWAP's rule. SWAP stays silent because saying the
sentence would name the missing word out of a set of different words.
Here both choices *are* the same word, so the audio gives nothing away:
it is the only information on the screen to choose on, and without it the
step is a coin flip.

### One more thing agreement needed: BUILD carries its forms

The BUILD ladder assembles prefixes, and **a prefix can be missing the
noun the rest of it agrees with**. The two-word rung of "yo quiero una
flor pequeña" is just "yo quiero"; the three-word rung would have
re-derived `un` with no noun in sight and printed the citation form — so
the tile the child had just tapped would change spelling on the next
rung. `Step.BUILD` now carries `forms`, sliced from the whole sentence,
the same fix `SayPiece` needed for ladder rungs.

Verified on the running app (Edge headless, 2026-08-24): stage 3 map with
six lessons locking in order; the SHAPE step rejecting the wrong ending,
accepting the right one and advancing; no window scroll at 844×390 or
1000×760; Mandarin smoke green; 279 tests passing.

## Stage 4 — talking to someone (2026-08-24)

Six lessons, thirteen new words. Everything before this was the child
talking about themselves; this stage is the other half of a
conversation. Nothing in it is a new topic — it is the same vocabulary
turned round to face someone else.

| Lesson | Teaches | Why here |
|---|---|---|
| You eat, you drink | `comes`, `bebes`, `vas` | **Multiplier.** Every sentence the child can say about themselves becomes a question they can ask |
| How I feel | `estoy`, `estás`, `feliz`, `triste` | `estar`, never named as such — `soy` ✅ is what you ARE, `estoy` 🎭 is how you are right now, and the two pictures carry it |
| Where is it? | `dónde`, `está` | One swap blanks `está`/`estás` — one letter, two people |
| What? | `qué` | **Multiplier**, taught like `no` and `flor`: one word, drilled against everything known |
| I have | `tengo`, `tienes` | Earns a SHAPE on `un` → `una` |
| **Putting it together** | *nothing* | See below |

**The last lesson teaches no new words at all**, on purpose. It builds
`yo tengo tres flores rojas` and swaps it against `un gato rojo`,
`cinco flores azules` and `qué tienes` — a number, a plural noun, a
colour that has to agree with it, and the person doing the having. It
earns the stage's second SHAPE (`rojas` → `rojo`) purely from
recombination. `newWords: []` needed no engine change; only a test
helper assumed every lesson had a MEET.

Two content limits worth knowing, both deliberate:

- **`feliz` and `triste` are the first feelings taught because neither
  changes for gender.** An adjective that did — `cansado` / `cansada` —
  would have to agree with the SPEAKER, and a sentence does not contain
  its own speaker for `lib/agreement.ts` to find. That is a real limit
  of the model, not an oversight.
- **`el` / `la` are still not taught.** "The" cannot be drawn, and every
  word on the kid path owns a picture. Sentences use people (`dónde está
  mamá`) or the already-known `un`. This is item 1 of "What stages do
  NOT yet solve" arriving for real.

### One picture, two people — and the MATCH that broke

Spanish conjugates by person, so `comes` shares its drawing with `como`,
`tienes` with `tengo`, `estás` with `estoy`. That is **correct**: they
are one action done by two people, and the pronoun tile beside the verb
is what says who. Same reasoning as `un`/`una`.

But a MATCH is *"hear a word, tap its picture"*, so two tiles showing
the same drawing make it unanswerable. `lib/curriculum.ts` gained
`pictureOf` (which follows an `art: { from: "copy" }` to the drawing
actually shown) and `sharePicture`, and `lib/steps.ts` now picks MATCH
distractors **by picture, not by word**.

Filtering against the answer alone was not enough, and the guardrail
caught it: two *distractors* can be drawn alike as easily, and
`estoy` / `estás` turned up as the two wrong answers on a `triste`
MATCH. The picture has to be unique across the whole row.

Verified on the running app (Edge headless): stage 4 map with six
lessons, the `mezcla` SHAPE asking `rojo` against `rojas`, no window
scroll at 844×390 or 1000×800, no page errors. 311 tests.

## Spanish for Healthcare — a third path (2026-08-24)

A clinical Spanish path for healthcare coworkers, at `/healthcare`. The
first build is **CT with contrast, start to finish**: 8 units, 68
phrases, ~250 exercises. Own route, own chrome, teal.

**It is not the kid engine, and deliberately does not reuse it.** Two
things differ all the way down:

1. **Register.** The kid course teaches `tú` and asks questions by
   intonation. Clinical Spanish is `usted` throughout, plus usted
   commands the kid path never touches — respire, sostenga, avíseme,
   acuéstese, no se mueva. A test enforces it: any `tú` form in
   something the LEARNER says fails the build.
2. **The unit.** A child builds a sentence out of pictured words; an
   adult learns a phrase whole. No pictures, nothing to ladder.

**What IS shared is the pedagogy, because it is the part that works.**
Nothing is a flat list:

- A **phrase is a frame with at most one slot**, and the slot takes
  several **fillers** — so `¿Tiene alergia {}?` is one thing to learn
  and five things to say, and the SLOT exercise makes you choose the
  filler rather than read it. Frames recur across units on purpose:
  `¿Tiene {}?` is introduced on symptoms and comes back for medical
  history, and `¿Siente {}?` shares its four fillers with
  `Avíseme … si siente {}`.
- **Earlier units come back before every new one**, and the pointer
  walks one unit per unit while the course adds several — the same
  stored-nothing spaced repetition as `lib/steps.ts`. The PICK pointer
  walks forward from the start and the SAY pointer backward from the
  end, so the pair never collides and covers both ends of what is known.
- **A unit ends on production from English alone.** Picking a phrase out
  of a list is not the same as saying it to a patient.

Five drill kinds: HEAR, SAY, PICK (hear Spanish → choose the meaning),
SLOT, RECALL. `MicPractice` does all the speaking work unchanged.

**`lib/choices.ts`** is new: `pickDistractors` and `spreadChoices` lifted
out of `lib/steps.ts` so both courses share them. Behaviour-neutral —
the kid path's 279 tests passed unchanged across the move.

### Getting ready — the unit that was missing

The first build asked whether the patient had metal *inside* them and
never asked them to take the metal *off*, which is the far more common
instruction. Added as a ninth unit, `preparacion`, between explaining the
scan and the IV — you tell someone what is about to happen before you
ask them to undress.

- `Por favor, quítese {}` — las joyas · el collar · los aretes · el
  reloj · el cinturón
- `¿Usa {}?` — lentes · aparatos auditivos · dentadura postiza · un
  brasier con varillas
- `Bájese el pantalón hasta las rodillas, por favor.` +
  `Déjese la ropa interior puesta.` — taught as two phrases, with a note
  to say them together: patients assume everything comes off, and a
  second of doubt there is worth avoiding
- `Póngase esta bata. Se abre por atrás.` · `Vacíe sus bolsillos.` ·
  `Puede dejar sus cosas aquí.` · `¿Necesita ir al baño antes de
  empezar?`

**`¿Usa {}?` rather than `¿Tiene puesto {}?`** — "puesto" would have to
agree with each item (puesto, puesta, puestos), and the frame template
is not a word ref, so `lib/agreement.ts` could not reach it. `Usa` never
changes. Same class of decision as `¿Tiene alergia a…?` over
`¿Es alérgico a…?`.

Also added: **`Avíseme si le duele mientras pruebo la vía.`** — the
saline flush is the rehearsal for the contrast, and if it hurts now the
line is not in the vein. And three positioning phrases in `durante`:
`Muévase un poco {}` (hacia arriba / hacia abajo / hacia mí),
`Ponga los brazos a los lados`, `No cruce las piernas`.

The course is now **9 units, 80 phrases, 297 drills**.

### A phrase is a sentence, not a word

Two type-size bugs, both from clinical phrases being far longer than
anything the app held before:

- `DrillRunner` rendered every phrase at `sm:text-4xl`. "Avíseme si le
  duele mientras pruebo la vía." wrapped to two lines and put its own
  English gloss on page two at 844×390.
- **`MicPractice` rendered its target at a fixed `text-3xl`** — right
  for a hanzi word, wrong for "Puede sentir como si estuviera orinando,
  pero no es así. Es por el contraste." (77 characters), which wrapped
  to three lines and pushed **the microphone itself** onto page two,
  exactly when the learner is being asked to speak.

Both now size by length, with a `short:` cap. Mandarin is unaffected —
hanzi targets are a handful of characters and stay at the original size
— and the fix helps every page that uses `MicPractice`, not just this
one. Re-measured: **39 combinations (13 drills × 3 viewports) all fit**,
kid-path smoke still green.

### The boundary is in the product, not a footnote

A banner on the hub says this is for rapport and instructions, **not**
for consent, history-taking, or anything where a misunderstanding would
change care — those need a qualified interpreter, which US hospitals must
provide. `Voy a llamar a un intérprete.` is taught in unit 1 as a
first-class phrase, and a test fails if it is ever removed: a course that
stops teaching it is implying its own Spanish is enough for consent.

### Content decisions worth keeping

- **Gender-free framings where possible.** `¿Tiene alergia a…?` rather
  than `¿Es alérgico a…?`, which would have to agree with a patient
  whose gender is unknown when the phrase is authored. Where the ending
  IS the patient's — `Soy alérgico` / `Soy alérgica` — it is taught as
  comprehension only, because you recognise it, you do not choose it.
- **Fillers carry their own preposition** ("al yodo", not "yodo"), so
  Spanish's a + el → al contraction never has to be computed.
- Four things added that were not on the original list and belong:
  **pregnancy screening** (mandatory pre-CT), **breath-hold commands**
  (you cannot run a chest CT without them), **metformin**, and
  **extravasation** — `Avíseme inmediatamente si siente dolor o ardor en
  el brazo` is the most time-critical phrase in the course, and the
  patient can only tell you if they know to.
- Regional variants live in `note`: vía / canalizar, sostenga / aguante,
  picazón / comezón. Default is Mexican / neutral Latin American,
  matching the app's existing es-MX voice ranking.

### Three bugs the guardrails caught

1. **`Acuéstese boca arriba`** declared two fillers but had no `{}` for
   them, so both produced the identical sentence. Now: every phrase with
   fillers must have a slot in BOTH languages.
2. **A one-option multiple choice.** `No entiendo` has no sibling
   readings, so its distractor pool was empty and the question shipped
   with a single answer. Now: every PICK and SLOT must have three
   distinct choices, and the pools are a named `Pools` object so a new
   drill kind cannot be handed the wrong one.
3. **`\btú` matched "túnel".** JavaScript's `\b` is ASCII-only, so the
   usted test failed on "no es un túnel cerrado". Fixed with Unicode
   lookarounds — worth remembering anywhere Spanish is matched.

Two exercises are never generated, both for the same reason — the
question would be about nothing: a SLOT where the template is only its
slot (the greetings, the yes/no answers are a group of phrases, not a
frame), and a SLOT on anything the patient says.

### Fit: the same height trap, found again

The section first shipped with a scrolling `main`, like the grown-up
sections. Measured at **844×390**: header 49 + footer 51 took 100px of
390, the drill box got 180 for a card needing 216, and **the three
answer buttons paged off the bottom while the question stayed on
screen** — the exact failure `short:` was invented for.

Fixed by cutting chrome, not content: `main` no longer scrolls (the unit
list owns its own scroll region), `short:` on the header, footer and the
runner's rails, the clinical notes became collapsible `<details>` (the
allergy note alone was 110px), and the instruction pill hides on
microphone drills where `MicPractice` already says what to do.

Verified by measuring the card against its box, not by eye: **24
combinations — 5 drill kinds × 3 viewports (844×390, 1366×768, 390×844)
— all fit, no overflow, no page errors.** Resume across a reload and
unit completion were both driven end to end.

### What stages do NOT yet solve

Writing stage 3 and beyond runs into these, in roughly this order:

1. **Every word must have a picture** (`lib/__tests__/pics.test.ts`) and
   `PicTile` is the atom every step composes. `porque`, `ayer`, `muy`
   cannot be drawn. Needs a text-tile affordance and `art: { from:
   "none" }`.
2. ~~**Gender and agreement have no model.**~~ **Settled** — see
   "Spanish agreement" above. What is left is teaching it rather than
   only rendering it, which needs a step-engine change.
3. **The BUILD ladder does not scale.** `buildSteps` emits one BUILD per
   prefix 2..N and `ladderEn` must gloss every one, so a seven-word
   sentence is six BUILD steps in one lesson. Needs a cap.
4. **Review is a walk, not a memory.** `reviewSteps` revisits on a fixed
   cycle regardless of what the child actually missed. Fine at 30 words;
   at 400 a stage-2 word returns once per hundred-odd lessons. The kid
   path needs per-word strength persisted and passed *into* `buildSteps`
   as an argument, so it stays pure. `lib/srs.ts` already has the tested
   scheduling.
5. **Swaps assume one changed word.** `chooseBlank` takes the first
   differing slot, so a conjugation drill (`yo como` → `tú comes`)
   silently tests only the pronoun.
6. **Only recognition-shaped steps.** Fluency needs hear-a-sentence-pick-
   the-meaning, read-Spanish-say-it, and a loosely-scored open turn.
   The last is nearly free — SAY already scores Spanish on a normalized
   transcript.

Counting is **not** blocked for Spanish. It was cut from Mandarin
because a counted noun needs a measure word (三只猫); `tres gatos` needs
nothing, so numbers are the cheapest large addition available.

## Three keys, one meaning each (2026-08-23)

`lib/shortcuts.ts` (was `lib/useArrowNav.ts`) is the SSOT for every
keyboard shortcut in the app. The whole map is one pure function,
`shortcutFor`, tested in `lib/__tests__/shortcuts.test.ts` — that is
what stops a future page teaching a key a second meaning:

| Key | Means | Hook |
|---|---|---|
| ← / → | Previous / Next | `useArrowNav` |
| Space / Enter | This screen's main action | `useActionKey` |
| **R** | **Repeat the audio** | `useReplayKey` |
| **?** | **Show the shortcut legend** | `useHelpKey` |

`?` is the one shortcut a held Shift does not disqualify — it *is*
Shift+/ on most layouts, so excluding it would make the legend
unreachable.

Presses that are never ours: a held modifier (Alt+Left stays the
browser's Back, Ctrl+R stays reload), anything typed into a field (the
dictionary search keeps its cursor keys), and Enter/Space on a focused
button or link — the browser already activates those, and claiming them
too is how one press fires an action twice. R is *not* skipped on a
focused button: nothing happens natively there, so tabbing to Next must
not kill replay.

Where each is bound:

- `components/PagerNav.tsx` — the ONLY grown-up Previous/Next row
  (button- or link-driven). Used by `/practice` and `/lessons/[id]`.
- The kid path's `StepShell` keeps its own child-sized chrome but binds
  the same hooks: ← / → drive Previous and Continue, and **R repeats
  the step's own 🔊** via a new `onReplay` prop. Each step passes what
  it means: MEET the word, MATCH the answer, SAY the sentence (which
  also disarms the hands-free mic, exactly as tapping the gloss does),
  BUILD the sentence when built by ear. An unsolved SWAP and a
  build-from-English pass nothing and fall back to repeating the spoken
  English cue — R always does something, because a key that is
  sometimes dead is a key nobody uses.
- `/tones`, `/sounds`, `/spelling` bind → to "Next word" (random draw,
  so no Previous) and R to "Hear it again".
- Both flashcard decks: Space/Enter reveals the card, R replays it.
  Neither is bound before the flip — R would read the answer aloud. The
  cards' local `onKeyDown` came off; two handlers meant two utterances.
- `MicPractice` owns Space ("Say it!") and R ("Listen") only where a
  page renders ONE card — its `retryKey` prop became `keyboard`, since
  it now gates both. The grown-up lesson pages render two cards and
  leave it off: one press must never drive both.

Discoverability: `components/KeyHint.tsx` is the only thing that draws a
keycap badge, so grown-up buttons read "🔊 Hear it again `R`". The kid
path shows no badges — not because the child cannot read (they read
English fine; it is Mandarin and Spanish they cannot, which is what the
pictures are for) but because the lesson screen is a measured height
budget. It carries the same information in `title` and
`aria-keyshortcuts`, plus a ⌨️ button to the legend.

**The legend.** `?` opens `components/ShortcutLegend.tsx`, mounted once
in the root layout so every page has it. It lists nothing of its own:
each hook registers what it bound while it is bound, and the legend
renders that live set through `useSyncExternalStore`. So a key that
does nothing here is never promised — an unflipped flashcard shows no
`R`, the two-mic lesson pages show no Space — and each line reads in
the binder's own words ("Space — Say it into the microphone"), because
the hooks take an optional label. `?` toggles, Escape closes.

`?` alone is only discoverable to someone who already knows the
convention, so `components/LegendButton.tsx` — the only component that
draws this control — puts a ⌨️ button in both grown-up navs, on the star
path, and in the lesson header, where it shares the progress-bar row and
therefore costs the step's height budget nothing. It hides itself under
It is always shown, on every screen. It was briefly gated behind an
`any-pointer: fine` media query to keep it off touch-only devices —
which hid it on the reporter's real desktop, twice, while rendering
fine in every browser available for testing. A control nobody can find
is a worse outcome than a small `?` on a phone. Do not reintroduce a
pointer-capability gate on a CONTROL without testing on the machine
that reported the problem.

It is a native `<dialog>`: Escape, the focus trap, and inerting the page
behind come free. **Never put a display utility on it.** `hidden
sm:block` overrides the UA's `dialog:not([open]) { display: none }`, and
the panel then renders as a static box in the layout flow on every page
wide enough to hit `sm:` — squeezing the step behind it — while `.open`
still reads false in JS. That shipped for about ten minutes; the check
that missed it asserted `.open` instead of computed `display`.

**The two-arrow fix.** A lesson screen had a bare `←` at the top (exit
to the map) and another bare `←` at the foot (back one step) — same
glyph, one screen apart, different jobs. The top one is now 🗺️, which
names where it actually goes; the only ← left on the screen is the one
the ← key drives.

## `short:` — sizing by height, not width (2026-08-23)

Tailwind's `sm:`/`md:` scale on WIDTH, but this app is bounded by
HEIGHT. A phone in landscape is 844×390: every `sm:` rule fires and
inflates the chrome exactly where there is no room. Measured on a
lesson step at that size, the header alone took 72px and the step
content was left **108px** of 390 — so a BUILD step paged, and page one
held the drop zone while the tiles the child is told to tap sat on page
two.

`app/globals.css` gains a `short:` variant (`max-height: 620px`, the
same threshold `short-hide` already used) for rails that must SHRINK
rather than vanish. Applied to the lesson header and StepShell's three
rails, the same step now measures: header 44, pill 24, **content 266**,
Next row 40 — and both a 2-word and a 5-word BUILD fit on one landscape
screen with every tile visible and no pager at all.

`scripts/fit-check.mjs` still reports 80/80 combinations fitting, 0
window scrolls, 0 paged boxes overflowing without controls.

## What exists now

The app has two ways in, from a front door at `/`:

| Route | What |
|---|---|
| `/` | Front door — two doors, weighted toward the child |
| `/healthcare` | Spanish for Healthcare — clinical units (CT with contrast) |
| `/healthcare/[unit]` | One unit's drills, one exercise per screen |
| `/learn` | Star path — one stage at a time, lessons locked in order |
| `/learn/[id]` | Lesson runner — one exercise per screen |
| `/mandarin-grown-ups` | The original home page (`/grown-ups` redirects here) |
| `/spanish-grown-ups` | Grown-up Spanish toolkit — sounds trainer, talking dictionary (WikDict), speaking practice, accents & stress, flashcards |
| `/mic-test` | Diagnostics: mic level meter, room-noise check, recognition event log |
| `/api/score` | Pronunciation scoring (pinyin + tones) via CC-CEDICT |
| `/tones` `/lessons` `/dictionary` `/practice` `/strokes` `/characters` `/flashcards` | Unchanged from before this work |

## Verified by real use (Edge on Windows, 2026-08-20)

The speaking exercises were hand-tested end to end and rebuilt where
they failed. What stands now:

- **Recognition works on Edge.** Two Edge quirks are worked around in
  `lib/speech.ts`: the final transcript is often empty (text only
  arrives via interim results), and a reused recognizer instance can
  wedge (start() accepted, no events — every attempt gets a fresh
  instance). Both were diagnosed with `/mic-test`'s event log.
- **Scoring is by sound, not spelling.** `/api/score` looks up pinyin
  for any transcript in CC-CEDICT and scores syllables 70% / tones 30%,
  so a homophone transcript of a correct pronunciation is not a failure.
  Character match remains a floor. Per-syllable chips (green/amber/gray)
  plus a percentage show exactly how close an attempt was.
- **Strictness is age-aware.** "Gentle tones" (all-sounds-right counts
  as the win) is ON by default for the kid path, OFF for the grown-up
  practice; each has its own toggle and localStorage key (`lib/tonePref.ts`).
- **The app speaks first.** SAY steps play the word, then open the mic
  hands-free (ding + status + soundwave driven by real recognizer
  events; auto-open only when mic permission is already granted, once
  per step, disarmed by any manual tap). BUILD steps speak the sentence
  to assemble, with a replay button. SWAP never speaks the
  target-language sentence before it is solved — that would announce the
  answer — but it DOES speak and show the English meaning ("Which one
  fits? Hello, Dad!"): sibling distractors genuinely fit the sentence
  shape, so without the meaning the step was a coin flip. A real user
  hit exactly that on the Spanish hola-mamá/papá swap (2026-08-20).
- **Pictures**: `chi.svg`, `da.svg`, `xiao.svg` were redrawn after the
  originals confused a real user (chi read as shouting; da/xiao relied
  on an orange highlight). Each picture now carries its meaning alone.

## Not verified — do this first

**Speak the Spanish path on a real machine.** Real use already caught
the worst of it: with no Spanish voice installed, the browser's default
voice read the Spanish — on this project's machine a Chinese voice, so
the path sounded like Mandarin mixed into Spanish. Three guards now stand
(2026-08-20): speak() falls back to an English voice rather than the
browser default when a language has no voice; the kid ⚙️ settings
show a "No Spanish voice installed" notice naming the Windows voice pack
(Settings → Time &amp; Language → Speech → Add voices → Spanish
(Mexico)); and voice picking ranks Latin American varieties above
Castilian (rankVoices in lib/speech.ts, configured by
preferredVoices/wrongVarietyVoices on the language registry) with a
second ⚙️ notice when a Spain voice is all the system has — real use
found Chrome choosing "Google español" (es-ES) over the es-US voice
sitting right next to it. Still unheard: the actual es-MX voice, `es-MX` recognition
scoring "yo bebo té", and whether the ¿…? wrap raises the TTS
intonation — install the voice pack, then run `/learn/hola` end-to-end
in Edge, the same hand-verification the Mandarin flow got.

**Put lessons 1–3 in front of an actual child.** Everything above was
verified by an adult. Still untested with a child: whether the spoken
English instruction helps or talks over the Chinese, whether the
hands-free mic timing suits a child's response speed, whether a dashed
blank slot reads as "put a word here", and whether three choices is too
many for a MATCH. The step engine is generic, so three lessons exercise
every step type; the rest is data. Lesson 6 (`Asking`) is the one to
watch — it teaches a single word and is the mechanic the whole design
rests on.

## Open items

**The lint debt is paid.** The two long-standing
`react-hooks/set-state-in-effect` errors are fixed: the dictionary
clears results in the input's change handler, and the flashcards' SRS
moved to `lib/srs.ts` — pure, tested functions (`lib/__tests__/srs.test.ts`)
plus a `useSyncExternalStore` session store, per the STATUS instruction
to write tests before touching it. One deliberate behaviour change:
the review queue now genuinely puts due cards before new ones (the old
code documented that order but never sorted).

**Counting is not taught — in Mandarin.** Deliberate there: a counted
noun needs a measure word (三只猫, not 三猫), which is exactly the
complexity this path removes. **That objection does not apply to
Spanish** (`tres gatos` needs nothing), so numbers are open for the
Spanish course whenever a stage wants them.

**Picture strategy is settled: illustrations, not stock photos.**
Considered and rejected 2026-08-20 — photos cannot depict the abstract
words (不, 是, 吗), break style consistency, and add licensing/privacy
concerns in a public repo. If a specific word fails the child test,
redraw that one picture.

## Gotchas

- **`tsc --noEmit` fails on a clean checkout.** `LayoutProps` and
  `PageProps` are Next 16 globals generated into `.next/types/`. Run
  `npx next build` first (or exclude `.next` via a temp tsconfig).
- **The React compiler lint forbids more than setState-in-effect.**
  Components may not mutate module-level variables, call impure
  functions (`performance.now`), or assign properties on objects held
  in refs. Push such logic to module scope (see `RecognitionTest.tsx`,
  `NoiseCheck.tsx`) or into lib functions taking callbacks (see
  `recognizeAttempt` in `lib/speech.ts`).
- **Never call `setState` inside a `useEffect` body.** React 19 rejects
  it. Use `lib/useClientValue.ts` for capability reads and
  `lib/clientStore.ts` for `localStorage`.
- **Edge speech quirks live in `lib/speech.ts`** — read the comments
  there before touching recognition; both workarounds look removable
  and are not.
- **`AGENTS.md` is rewritten by `next dev`.** Committing it alongside
  your work keeps the tree clean; deleting the block just recreates it.
- **Browser wallet extensions** (Phantom, MetaMask) throw
  `Cannot redefine property: ethereum` into the Next dev overlay. Not an
  app bug — use a private window to avoid it.

## Where the reasoning lives

- `docs/superpowers/specs/2026-08-20-kid-learning-path-design.md` — why
  the design is shaped this way, including the research on how Chinese
  children actually acquire literacy.
- `docs/superpowers/plans/2026-08-20-kid-learning-path.md` — the
  task-by-task implementation plan, with the two deviations noted at the
  top.
- PR #1 — the original path, including two defects passing tests did
  not catch. PR #2 — the hear-first speaking flow. The commit messages
  on `master` narrate the Edge debugging arc in detail.
