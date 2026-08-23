"use client";

import { useEffect, useRef } from "react";

// SSOT for the app's keyboard shortcuts. Every surface binds through the
// hooks here, so a key can never mean two things on two pages:
//
//   ← / →         Previous / Next               useArrowNav
//   Space / Enter This screen's main action     useActionKey
//   R             Repeat the audio              useReplayKey
//
// The mapping itself is the pure `shortcutFor` below — the hooks only
// wire it to the window. That is what keeps the meaning of a key in ONE
// testable place instead of in five keydown handlers.
//
// (This file was lib/useArrowNav.ts while arrows were all it held.)

/** What a key press means. Null = not ours; leave the press alone. */
export type Shortcut = "prev" | "next" | "action" | "replay";

/**
 * Everything the mapping needs from a KeyboardEvent, as plain data —
 * so the key map is pure and testable without a DOM.
 */
export interface KeyPress {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  defaultPrevented?: boolean;
  /** Uppercase tag name of the event target, e.g. "INPUT". */
  targetTag?: string;
  targetEditable?: boolean;
}

/**
 * The whole key map, in one pure function.
 *
 * Presses that are never ours: a held modifier (Alt+Left is the
 * browser's Back), a press already handled, and anything typed into a
 * field — the dictionary search keeps its own cursor keys.
 */
export function shortcutFor(e: KeyPress): Shortcut | null {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) {
    return null;
  }
  const tag = e.targetTag;
  if (
    e.targetEditable ||
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT"
  ) {
    return null;
  }
  switch (e.key) {
    case "ArrowLeft":
      return "prev";
    case "ArrowRight":
      return "next";
    case "Enter":
    case " ":
      // A focused button or link already activates on these keys
      // natively. Leaving those presses to the browser is what stops
      // one press firing the action twice.
      return tag === "BUTTON" || tag === "A" ? null : "action";
    case "r":
    case "R":
      // Shift is excluded above, so "R" only arrives via caps lock.
      return "replay";
    default:
      return null;
  }
}

/** Read a real KeyboardEvent into the plain shape shortcutFor takes. */
function read(e: KeyboardEvent): KeyPress {
  const t = e.target as HTMLElement | null;
  return {
    key: e.key,
    altKey: e.altKey,
    ctrlKey: e.ctrlKey,
    metaKey: e.metaKey,
    shiftKey: e.shiftKey,
    defaultPrevented: e.defaultPrevented,
    targetTag: t?.tagName,
    targetEditable: t?.isContentEditable,
  };
}

/**
 * Run `fn` when a key means `want`. Pass undefined for an action this
 * screen cannot do right now; the key then falls through untouched
 * rather than being swallowed.
 *
 * The handler is read through a ref so the window listener binds once
 * and still calls the latest closure — a fresh listener on every render
 * would be a subscribe/unsubscribe per keystroke of state.
 */
function useShortcut(want: Shortcut, fn: (() => void) | undefined) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const run = latest.current;
      if (!run || shortcutFor(read(e)) !== want) return;
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [want]);
}

/** → advances, ← goes back. Omit a direction with nowhere to go. */
export function useArrowNav(
  onPrev: (() => void) | undefined,
  onNext: (() => void) | undefined
) {
  useShortcut("prev", onPrev);
  useShortcut("next", onNext);
}

/**
 * Space or Enter fires this screen's main action — "say it / try again"
 * on a microphone surface, "Keep going" on the star path and the lesson
 * celebration.
 *
 * Bind at most one per screen: the listener is global, so a page with
 * two microphones (the grown-up lesson pages) must leave it unbound —
 * one press must never open two mics.
 */
export function useActionKey(onAction: (() => void) | undefined) {
  useShortcut("action", onAction);
}

/**
 * R repeats the audio this screen just played, the same as tapping its
 * 🔊 button — the one key a learner reaches for most, since hearing a
 * word again is most of what practising a language is.
 *
 * Bind at most one per screen, for the same reason as useActionKey. Pass
 * undefined where repeating would give the answer away: an unflipped
 * flashcard, a build-from-English step.
 */
export function useReplayKey(onReplay: (() => void) | undefined) {
  useShortcut("replay", onReplay);
}
