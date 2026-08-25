"use client";

import { useEffect, useState } from "react";
import PicTile from "../PicTile";
import SentenceRow from "../SentenceRow";
import StepShell from "../StepShell";
import { languageOf } from "@/lib/curriculum";
import { speakSentence, speakText } from "@/lib/kidSpeech";
import type { Step } from "@/lib/steps";

/**
 * Two shapes of one word — un / una, pequeño / pequeña — told apart by
 * ear.
 *
 * The one step that MUST speak its target sentence before it is solved,
 * which is the opposite of SWAP's rule. SWAP hides the sentence because
 * saying it would name the missing word out of a set of different
 * words. Here both choices ARE the same word, sharing one picture, so
 * hearing the sentence gives nothing away — it IS the exercise. Without
 * the audio there is no information on the screen at all to choose on,
 * and the step would be a coin flip.
 */
export default function ShapeStep({
  step,
  onDone,
  onBack,
}: {
  step: Extract<Step, { kind: "SHAPE" }>;
  onDone: (r: { correct: boolean; spoken: boolean }) => void;
  onBack?: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [missed, setMissed] = useState(false);
  const solved = picked === step.answer;
  const language = languageOf(step.sentence);
  const question = step.en.endsWith("?");
  const say = () => speakSentence(step.sentence, { question });

  // The 900ms delay lets the English instruction finish first, exactly
  // as MEET and MATCH do.
  useEffect(() => {
    const t = setTimeout(
      () => speakSentence(step.sentence, { question }),
      900,
    );
    return () => clearTimeout(t);
  }, [step.sentence, question]);

  return (
    <StepShell
      kind="SHAPE"
      canContinue={solved}
      onBack={onBack}
      onReplay={say}
      onContinue={() => onDone({ correct: !missed, spoken: false })}
      // The meaning, as ever — but here it deliberately does NOT give
      // the answer away: "I want a red flower" is true of both endings,
      // and only the sound tells them apart.
      spokenCue={step.en}
    >
      {!solved && (
        <p className="text-base text-zinc-500 sm:text-xl">{step.en}</p>
      )}

      <SentenceRow
        words={step.sentence}
        blankAt={solved ? undefined : step.blankAt}
      />

      <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
        {step.choices.map((choice) => (
          // Every tile is the SAME word — only `form` differs, so the
          // picture is identical on purpose and the ending is the only
          // thing to go on.
          <PicTile
            key={choice}
            wordKey={step.sentence[step.blankAt]}
            form={choice}
            size="md"
            disabled={solved}
            selected={solved && choice === step.answer}
            speakOnClick={false}
            onClick={() => {
              setPicked(choice);
              if (choice === step.answer) say();
              else {
                setMissed(true);
                speakText(choice, language);
              }
            }}
          />
        ))}
      </div>

      {solved ? (
        <p className="text-lg font-bold text-green-600 sm:text-2xl">
          🎉 {step.en}
        </p>
      ) : (
        picked && (
          <p className="text-lg font-bold text-amber-600 sm:text-2xl">
            Listen again 👂
          </p>
        )
      )}
    </StepShell>
  );
}
