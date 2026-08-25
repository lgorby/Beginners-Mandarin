"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionKey } from "@/lib/shortcuts";
import LegendButton from "@/components/LegendButton";
import Paged from "@/components/Paged";
import PicTile from "./PicTile";
import ParentSettings from "./ParentSettings";
import { stagesFor, type KidStage } from "@/lib/curriculum";
import {
  currentLessonId,
  currentStageId,
  getProgressServerSnapshot,
  getProgressSnapshot,
  isUnlocked,
  stageDone,
  stageStars,
  starsFor,
  subscribeProgress,
} from "@/lib/progress";
import { useKidLang } from "./useKidLang";

export default function StarPath() {
  // Progress lives in localStorage. useSyncExternalStore reads it without
  // calling setState inside an effect (see MicPractice.tsx:53) and serves
  // server renders a neutral snapshot, so hydration matches.
  const progress = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getProgressServerSnapshot,
  );
  const lang = useKidLang();
  const stages = stagesFor(lang);

  const current = currentLessonId(progress, lang);
  const currentStage = stages.find(
    (s) => s.id === currentStageId(progress, lang),
  )!;
  const currentLesson = currentStage.lessons.find((l) => l.id === current)!;
  const finished = stages.every((s) =>
    s.lessons.every((l) => progress.completed[l.id]),
  );

  // Which stage the map is SHOWING, which is not always the one the
  // child is in — the road ahead is browsable. Null means "follow the
  // child", and because the fallback runs on every render there is no
  // effect to keep the two in step: finishing a stage moves the map on,
  // and a browsed id belonging to the other language (the ⚙️ flag chips
  // switch it underneath us) simply stops matching and falls back.
  const [browsing, setBrowsing] = useState<string | null>(null);
  const shown = stages.find((s) => s.id === browsing) ?? currentStage;
  const shownIndex = stages.indexOf(shown);

  // Enter/Space = the page's one primary action, the "Keep going" card.
  const router = useRouter();
  useActionKey(() => router.push(`/learn/${current}`), "Start the lesson");

  return (
    // The map is a list of N lessons, so it is the one kid screen that
    // cannot promise to fit: Home row, "keep going" card and the stage
    // rail are fixed rails, and the list pages with ‹ › when it
    // overflows. The page itself never scrolls.
    <main className="mx-auto flex w-full min-h-0 max-w-md flex-1 flex-col gap-3 px-4 py-3 sm:max-w-3xl lg:max-w-5xl">
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:underline"
        >
          ← Home
        </Link>
        <span className="ml-auto flex items-center gap-1">
          <LegendButton className="h-9 w-9 text-sm" />
          <ParentSettings />
        </span>
      </div>

      <Link
        href={`/learn/${current}`}
        className="flex shrink-0 items-center gap-3 rounded-3xl bg-red-600 p-3 text-white shadow-lg sm:gap-4 sm:p-5"
      >
        <span className="text-3xl sm:text-5xl" aria-hidden>
          {finished ? "🔁" : "▶️"}
        </span>
        <span>
          <span className="block text-sm opacity-80">
            {finished ? "Play again" : "Keep going"}
          </span>
          <span className="block text-xl font-bold sm:text-2xl">
            {currentLesson.title}
          </span>
        </span>
      </Link>

      {/* A one-stage course is a plain list of lessons, and this rail
          would say nothing the list does not already show — so it costs
          the height budget nothing until a course really has stages. */}
      {stages.length > 1 && (
        <StageRail
          stage={shown}
          index={shownIndex}
          count={stages.length}
          isCurrent={shown.id === currentStage.id}
          done={stageDone(progress, shown)}
          stars={stageStars(progress, shown)}
          onGo={(delta) => setBrowsing(stages[shownIndex + delta].id)}
        />
      )}

      {/* A grid, not a column: ten lessons stacked is four screens even
          on a desktop, and the map is meant to be seen at a glance. */}
      <Paged className="min-h-0 flex-1">
        <ol className="grid auto-rows-min grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.lessons.map((lesson) => {
            const unlocked = isUnlocked(progress, lesson.id);
            const stars = starsFor(progress, lesson.id);
            const row = (
              <span className="flex w-full items-center gap-3 rounded-3xl border-4 border-zinc-200 bg-white p-2 sm:gap-4 sm:p-3 dark:border-zinc-700 dark:bg-zinc-900">
                <PicTile
                  wordKey={lesson.icon}
                  size="sm"
                  showText={false}
                  speakOnClick={false}
                />
                <span className="flex-1 text-left">
                  <span className="block font-bold sm:text-lg">
                    {lesson.title}
                  </span>
                  <span className="text-lg" aria-label={`${stars} of 3 stars`}>
                    {"⭐".repeat(stars)}
                    <span className="opacity-20">{"⭐".repeat(3 - stars)}</span>
                  </span>
                </span>
                {!unlocked && (
                  <span className="pr-2 text-2xl opacity-40" aria-hidden>
                    🔒
                  </span>
                )}
              </span>
            );
            return (
              <li key={lesson.id}>
                {unlocked ? (
                  <Link href={`/learn/${lesson.id}`} className="block">
                    {row}
                  </Link>
                ) : (
                  <span className="block opacity-50" aria-disabled>
                    {row}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </Paged>
    </main>
  );
}

/**
 * Which stage the map is showing, and the way to the next and previous
 * one. The arrows browse; they do not unlock anything — a lesson's own
 * 🔒 still decides what can be opened, so looking ahead is safe.
 *
 * Sized with `short:`, not `sm:`: this screen is bounded by viewport
 * HEIGHT (844×390 landscape is the tight case), and a rail that grows
 * on a wide-but-short window takes the room the lesson grid needs.
 */
function StageRail({
  stage,
  index,
  count,
  isCurrent,
  done,
  stars,
  onGo,
}: {
  stage: KidStage;
  index: number;
  count: number;
  isCurrent: boolean;
  done: number;
  stars: number;
  onGo: (delta: number) => void;
}) {
  const arrow =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-zinc-200 text-lg disabled:opacity-25 short:h-7 short:w-7 short:text-base dark:border-zinc-700";
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-3xl bg-zinc-100 p-2 short:p-1 dark:bg-zinc-800">
      <button
        type="button"
        className={arrow}
        onClick={() => onGo(-1)}
        disabled={index === 0}
        aria-label="Previous part"
      >
        ‹
      </button>
      <div className="min-w-0 flex-1 text-center">
        <p className="truncate font-bold sm:text-lg short:text-sm">
          {stage.title}
          {!isCurrent && (
            <span className="ml-1 text-xs font-normal opacity-50">
              (part {index + 1} of {count})
            </span>
          )}
        </p>
        {/* The goal line is for the grown-up; the child reads the stars. */}
        <p className="truncate text-xs text-zinc-500 short-hide">{stage.goal}</p>
        <p className="text-xs text-zinc-500">
          {done}/{stage.lessons.length} lessons · ⭐ {stars}
        </p>
      </div>
      <button
        type="button"
        className={arrow}
        onClick={() => onGo(1)}
        disabled={index === count - 1}
        aria-label="Next part"
      >
        ›
      </button>
    </div>
  );
}
