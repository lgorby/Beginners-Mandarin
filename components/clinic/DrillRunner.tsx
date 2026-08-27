"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import MicPractice from "@/components/MicPractice";
import Paged from "@/components/Paged";
import SpeakButton from "@/components/SpeakButton";
import { LANGUAGES } from "@/lib/languages";
import { speak } from "@/lib/speech";
import { useArrowNav } from "@/lib/shortcuts";
import { buildDrills, unitById, type Drill } from "@/lib/clinic/drills";
import {
  getClinicServerSnapshot,
  getClinicSnapshot,
  markDone,
  markPlace,
  resumeAt,
  saveClinicProgress,
  subscribeClinic,
} from "@/lib/clinic/progress";

const es = LANGUAGES.es;
const voice = {
  lang: es.speechLang,
  voicePrefer: es.preferredVoices,
  voiceAvoid: es.wrongVarietyVoices,
};

/**
 * Works one clinical unit, one exercise at a time.
 *
 * Unlike the kid path's lesson runner there is no scoring and no stars:
 * an adult studying for their own shift does not need to be graded, and
 * a gate would only stop them reaching the unit they need tonight. What
 * IS kept is the place, so a unit abandoned halfway comes back where it
 * was left.
 */
export default function DrillRunner({ unitId }: { unitId: string }) {
  const unit = unitById(unitId)!;
  const drills = useMemo(() => buildDrills(unitId), [unitId]);

  const router = useRouter();
  const progress = useSyncExternalStore(
    subscribeClinic,
    getClinicSnapshot,
    getClinicServerSnapshot,
  );
  // The server snapshot is empty, so the first paint is drill one and
  // useSyncExternalStore moves to the saved place after hydration —
  // the same pattern as the kid path's resume bookmark.
  const saved = Math.min(resumeAt(progress, unitId), drills.length - 1);
  const [ahead, setAhead] = useState(0);
  const index = Math.min(Math.max(saved, ahead), drills.length - 1);
  const drill = drills[index];
  const last = index === drills.length - 1;

  const go = (to: number) => {
    const next = Math.max(0, Math.min(to, drills.length - 1));
    setAhead(next);
    saveClinicProgress(markPlace(progress, unitId, next));
  };
  const finish = () => saveClinicProgress(markDone(progress, unitId));

  useArrowNav(
    index > 0 ? () => go(index - 1) : undefined,
    // The Finish button below is a Link, so a CLICK gets the leaving for
    // free and onClick only has to mark the unit done. → has no such
    // help: without the push it would bank the unit and leave you
    // staring at the same exercise, which reads as the key doing
    // nothing at all.
    () => {
      if (!last) return go(index + 1);
      finish();
      router.push("/healthcare");
    },
    { next: last ? "Finish this unit" : "Next exercise" }
  );

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col gap-3 short:gap-1.5">
      <div className="flex shrink-0 items-center gap-3">
        <Link
          href="/healthcare"
          className="shrink-0 text-sm text-zinc-500 hover:underline"
          aria-label="Back to the units"
        >
          ← Units
        </Link>
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
          role="progressbar"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={drills.length}
          aria-label={`Exercise ${index + 1} of ${drills.length}`}
        >
          <div
            className="h-full rounded-full bg-teal-600 transition-all"
            style={{ width: `${((index + 1) / drills.length) * 100}%` }}
          />
        </div>
        <span className="shrink-0 text-xs tabular-nums text-zinc-500">
          {index + 1}/{drills.length}
        </span>
      </div>

      <p
        className={`shrink-0 text-center text-sm font-semibold text-zinc-500 short:text-xs ${
          // On a microphone drill the card below carries its own
          // instruction, so this line is the cheapest height to give up
          // on a short screen — and the only one that says nothing new.
          drill.kind === "SAY" || drill.kind === "RECALL" ? "short-hide" : ""
        }`}
      >
        <span className="mr-1" aria-hidden>
          {COPY[drill.kind].icon}
        </span>
        {COPY[drill.kind].text}
      </p>

      <Paged className="min-h-0 flex-1">
        {/* Keyed on the index so every exercise starts fresh — a picked
            answer must never survive into the next one. */}
        <DrillCard key={index} drill={drill} />
      </Paged>

      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          className="rounded-full border-2 border-zinc-200 px-5 py-2.5 font-semibold disabled:opacity-30 short:py-1.5 dark:border-zinc-700"
          title="Previous (←)"
          aria-keyshortcuts="ArrowLeft"
        >
          ←
        </button>
        {last ? (
          <Link
            href="/healthcare"
            onClick={finish}
            className="flex-1 rounded-full bg-teal-600 px-6 py-2.5 text-center font-bold text-white short:py-1.5"
            title="Finish (→)"
            aria-keyshortcuts="ArrowRight"
          >
            Finish this unit
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => go(index + 1)}
            className="flex-1 rounded-full bg-teal-600 px-6 py-2.5 font-bold text-white short:py-1.5"
            title="Next (→)"
            aria-keyshortcuts="ArrowRight"
          >
            Next
          </button>
        )}
      </div>

      {/* Which unit you are in is the first thing to go: the header
          already says Healthcare and the progress bar says how far. */}
      <p className="short-hide shrink-0 truncate text-center text-xs text-zinc-400">
        {unit.icon} {unit.title}
      </p>
    </div>
  );
}

/** SSOT for what each exercise asks. */
const COPY: Record<Drill["kind"], { icon: string; text: string }> = {
  HEAR: { icon: "👂", text: "Listen" },
  SAY: { icon: "🎤", text: "Now you say it" },
  PICK: { icon: "🧠", text: "What does it mean?" },
  SLOT: { icon: "🧩", text: "Which one goes in the gap?" },
  RECALL: { icon: "💬", text: "Say it in Spanish — no peeking" },
};

function DrillCard({ drill }: { drill: Drill }) {
  switch (drill.kind) {
    case "HEAR":
      return <Hear drill={drill} />;
    case "SAY":
      return (
        <MicPractice target={drill.es} en={drill.en} lang="es" keyboard />
      );
    case "PICK":
      return <Pick drill={drill} />;
    case "SLOT":
      return <Slot drill={drill} />;
    case "RECALL":
      return <Recall drill={drill} />;
  }
}

/**
 * Type size for a phrase, by how long it is.
 *
 * The kid path's tiles hold one word; these hold a sentence, and the
 * longest — "Puede sentir como si estuviera orinando, pero no es así."
 * — is fifty-eight characters. At a fixed sm:text-4xl that wrapped to
 * three lines and pushed its own English gloss onto a second page.
 * `short:` caps it again for a landscape phone, where the rails have
 * already given up everything they can.
 */
function phraseSize(text: string): string {
  if (text.length > 44) return "text-lg sm:text-2xl short:text-base";
  if (text.length > 24) return "text-xl sm:text-3xl short:text-lg";
  return "text-2xl sm:text-4xl short:text-xl";
}

function Hear({ drill }: { drill: Extract<Drill, { kind: "HEAR" }> }) {
  // Plays on arrival, the way every first-exposure step in this app
  // does. The 600ms delay keeps it from colliding with the click that
  // navigated here.
  useEffect(() => {
    const t = setTimeout(() => speak(drill.es, voice), 600);
    return () => clearTimeout(t);
  }, [drill.es]);

  return (
    <div className="my-auto flex flex-col items-center gap-4 text-center short:gap-2">
      <p className={`${phraseSize(drill.es)} font-bold`} lang="es">
        {drill.es}
      </p>
      <SpeakButton
        text={drill.es}
        size="lg"
        showSlow
        {...voice}
        shortcut={false}
      />
      <p className="text-lg text-zinc-500 sm:text-xl">{drill.en}</p>
      {drill.note && <Note text={drill.note} />}
    </div>
  );
}

function Pick({ drill }: { drill: Extract<Drill, { kind: "PICK" }> }) {
  const [picked, setPicked] = useState<string | null>(null);
  const solved = picked === drill.en;
  useEffect(() => {
    const t = setTimeout(() => speak(drill.es, voice), 600);
    return () => clearTimeout(t);
  }, [drill.es]);

  return (
    <div className="my-auto flex flex-col items-center gap-4 short:gap-2">
      {/* The Spanish stays hidden until it is answered — this exercise
          is listening, and printing it would make it reading. */}
      <SpeakButton text={drill.es} size="lg" showSlow {...voice} />
      {solved && (
        <p className={`${phraseSize(drill.es)} font-bold`} lang="es">
          {drill.es}
        </p>
      )}
      <div className="flex w-full flex-col gap-2">
        {drill.choices.map((choice) => (
          <Choice
            key={choice}
            label={choice}
            state={
              picked === null
                ? "open"
                : choice === drill.en
                  ? "right"
                  : choice === picked
                    ? "wrong"
                    : "dim"
            }
            onClick={() => setPicked(choice)}
          />
        ))}
      </div>
    </div>
  );
}

function Slot({ drill }: { drill: Extract<Drill, { kind: "SLOT" }> }) {
  const [picked, setPicked] = useState<string | null>(null);
  const solved = picked === drill.answer;

  return (
    <div className="my-auto flex flex-col items-center gap-4 short:gap-2">
      <p className="text-center text-lg text-zinc-500 sm:text-xl short:text-sm">
        {drill.en}
      </p>
      <p
        className={`text-center font-bold ${phraseSize(solved ? drill.es : drill.frame)}`}
        lang="es"
      >
        {solved ? drill.es : drill.frame}
      </p>
      {solved && <SpeakButton text={drill.es} size="lg" showSlow {...voice} />}
      <div className="flex w-full flex-col gap-2">
        {drill.choices.map((choice) => (
          <Choice
            key={choice}
            label={choice}
            lang="es"
            state={
              picked === null
                ? "open"
                : choice === drill.answer
                  ? "right"
                  : choice === picked
                    ? "wrong"
                    : "dim"
            }
            onClick={() => setPicked(choice)}
          />
        ))}
      </div>
    </div>
  );
}

function Recall({ drill }: { drill: Extract<Drill, { kind: "RECALL" }> }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="my-auto flex flex-col items-center gap-4 short:gap-2">
      <p className={`text-center font-bold ${phraseSize(drill.en)}`}>
        {drill.en}
      </p>
      {shown ? (
        // Only once they have tried: revealing first turns the hardest
        // exercise in the course back into the easiest.
        <MicPractice target={drill.es} en={drill.en} lang="es" keyboard />
      ) : (
        <button
          type="button"
          onClick={() => setShown(true)}
          className="rounded-full bg-teal-600 px-6 py-3 font-bold text-white"
        >
          Say it out loud, then reveal
        </button>
      )}
    </div>
  );
}

function Choice({
  label,
  state,
  lang,
  onClick,
}: {
  label: string;
  state: "open" | "right" | "wrong" | "dim";
  lang?: string;
  onClick: () => void;
}) {
  const style = {
    open: "border-zinc-200 hover:border-teal-400 dark:border-zinc-700",
    right: "border-green-500 bg-green-50 dark:bg-green-950",
    wrong: "border-amber-500 bg-amber-50 dark:bg-amber-950",
    dim: "border-zinc-200 opacity-40 dark:border-zinc-700",
  }[state];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={state !== "open"}
      lang={lang}
      className={`w-full rounded-2xl border-4 bg-white px-4 py-3 text-left text-lg font-semibold transition active:scale-[0.99] short:border-2 short:py-1 short:text-sm dark:bg-zinc-900 ${style}`}
    >
      {label}
    </button>
  );
}

/**
 * A clinical or grammar note. Shown, never spoken.
 *
 * Collapsed by default, because these are long and the phrase is the
 * exercise: the allergy note alone took 110px, which at 844x390 pushed
 * the phrase it explains onto a second page. <details> gives the
 * disclosure, the keyboard behaviour and the accessibility for free.
 */
export function Note({ text }: { text: string }) {
  return (
    <details className="max-w-prose rounded-2xl bg-amber-50 px-4 py-2 text-left text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
      <summary className="cursor-pointer font-semibold marker:text-amber-500">
        <span className="mr-1" aria-hidden>
          💡
        </span>
        Worth knowing
      </summary>
      <p className="mt-2">{text}</p>
    </details>
  );
}
