"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LANGUAGES } from "@/lib/languages";
import { PROGRESS_KEY, reloadProgress } from "@/lib/progress";
import { clearResume } from "@/lib/resume";
import {
  effectiveVoiceFor,
  normTag,
  rankedVoiceTag,
  subscribeVoices,
  voiceWarningKind,
} from "@/lib/speech";
import { setPinyinVisible } from "@/lib/pinyinPref";
import { setGentleTones } from "@/lib/tonePref";
import { usePinyinVisible } from "./usePinyinVisible";
import { useGentleTones } from "../useGentleTones";
import { useKidLang } from "./useKidLang";
import LangSwitch from "./LangSwitch";

export default function ParentSettings() {
  const [open, setOpen] = useState(false);
  const visible = usePinyinVisible();
  const gentle = useGentleTones("kid");
  const lang = useKidLang();
  const language = LANGUAGES[lang];
  // The tag of the voice speak() would actually use ("" = none at all),
  // the grown-up's saved choice included — a warning computed from the
  // automatic ranking alone said "es-MX" while the app spoke es-ES.
  // Voices load async in some browsers; the voiceschanged subscription
  // re-reads once they arrive. Server renders assume the right voice
  // exists so no warning flashes on a healthy machine.
  const voiceTag = useSyncExternalStore(
    subscribeVoices,
    () => {
      const v = effectiveVoiceFor(
        language.speechLang,
        language.preferredVoices,
        language.wrongVarietyVoices,
      );
      return v ? normTag(v.lang) : "";
    },
    () => language.speechLang.toLowerCase(),
  );
  const voiceInstalled = voiceTag !== "";
  // The best-ranked voice for this language, blind to any saved
  // preference — diffed against voiceTag below to tell "nothing better
  // is installed" apart from "a grown-up picked the wrong one on
  // purpose" in the voice picker.
  const rankedTag = useSyncExternalStore(
    subscribeVoices,
    () =>
      rankedVoiceTag(
        language.speechLang,
        language.preferredVoices,
        language.wrongVarietyVoices,
      ),
    () => language.speechLang.toLowerCase(),
  );
  // Which wrong-variety warning (if any) to show. Installing a voice
  // pack can't fix a case where a grown-up's saved choice overrode a
  // ranking that would have picked correctly — the two need different
  // remedies, so the settings warning has to tell them apart.
  const voiceWarning = voiceWarningKind(
    voiceTag,
    rankedTag,
    language.wrongVarietyVoices ?? [],
  );

  return (
    <>
      {/* Inline, not `fixed bottom-4 right-4`: floating there it sat on
          top of whatever the primary action was on a short screen.
          StarPath puts it in its header row instead. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          voiceInstalled
            ? "Settings for grown-ups"
            : "Settings for grown-ups — no voice installed for this language"
        }
        className="relative shrink-0 rounded-full bg-white/90 p-2 text-lg shadow-sm dark:bg-zinc-800/90"
      >
        ⚙️
        {/* A warning nobody opens the sheet to find is not a warning.
            Silence is the one fault a child cannot describe, so the dot
            is the only thing on the map that says "look in here". */}
        {!voiceInstalled && (
          <span
            aria-hidden
            className="absolute top-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-amber-500 dark:border-zinc-800"
          />
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-2 sm:p-4">
          {/* The sheet is the one thing here allowed its own scroll: on a
              phone in landscape the voice warnings alone outrun 390px. */}
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 dark:bg-zinc-900">
            <h2 className="text-xl font-bold">For grown-ups</h2>

            <div className="mt-4">
              <span className="block">
                Language
                <span className="block text-sm text-zinc-500">
                  Each language has its own path and its own stars.
                </span>
              </span>
              <div className="mt-2">
                <LangSwitch />
              </div>
            </div>

            {/* NOT gated on voicePack. Mandarin had no pack name, so a
                machine with no Chinese voice said nothing at all — and an
                English voice hands hanzi back as silence, which is the
                one failure a child cannot report. A warning that needs a
                field to be filled in is a warning that goes missing. */}
            {!voiceInstalled && (
              <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                🔇 No {language.name} voice is installed. Words are read by a
                stand-in voice, so they sound wrong — and{" "}
                {language.code === "zh" ? "characters" : "some words"} may not
                be read aloud at all.
                {language.voicePack ? (
                  <>
                    {" "}
                    In Windows: Settings → Time &amp; Language → Speech → Add
                    voices → <strong>{language.voicePack}</strong>, then restart
                    the browser.
                  </>
                ) : null}
              </p>
            )}

            {language.voicePack &&
              voiceInstalled &&
              voiceWarning === "install" && (
                <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  🗣️ Only a European {language.name} voice is installed, so
                  words sound Castilian (&ldquo;gracias&rdquo; like
                  &ldquo;grathias&rdquo;) — this course teaches Latin American{" "}
                  {language.name}. In Windows: Settings → Time &amp; Language →
                  Speech → Add voices → <strong>{language.voicePack}</strong>,
                  then restart the browser.
                </p>
              )}

            {language.voicePack && voiceWarning === "picker" && (
              <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                🗣️ The {language.name} voice chosen in the Voice picker is a
                European one, so words sound Castilian (&ldquo;gracias&rdquo;
                like &ldquo;grathias&rdquo;) — this course teaches Latin
                American {language.name}. The Voice picker sits bottom-right on
                the grown-up pages (
                <Link href={language.grownUpsPath} className="underline">
                  open them below
                </Link>
                ) — choose a different voice there to fix it everywhere, the
                kids&apos; lessons included.
              </p>
            )}

            {lang === "zh" && (
              <>
                <label className="mt-4 flex items-center justify-between gap-4">
                  <span>
                    Show pinyin
                    <span className="block text-sm text-zinc-500">
                      Off by default — young children read the picture, not the
                      spelling.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={(e) => setPinyinVisible(e.target.checked)}
                    className="h-6 w-6"
                  />
                </label>

                <label className="mt-4 flex items-center justify-between gap-4">
                  <span>
                    Gentle tones
                    <span className="block text-sm text-zinc-500">
                      On by default — young children earn the win with the right
                      sounds, and tones are coached playfully. Turn off to
                      require correct tones for a &quot;Perfect&quot;.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={gentle}
                    onChange={(e) => setGentleTones("kid", e.target.checked)}
                    className="h-6 w-6"
                  />
                </label>
              </>
            )}

            <Link
              href={language.grownUpsPath}
              className="mt-4 block rounded-2xl bg-zinc-100 px-4 py-3 text-center font-semibold dark:bg-zinc-800"
            >
              {language.grownUpsLabel}
            </Link>

            <button
              type="button"
              onClick={() => {
                if (
                  !confirm("Erase all stars (every language) and start over?")
                )
                  return;
                localStorage.removeItem(PROGRESS_KEY);
                reloadProgress(); // drop the cached snapshot; the map re-renders
                clearResume(); // and forget any place held inside a lesson
                setOpen(false);
              }}
              className="mt-3 w-full rounded-2xl px-4 py-3 text-sm text-red-600"
            >
              Reset progress
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-2 w-full rounded-2xl bg-red-600 px-4 py-3 font-bold text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
