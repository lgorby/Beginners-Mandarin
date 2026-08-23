"use client";

import { useEffect } from "react";
import Paged from "@/components/Paged";
import { STEP_COPY, type Step } from "@/lib/steps";
import { speakEnglish } from "@/lib/speech";
import { useArrowNav, useReplayKey } from "@/lib/shortcuts";

/**
 * The step frame: instruction, spoken cue, Previous arrow, Continue
 * button. The ONLY component that renders this chrome, so the five step
 * components stay thin and cannot drift apart visually. → and ← drive
 * Continue and Previous through lib/shortcuts.ts — the same keys as
 * every grown-up pager — and R repeats the step's audio.
 *
 * The frame is exactly one viewport tall. Instruction pill and the
 * Continue row are fixed-height rails; the step's own content is the
 * only thing that flexes, and it pages inside its box rather than
 * pushing Continue off a short screen. Sizes step down below sm: a
 * phone in landscape has ~390px of height to spend on all of this.
 */
export default function StepShell({
  kind,
  children,
  onContinue,
  onBack,
  canContinue = true,
  continueLabel = "Next",
  tight = false,
  narrate = true,
  spokenCue,
  onReplay,
}: {
  kind: Step["kind"];
  children: React.ReactNode;
  onContinue: () => void;
  /** Go back one step. Omitted on a lesson's first step. */
  onBack?: () => void;
  canContinue?: boolean;
  continueLabel?: string;
  /**
   * Squeeze the gaps between the step's own rows. For SAY, which is the
   * only step carrying a gloss, a microphone AND a result under its
   * picture — four gaps at sm:gap-4 is 64px it does not have.
   */
  tight?: boolean;
  narrate?: boolean;
  /**
   * Extra English spoken after the instruction — the meaning cue the
   * child needs when the exercise itself is ambiguous (SWAP's "Which
   * one fits? Hello, Dad!"). Replayed with the instruction.
   */
  spokenCue?: string;
  /**
   * What R repeats: this step's own 🔊 action, where the target
   * language is meant to be heard. Omit where hearing it would hand
   * over the answer (an unsolved SWAP, a build-from-English) — R then
   * repeats the spoken instruction and cue instead, so the key always
   * does something. A key that is sometimes dead is a key nobody uses.
   */
  onReplay?: () => void;
}) {
  const copy = STEP_COPY[kind];
  const line = spokenCue ? `${copy.text} ${spokenCue}` : copy.text;
  const replay = onReplay ?? (() => speakEnglish(line));

  useArrowNav(onBack, canContinue ? onContinue : undefined, {
    prev: "Back one step",
    next: continueLabel === "Skip" ? "Skip this step" : "Next step",
  });
  useReplayKey(replay, "Hear it again");

  // Speak the instruction: hands and eyes are on the pictures, and a
  // young child follows a spoken cue faster than a read one. (Not
  // because they cannot read it — the English on this screen is there
  // to be read; it is Mandarin and Spanish they cannot.)
  useEffect(() => {
    if (narrate) speakEnglish(line);
  }, [line, narrate]);

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-4 sm:py-4 short:gap-1 short:py-1">
      <button
        type="button"
        onClick={() => speakEnglish(line)}
        className="flex shrink-0 items-center gap-2 rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold sm:px-4 sm:py-2 sm:text-lg short:py-0.5 short:text-sm dark:bg-zinc-800"
      >
        <span aria-hidden>{copy.icon}</span>
        {copy.text}
        <span aria-hidden>🔊</span>
      </button>

      <Paged className="w-full min-h-0 flex-1">
        <div
          className={`my-auto flex w-full flex-col items-center short:gap-1 ${
            tight ? "gap-1 sm:gap-2" : "gap-2 sm:gap-4"
          }`}
        >
          {children}
        </div>
      </Paged>

      <div className="flex w-full max-w-sm shrink-0 items-center gap-2 sm:gap-3">
        {/* The ONLY ← on this screen: one step back. The lesson exit at
            the top of LessonRunner is a 🗺️, not a second arrow — two
            identical arrows doing different things read as a mistake. */}
        <button
          type="button"
          onClick={onBack}
          disabled={!onBack}
          aria-label="Back to the last step"
          aria-keyshortcuts="ArrowLeft"
          title="Back one step (←)"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-zinc-200 bg-white text-xl font-bold transition active:scale-95 disabled:opacity-30 sm:h-16 sm:w-16 sm:text-2xl short:h-10 short:w-10 short:text-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          ←
        </button>
        <button
          type="button"
          onClick={onContinue}
          disabled={!canContinue}
          aria-keyshortcuts="ArrowRight"
          title={`${continueLabel} (→)`}
          className="flex-1 rounded-full bg-red-600 px-6 py-3 text-lg font-bold text-white transition active:scale-95 disabled:bg-zinc-300 sm:px-8 sm:py-4 sm:text-xl short:py-2 short:text-base dark:disabled:bg-zinc-700"
        >
          {continueLabel}
        </button>
      </div>
    </div>
  );
}
