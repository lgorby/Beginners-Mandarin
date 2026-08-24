// Feeds a WAV into the browser AS THE MICROPHONE and reports what the
// recognizer wrote down and what the SAY step scored it.
//
// Nothing in an agent's environment can speak, and headless has no mic,
// so this is the only way to exercise REAL speech recognition end to
// end — stubbing the recognizer tests our code but never the thing that
// actually goes wrong. Chromium's --use-file-for-fake-audio-capture
// replaces the microphone with a file.
//
//   powershell -File .../make-wavs.ps1 -Words "té,tay,the"   # make audio
//   node .../hear.mjs <wav-dir-or-file> [lessonId] [stepIndex]
//
// Defaults to the SAY(té) step of the Spanish "bebo" lesson. Find a step
// index with: buildSteps(id).map((s,i)=>i+':'+s.kind)
//
// WAVs must be 16 kHz, 16-bit, mono (make-wavs.ps1 writes that format).
// Run with the dev server up. Launches HEADED: recognition is a cloud
// service and wants a real browser.

import { existsSync, statSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { chromium } from "playwright-core";

const [target, lessonId = "bebo", step = "10"] = process.argv.slice(2);
if (!target || !existsSync(target)) {
  console.error("Pass a .wav file or a directory of them.");
  process.exit(1);
}
const files = statSync(target).isDirectory()
  ? readdirSync(target)
      .filter((f) => f.endsWith(".wav"))
      .map((f) => join(target, f))
  : [target];

const BROWSERS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const executablePath = BROWSERS.find(existsSync);
if (!executablePath) {
  console.error("No Edge/Chrome found in the standard install locations.");
  process.exit(1);
}

for (const wav of files) {
  // A fresh browser per file: the fake capture device is set by a launch
  // flag, so it cannot be changed without relaunching.
  const browser = await chromium.launch({
    executablePath,
    headless: false,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${wav}`,
    ],
  });
  const ctx = await browser.newContext({ permissions: ["microphone"] });
  const page = await ctx.newPage();
  await page.addInitScript(
    ([id, s]) =>
      localStorage.setItem(
        "mandarin-kid-resume-v1",
        JSON.stringify({
          lessonId: id,
          step: Number(s),
          cleanMatches: true,
          allSpoken: true,
        }),
      ),
    [lessonId, step],
  );
  await page.goto(`http://localhost:3000/learn/${lessonId}`, {
    waitUntil: "load",
  });
  await page.getByText("Now you say it").first().waitFor({ timeout: 20000 });
  // Tap 🎤 rather than waiting for hands-free: the file starts playing
  // at page load, so the deliberate tap is what lines the audio up.
  await page.getByLabel("Say it into the microphone").click();
  await page.waitForTimeout(13000); // outlast the 10s retry budget
  const text = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const verdict =
    /(Perfect|You said it|So close|another go|Good trying|didn't hear|No internet)[^←]*/.exec(
      text,
    )?.[0] ?? "(no verdict rendered)";
  console.log(basename(wav).padEnd(16), "->", verdict.trim());
  await browser.close();
}
