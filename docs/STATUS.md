# Where this project is

**Last updated:** 2026-08-20 (late evening)
**Branch:** `two-card-home` — replaces the front door's language chips
with one door per language. PRs #1–#3 (kid path, speaking flow,
pictures) and #4 (American Spanish behind a language chooser) are merged
on `master`.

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
| `npm test` | Vitest, 80 tests across 7 suites |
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
| `/learn` | Star path — ten lessons, locked in order |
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

**Counting is not taught.** Deliberate — a counted noun needs a measure
word (三只猫, not 三猫), which is exactly the complexity this path
removes. If it should come back, it needs its own design.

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
