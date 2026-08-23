"use client";

import { useState, useSyncExternalStore } from "react";
import KeyHint from "@/components/KeyHint";
import Paged from "@/components/Paged";
import PinyinText from "@/components/PinyinText";
import SpeakButton from "@/components/SpeakButton";
import { speak } from "@/lib/speech";
import { useActionKey, useReplayKey } from "@/lib/shortcuts";
import {
  getSrsSessionServerSnapshot,
  getSrsSessionSnapshot,
  learnedCount,
  rateCurrentCard,
  subscribeSrsSession,
  type Grade,
} from "@/lib/srs";
import { VOCAB } from "@/lib/vocab";

export default function FlashcardsPage() {
  // The SRS session lives in lib/srs.ts, read via useSyncExternalStore —
  // no setState-in-effect, and the server render gets a neutral snapshot
  // so hydration matches (same pattern as the kid path's progress).
  const session = useSyncExternalStore(
    subscribeSrsSession,
    getSrsSessionSnapshot,
    getSrsSessionServerSnapshot,
  );
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const current = VOCAB.find((w) => w.zh === session.queue[0]);

  const rate = (grade: Grade) => {
    rateCurrentCard(grade);
    setFlipped(false);
    setReviewed((r) => r + 1);
  };

  const flip = () => {
    if (!current) return;
    setFlipped(true);
    speak(current.zh, { rate: 0.85 });
  };

  // Space/Enter reveals the card — this screen's one primary action —
  // and R replays it, the same keys as everywhere else. Both are
  // unbound before the flip: R would read the Mandarin answer aloud
  // while the learner is still trying to recall it.
  useActionKey(current && !flipped ? flip : undefined, "Reveal the answer");
  useReplayKey(
    current && flipped ? () => speak(current.zh, { rate: 0.85 }) : undefined,
    "Hear the word again"
  );

  const learned = learnedCount(session.store);

  if (!session.ready) {
    return <p className="text-center text-zinc-400">Loading…</p>;
  }

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col gap-3">
      <div className="shrink-0">
        <h1 className="text-xl font-bold sm:text-3xl">🃏 Flashcard Review</h1>
        <p className="short-hide mt-1 text-sm text-zinc-500">
          See the English, say the Mandarin out loud, then flip to check. Cards
          you miss come back sooner; cards you know come back later —
          that&apos;s spaced repetition, the most proven way to memorize
          vocabulary.
        </p>
      </div>

      <div className="flex shrink-0 justify-between text-sm text-zinc-500">
        <span>📥 Due now: {session.queue.length}</span>
        <span>✅ Reviewed today: {reviewed}</span>
        <span>
          🧠 Learned: {learned}/{VOCAB.length}
        </span>
      </div>

      {!current ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-5xl">🎉</div>
          <p className="mt-3 text-lg font-semibold">All caught up!</p>
          <p className="mt-1 text-sm text-zinc-500">
            No cards are due right now. Do a lesson to learn new words, or come
            back tomorrow.
          </p>
        </div>
      ) : (
        <>
          <div
            role="button"
            tabIndex={0}
            onClick={() => !flipped && flip()}
            // No local onKeyDown: useActionKey above already answers
            // Enter/Space for this screen, and a second handler firing
            // on the focused card spoke the word twice.
            className="flex min-h-0 w-full flex-1 cursor-pointer flex-col rounded-3xl border border-zinc-200 bg-white p-4 text-center shadow-sm transition hover:shadow-md sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
          >
            {/* A flipped card on a phone in landscape is taller than its
                box; it pages rather than scrolls, like everything else. */}
            <Paged className="min-h-0 flex-1">
            <div className="my-auto w-full">
            <div className="text-4xl sm:text-5xl">{current.emoji}</div>
            <div className="mt-2 text-xl font-semibold sm:text-2xl">
              {current.en}
            </div>
            {flipped ? (
              <div className="mt-4 border-t border-dashed border-zinc-300 pt-4 dark:border-zinc-700">
                <div className="text-5xl" lang="zh-CN">
                  {current.zh}
                </div>
                <PinyinText
                  pinyin={current.pinyin}
                  className="mt-1 block text-xl font-medium"
                />
                <div
                  className="mt-2"
                  onClick={(e) => e.stopPropagation()}
                  role="presentation"
                >
                  <SpeakButton text={current.zh} showSlow shortcut />
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-zinc-400">
                Say it in Mandarin, then tap to reveal
                <KeyHint>Space</KeyHint>
              </p>
            )}
            </div>
            </Paged>
          </div>

          {flipped && (
            <div className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => rate("again")}
                className="rounded-xl bg-red-100 py-2 font-semibold text-red-700 sm:py-3 transition hover:bg-red-200 dark:bg-red-950 dark:text-red-300"
              >
                ❌ Again
              </button>
              <button
                type="button"
                onClick={() => rate("good")}
                className="rounded-xl bg-amber-100 py-2 font-semibold text-amber-700 sm:py-3 transition hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
              >
                👍 Good
              </button>
              <button
                type="button"
                onClick={() => rate("easy")}
                className="rounded-xl bg-green-100 py-2 font-semibold text-green-700 sm:py-3 transition hover:bg-green-200 dark:bg-green-950 dark:text-green-300"
              >
                ✨ Easy
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
