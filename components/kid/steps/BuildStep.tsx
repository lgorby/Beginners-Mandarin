"use client";

import { useEffect, useState } from "react";
import PicTile from "../PicTile";
import StepShell from "../StepShell";
import { languageOf } from "@/lib/curriculum";
import { speakSentence, speakText } from "@/lib/kidSpeech";
import type { Step } from "@/lib/steps";

/**
 * Deterministic shuffle. Math.random() would differ between the server
 * and client renders and trip a hydration mismatch, as well as making
 * the step untestable.
 */
const scramble = <T,>(items: T[]) => [...items].reverse();

/**
 * A tile in the tray: which word it is, and how it is written in the
 * slot it belongs to. Both are needed. Spanish agreement means one word
 * can appear twice in a sentence at two shapes ("la mamá y el papá"),
 * so a tray of bare refs could not tell those tiles apart — and a
 * placement checked by ref would let "un" drop into a slot that wants
 * "una", which is precisely the mistake this step should catch.
 */
interface Tile {
  ref: string;
  form: string;
}

/** Tap-to-place: far more forgiving for small hands than drag-and-drop. */
export default function BuildStep({
  step,
  onDone,
  onBack,
}: {
  step: Extract<Step, { kind: "BUILD" }>;
  onDone: (r: { correct: boolean; spoken: boolean }) => void;
  onBack?: () => void;
}) {
  const [placed, setPlaced] = useState<Tile[]>([]);
  const [missed, setMissed] = useState(false);
  // step.forms, not surfaceForms(step.answer): a ladder rung is a PREFIX
  // and a prefix can be missing the noun the rest of it agrees with.
  const answer: Tile[] = step.answer.map((ref, i) => ({
    ref,
    form: step.forms[i],
  }));
  const tray = scramble(answer);
  const question = step.en.endsWith("?");

  // A by-ear build says the sentence the child is meant to assemble —
  // without hearing it, "put them in order" is a guessing game, not
  // listening comprehension. The 900ms delay lets the English
  // instruction finish first. A from-English build stays silent: the
  // meaning is the cue (spokenCue below), and hearing the target
  // sentence would hand over the answer.
  useEffect(() => {
    if (step.fromEnglish) return;
    const t = setTimeout(
      () => speakSentence(step.answer, { question, forms: step.forms }),
      900
    );
    return () => clearTimeout(t);
  }, [step.answer, step.forms, step.fromEnglish, question]);

  const solved = placed.length === answer.length;
  // By FORM, not by ref: two tiles of the same word in different shapes
  // are two different tiles, and only one of them fits the next slot.
  const usedCount = (tile: Tile) =>
    placed.filter((p) => p.form === tile.form).length;
  const language = languageOf(step.answer);

  const place = (tile: Tile) => {
    const next = [...placed, tile];
    if (tile.form !== answer[placed.length].form) {
      setMissed(true);
      speakText(tile.form, language);
      return; // wrong slot — the tile simply doesn't stick
    }
    setPlaced(next);
    // The forms off the TILES, not re-derived from the refs: a partly
    // built rung is a prefix of a prefix, and agreement resolved from
    // it would say "un" under a tile that reads "una".
    speakSentence(
      next.map((t) => t.ref),
      {
        question: question && next.length === answer.length,
        forms: next.map((t) => t.form),
      }
    );
  };

  return (
    <StepShell
      kind="BUILD"
      canContinue={solved}
      onBack={onBack}
      // A from-English build passes no replay: the target sentence IS
      // the answer, so R repeats the English cue instead (StepShell's
      // fallback), matching what this step's chrome already speaks.
      onReplay={
        step.fromEnglish
          ? undefined
          : () => speakSentence(step.answer, { question, forms: step.forms })
      }
      onContinue={() => onDone({ correct: !missed, spoken: false })}
      // From-English: the meaning is the cue, exactly like SWAP.
      spokenCue={step.fromEnglish ? step.en : undefined}
    >
      {step.fromEnglish ? (
        // The cue in print, for readers — hidden once the solved
        // celebration line shows it in green below.
        !solved && (
          <p className="text-base text-zinc-500 sm:text-xl">{step.en}</p>
        )
      ) : (
        <button
          type="button"
          onClick={() =>
            speakSentence(step.answer, { question, forms: step.forms })
          }
          className="shrink-0 rounded-full bg-red-50 px-4 py-2 text-2xl sm:px-6 sm:py-3 sm:text-3xl dark:bg-red-950"
          aria-label="Hear the sentence again"
          aria-keyshortcuts="R"
          title="Hear the sentence again (R)"
        >
          🔊
        </button>
      )}

      <div className="flex min-h-[clamp(3.5rem,13dvh,8rem)] flex-wrap items-center justify-center gap-1.5 rounded-3xl border-4 border-dashed border-zinc-300 p-2 sm:gap-2 sm:p-3 dark:border-zinc-700">
        {placed.length === 0 ? (
          <span className="text-sm text-zinc-400 sm:text-lg">
            Tap the pictures in order
          </span>
        ) : (
          placed.map((tile, i) => (
            // Tap a placed tile to take it back down. Later tiles come
            // with it — the sentence is always a left-to-right prefix,
            // so a hole in the middle has no meaning.
            <PicTile
              key={`${tile.ref}-${i}`}
              wordKey={tile.ref}
              form={tile.form}
              size="sm"
              onClick={() => setPlaced(placed.slice(0, i))}
            />
          ))
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
        {tray.map((tile, i) => (
          <PicTile
            key={`${tile.ref}-${i}`}
            wordKey={tile.ref}
            form={tile.form}
            size="md"
            disabled={
              usedCount(tile) >
              tray.filter((t) => t.form === tile.form).length - 1
            }
            speakOnClick={false}
            onClick={() => place(tile)}
          />
        ))}
      </div>

      {solved && step.en && (
        <p className="text-lg font-bold text-green-600 sm:text-2xl">
          🎉 {step.en}
        </p>
      )}
    </StepShell>
  );
}
