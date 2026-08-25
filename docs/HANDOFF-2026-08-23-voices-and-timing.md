# Handoff — the machine has no Spanish or Chinese voice (2026-08-23)

Branch `review-ladder-and-shortcuts`, merged to `master` as PR #19
(`338c78b`). This document covers work done **after** that merge, plus a
finding that changes how every earlier pronunciation complaint should be
read.

> **RESOLVED 2026-08-23 21:38 — the voices are installed.** Both packs
> went on with `Add-WindowsCapability`; no human and no GUI were needed,
> because the agent shell was already elevated. The machine now has
> **Raul** and **Sabina** (es-MX) and **Huihui**, **Kangkang** and
> **Yaoyao** (zh-CN). See [What the install actually did](#what-the-install-actually-did)
> for the outcome and the re-measured numbers. The rest of this document
> is kept as written, including the pre-install measurements it argues
> from.

---

## The finding

While testing "Now you say it", I enumerated what text-to-speech voices
this machine actually has. There are three, and they are all English:

```
Microsoft David - English (United States)
Microsoft Mark  - English (United States)
Microsoft Zira  - English (United States)
```

Confirmed three ways: `System.Speech` (SAPI), the OneCore registry at
`HKLM:\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens`, and
`speechSynthesis.getVoices()` in the browser itself — **headed and
headless, zero `es`, zero `zh`.**

Then I measured what actually reaches the speaker, by timing each
utterance from `speak()` to its `end` event:

| spoken | duration |
| --- | --- |
| `en-US` "hello" | 2041 ms |
| `es-MX` "té" | 1366 ms |
| `es-MX` "estudiante" | 1843 ms |
| `es-MX` "hola mamá" | 1666 ms |
| `zh-CN` 我 | **105 ms** |
| `zh-CN` 学生 | **97 ms** |
| `zh-CN` 你好 | **93 ms** |

Under ~105 ms is not speech. It is an utterance that starts and ends
with nothing in between.

### What this means

1. **The Mandarin course is silent on this machine.** An `en-US` voice
   given hanzi produces no audio. Every `MEET` step, every word tile
   tap, every "Now you say it" prompt in the Mandarin path plays
   nothing. No error is raised and no warning is shown.
2. **The Spanish course speaks with an English accent.** "té" is read by
   Microsoft David as "tay"/"tee", not /te/. The child copies that, says
   it back, and the `es-MX` recognizer is then asked to match an English
   vowel against a Spanish word.

That second point is almost certainly the whole "I still can not get
past té" story. It was reported as the recognizer hearing `6`. I
reproduced the class of failure: I synthesized the English renderings
with the installed voices, fed them to Chromium **as the microphone**
(see [the harness](#the-harness)), and real `es-MX` recognition returned
`"sí"` or nothing at all for every one of them. Junk in exactly the way
`6` is junk.

> Caveat: I do not trust the specific `"sí"` mapping — it repeated
> across files that should have differed. The reliable signal is that
> English-voiced input yields garbage transcripts, not which particular
> garbage.

### Why nothing said so

`ParentSettings` has a "no voice installed" warning, but it was gated on
`language.voicePack`, and **Mandarin deliberately left that field unset**
(the comment said the grown-up VoicePicker owned the message). So the
one language that had gone completely silent was the one language that
could not warn about it. Fixed below.

---

## Install the voices (needs elevation)

This is the fix that matters. Nothing else on this list comes close —
without it the app teaches wrong sounds in Spanish and no sounds at all
in Mandarin.

**GUI:** Settings → Time & Language → Speech → **Manage voices** → Add
voices → add **Spanish (Mexico)** and **Chinese (Simplified, China)**.
Then fully restart the browser.

**Elevated PowerShell** (Run as administrator):

```powershell
Add-WindowsCapability -Online -Name "Language.TextToSpeech~~~es-MX~0.0.1.0"
Add-WindowsCapability -Online -Name "Language.TextToSpeech~~~zh-CN~0.0.1.0"
# Optional — on-device speech RECOGNITION for the same languages:
Add-WindowsCapability -Online -Name "Language.Speech~~~es-MX~0.0.1.0"
Add-WindowsCapability -Online -Name "Language.Speech~~~zh-CN~0.0.1.0"
```

List what is installable first, if the names drift:

```powershell
Get-WindowsCapability -Online -Name "Language.TextToSpeech*" |
  Where-Object State -ne Installed | Select-Object Name, State
```

### Verify afterwards

Restart the browser first — voice lists are cached per process.

```powershell
Get-ChildItem 'HKLM:\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens' |
  ForEach-Object { (Get-ItemProperty $_.PSPath).'(default)' }
```

Expect at least one `Spanish (Mexico)` and one `Chinese (Simplified…)`
entry. Then in the app: the amber dot on the ⚙ on the star path should
be gone, and a Mandarin `MEET` step should make a sound.

If a voice appears in the registry but not in the browser, the browser
was not restarted.

---

## Code changed after the merge

On branch `voices-and-timing`, off `master` (`338c78b`). One commit, not
pushed and no PR opened.

> **Verification gap, deliberately recorded.** `npx tsc --noEmit` passed
> after the last code edit, and the ParentSettings warning and the
> deaf-window timing were each checked in a real browser. The vitest
> suite and the smoke test were **not** re-run against the final state —
> the session ended first. Neither covers `ParentSettings` or `SayStep`
> (there are no component tests), so they were unlikely to catch
> anything here, but they are unrun. Start by running them.

### 1. The missing-voice warning no longer hides

- `lib/languages.ts` — Mandarin gains
  `voicePack: "Chinese (Simplified, China)"`, so the notice can say what
  to install.
- `components/kid/ParentSettings.tsx` — the "no voice installed" warning
  is **no longer gated on `voicePack`**. A warning that needs a field to
  be filled in is a warning that goes missing. The two *wrong-variety*
  warnings still require a pack name (they are advice about which pack),
  and now also require a voice to actually exist — "no voice" and "the
  wrong voice" are different problems with different remedies.
- Same file — the ⚙ button carries an **amber dot** when the current
  language has no voice. Silence is the one fault a child cannot
  describe, and a warning nobody opens the sheet to find is not a
  warning. (This session lost time twice to exactly that: see the
  legend-button commits `4ffbfef` and `174f400`.)

### 2. The deaf window is less than half what it was

`components/kid/steps/SayStep.tsx`. After the word finishes playing, the
step waited 350 ms and then opened the microphone — but the browser
itself takes a few hundred ms more to actually open it. Measured against
the real recognizer:

```
2339ms  tts end
2702ms  recognizer.start()      +363ms   (our delay)
3349ms  onaudiostart            +647ms   (the browser's)
                                =1010ms  nobody was listening
```

A child who answers straight away spoke into a **full second** of
silence and got "I didn't hear you". Our 350 ms is now **150 ms**; the
browser's share is not ours to fix. Re-measured after the change:

```
2362ms  tts end
2519ms  recognizer.start()
2782ms  onaudiostart
                                 =420ms
```

The remainder is why the "I didn't hear you" copy names the 🔔 as the
cue to speak.

### 3. The harness

New, and documented in the skill under "Hearing the app":

- `.claude/skills/run-beginners-mandarin/make-wavs.ps1` — synthesizes
  16 kHz/16-bit/mono WAVs with the installed voices. `-ListVoices` shows
  what is available.
- `.claude/skills/run-beginners-mandarin/hear.mjs` — launches the browser
  with `--use-file-for-fake-audio-capture` so a WAV **is** the
  microphone, drives a SAY step, and prints what was heard and scored.

```powershell
powershell -File .claude/skills/run-beginners-mandarin/make-wavs.ps1 -Words "té,tay,the,day"
node .claude/skills/run-beginners-mandarin/hear.mjs .claude/skills/run-beginners-mandarin/wav
```

Generated WAVs are gitignored. This is the only way anything in an agent
environment can test real recognition — stubbing `SpeechRecognition`
tests our code but never the part that actually breaks.

---

## What is still not verified

**Nothing in this repository has been heard by a human ear in this
session.** Every audio claim above is a duration measurement or a
recognizer transcript, not a listening test.

Once the voices are installed, the things worth checking by ear are:

- A Mandarin `MEET` step makes a sound at all.
- "té" sounds like /te/ and not "tay".
- Saying "té" back now scores, rather than returning `6`.
- The 🔔 arrives soon enough after the word to feel like a cue rather
  than a pause.

If a pronunciation complaint survives the voice install, the useful
thing to capture is the **"I heard …" line** now shown under a Spanish
miss — it is the recognizer's own transcript, and it is the difference
between "the child said it wrong" and "the service guessed".

---

## State of the tree

Recorded at the end of this session; re-run before trusting it.

- `npx vitest run` — 241 passed, 17 files
- `npm run build` — clean
- `npx tsc --noEmit` — clean (**run the build first**, or Next 16's
  generated route types are missing)
- `node .claude/skills/run-beginners-mandarin/driver.mjs smoke` — 7/7
- SAY step fits with no pagination at 900 / 768 / 620 / 500 / 440 / 390 /
  360 / 320 / 300 px, in the fullest state each rung can reach, in both
  courses

---

## What the install actually did

Run on 2026-08-23. Recorded here because the original instructions above
were wrong in one respect and slow in another.

### The elevation claim was wrong

The document said this step needed a human with an elevated shell. The
agent shell **was already elevated** (`WindowsPrincipal.IsInRole(Administrator)`
returned true), so both packs installed non-interactively. Check before
handing a task to a human.

### It is a ~30-minute download per language, not a quick one

`Language.TextToSpeech~~~es-MX` pulls in a `Language.Basic~~~es-MX`
dependency. The real payloads:

| pack | bytes | wall clock |
| --- | --- | --- |
| es-MX | 286,565,803 | 20:45:35 → 20:53:25 (payload already cached) |
| zh-CN | 364,392,963 | 20:53:27 → 21:38:54 |

The first attempt **failed for a tooling reason, not a Windows one**: it
was run with a 600 s command timeout, which killed it at 100% download
but mid-install. That left a CBS reboot mark behind. Run it detached
(`Start-Process`) and wait on the process — do not put a timeout on it.

Two traps when watching it:

- CBS goes **silent for 6–12 minutes at a stretch** during Planning and
  Extracting. `CBS.log` not moving does not mean it is stuck; compare
  `TiWorker` CPU across a sample instead.
- Background watcher tasks were stopped three times by the harness. The
  detached installer was unaffected. Poll from the foreground.

### Re-measured, same table as [The finding](#the-finding)

Fresh browser process, so the voice list is not a stale per-process one:

| spoken | before | after |
| --- | --- | --- |
| `en-US` "hello" | 2041 ms | 1955 ms |
| `es-MX` "té" | 1366 ms | 1461 ms |
| `es-MX` "estudiante" | 1843 ms | 1753 ms |
| `es-MX` "hola mamá" | 1666 ms | 1610 ms |
| `zh-CN` 我 | **105 ms** | **1494 ms** |
| `zh-CN` 学生 | **97 ms** | **1551 ms** |
| `zh-CN` 你好 | **93 ms** | **1474 ms** |

Mandarin was silence and is now roughly a second and a half of audio.
`speechSynthesis.getVoices()` returns all 8 voices in both headless and
headed Chromium.

> Gotcha: enumerate with a **patient** poll. A 3-second wait on a cold
> speech stack returned zero voices — including the English ones that
> were there all along — which reads exactly like the bug this document
> is about.

### In the app

- Amber dot on the ⚙: **gone** in both courses.
- "No … voice is installed" notice: **gone** in both.
- Wrong-variety notice: correctly absent (es-MX is the Mexican pack).

### Still not verified

**Nothing has been heard by a human ear.** Every number above is a
duration or an enumeration. The by-ear list in
[What is still not verified](#what-is-still-not-verified) stands, minus
"makes a sound at all" — that one is now measured.

A reboot is pending from the killed first attempt. Both packs reported
`RestartNeeded=False` and the voices work without it, but it is
outstanding.

### Tree re-verified after the install

- `npx vitest run` — 241 passed, 17 files
- `npm run build` — clean
- `npx tsc --noEmit` — clean
- `driver.mjs smoke` — 7/7

The smoke test failed once before this, with a 500 and *"Jest worker
encountered 2 child process exceptions"*. That was a **stale `.next`**,
not a regression: stop the dev server, delete `.next`, restart. Same
trap as the `c5da535` "stuck on rendering" note.
