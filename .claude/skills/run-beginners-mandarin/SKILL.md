---
name: run-beginners-mandarin
description: Build, run, test, and drive the Beginners-Mandarin Next.js app. Use when asked to start the app, run the dev server, take a screenshot of a page, smoke-test the kid lesson path, or confirm a change works in the running app.
---

A Next.js 16 web app (kid language-learning path + grown-up tools),
developed on Windows. Drive it by starting the dev server and running
`.claude/skills/run-beginners-mandarin/driver.mjs` — a playwright-core
script that uses the machine's installed Edge/Chrome headless (no
browser download). All paths are relative to the repo root.

## Prerequisites

Windows with Node 24+ and Microsoft Edge (preinstalled on Windows;
the driver auto-detects Edge or Chrome in the standard locations).
There is no `chromium-cli` on this machine — the driver fills that role.

## Setup

```powershell
npm install
```

`playwright-core` is a devDependency; nothing in this skill may add a
*runtime* dependency (the portable Windows build must stay lean).

## Run (agent path)

Start the dev server in the background, wait for it to serve:

```bash
npm run dev &
timeout 60 bash -c 'until curl -sf http://localhost:3000 >/dev/null; do sleep 1; done'
```

Then drive it:

```bash
node .claude/skills/run-beginners-mandarin/driver.mjs smoke
node .claude/skills/run-beginners-mandarin/driver.mjs shot learn
```

| command | what it does |
|---|---|
| `smoke` | One real kid-path flow on `/learn/i-am`: warm-up MATCH → solve it by tapping tiles → advance → reload resumes mid-lesson → grown-ups Reset erases the bookmark. Prints `PASS`/`FAIL` per check, exits non-zero on any `FAIL`. |
| `shot <route>` | Screenshot any route — pass it **without** the leading slash (`shot learn`, `shot mandarin-grown-ups`). Omit for the home page. |

Screenshots land in `.claude/skills/run-beginners-mandarin/shots/`
(gitignored). **Look at them** — a blank frame means the page didn't
render. `APP_URL` overrides the base URL (default
`http://localhost:3000`).

Stop the server by killing the port's listener (PowerShell):

```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess -Force
```

## Run (human path)

`npm run dev`, then browse http://localhost:3000. Testing on a real
phone over LAN needs extra setup (allowed dev origins, an insecure-
origin flag for the mic) — see `docs/HANDOFF-2026-08-21-fit-to-viewport.md`.

## Hearing the app (real speech recognition)

Nothing here can speak and headless has no microphone, so stubbing
`SpeechRecognition` tests our code but never the thing that actually goes
wrong. `hear.mjs` replaces the browser's microphone with a WAV file
(Chromium's `--use-file-for-fake-audio-capture`) and reports what the
recognizer wrote down and what the SAY step scored it.

```powershell
powershell -File .claude/skills/run-beginners-mandarin/make-wavs.ps1 -ListVoices
powershell -File .claude/skills/run-beginners-mandarin/make-wavs.ps1 -Words "té,tay,the,day"
node .claude/skills/run-beginners-mandarin/hear.mjs .claude/skills/run-beginners-mandarin/wav
```

`hear.mjs <wav-dir-or-file> [lessonId] [stepIndex]` — defaults to the
SAY(té) step of the Spanish `bebo` lesson (step 10). It launches HEADED
and one browser per file, because the fake capture device is a launch
flag and recognition is a cloud service. Allow ~15s per file.

**`make-wavs.ps1` can only speak with the voices this machine has.** With
no Spanish voice installed it produces an ENGLISH reading of a Spanish
word — which is worth having, because that is exactly what the app plays
to the child in that situation.

## Voices are a real failure mode, and a silent one

Check what the browser actually has before debugging any pronunciation
complaint:

```powershell
Get-ChildItem 'HKLM:\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens' |
  ForEach-Object { (Get-ItemProperty $_.PSPath).'(default)' }
```

If there is no `zh-CN` voice the Mandarin course is **silent** — an
en-US voice hands hanzi back as a ~100ms no-op utterance, against
~1400ms for real speech. If there is no `es-MX` voice, Spanish is read
by an English voice, so the child copies the wrong sounds and
recognition then fails on what they say back. Neither looks like a bug
from the outside. See `docs/HANDOFF-2026-08-23-voices-and-timing.md`.

## Build

Stop the dev server first — it shares `.next/` with the build and the
build goes stale/flaky if both run. Restart it afterwards.

```powershell
npm run build
npx tsc --noEmit   # needs the prior build (Next generates .next/types/)
```

**Delete `.next` before starting `next dev` again.** The build leaves a
PRODUCTION `.next` behind, and `next dev` started on top of it serves a
shell whose chunk URLs do not match what an already-open browser tab
holds. The tab then paints and never finishes hydrating — "stuck on
rendering", no server error (the log shows a clean `GET … 200`), and no
console error. It looks like an app bug and is not one; a fresh browser
context loads the same URL perfectly, which is what makes it so easy to
misdiagnose.

```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess -Force
Remove-Item -Recurse -Force .next
npm run dev        # then HARD-RELOAD any open tab (Ctrl+Shift+R)
```

This bites hardest in a session that alternates dev-server work with
`fit-check` runs, since each fit-check needs a fresh production build.
It is the same root cause as the Jest-worker crash in Troubleshooting
below.

## Test

```powershell
npm test
```

174 tests in 13 files, all passing, ~1s.

## Gotchas

- **Playwright auto-dismisses native dialogs**, so `confirm()` returns
  false and the grown-ups "Reset progress" button silently does
  nothing. Override it first: `page.evaluate(() => { window.confirm =
  () => true; })` (the driver's smoke does this).
- **After a reload mid-lesson the app paints step one, then swaps to
  the resumed step** once `useSyncExternalStore` reads localStorage.
  Wait for the expected step's instruction pill; `networkidle` and
  fixed sleeps race the swap.
- **Git Bash mangles absolute routes**: `shot /learn` arrives as
  `C:/Program Files/Git/learn` (MSYS path conversion). Pass routes
  without the leading slash; the driver detects the mangled form and
  says so.
- **`next dev` rewrites the block at the top of `AGENTS.md`.** Commit
  the change with your work; deleting it only recreates the diff.
- **Plain `node` cannot import `lib/*.ts`** — the modules use
  extensionless imports Node can't resolve. To poke pure logic
  (e.g. `buildSteps`), write a throwaway file under `lib/__tests__/`
  and run it with `npx vitest run <file>`; don't fight the resolver.
- **Headless speech**: localhost is a secure context so the speech
  APIs exist and nothing throws, but there's no audio or mic — SAY
  steps show a Skip button, which is enough to advance.
- The kid-path state lives in localStorage under `mandarin-kid-v1`
  (progress) and `mandarin-kid-resume-v1` (mid-lesson bookmark). The
  driver launches a fresh browser context per run, so every run
  starts clean.

## Troubleshooting

- **`Nothing serving at http://localhost:3000`** (from the driver):
  the dev server isn't up — start it as above.
- **`page.goto: Cannot navigate to invalid URL … Program Files/Git…`**:
  you passed a route with a leading slash from Git Bash. Drop the
  slash or set `MSYS_NO_PATHCONV=1`.
- **`No Edge/Chrome found in the standard install locations`**: edit
  the `BROWSERS` list at the top of the driver with the machine's
  browser path.
- **`Jest worker encountered 2 child process exceptions, exceeding
  retry limit`** (runtime error in the browser): the dev server's
  internal worker crashed — happens when branches are switched or
  merged under a running server and its shared `.next` goes stale.
  Stop the server, `Remove-Item -Recurse -Force .next`, start it again.
- **A page "stuck on rendering"** with a clean `GET … 200` in the
  server log, no console error, and no repro in a fresh browser
  context: same stale `.next`, usually because `next dev` was started
  over a production build. Same fix, plus a hard reload (Ctrl+Shift+R)
  of the open tab — the tab is holding chunk URLs that no longer
  exist. See the note under Build.
