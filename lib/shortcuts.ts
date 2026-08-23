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
export type Shortcut = "prev" | "next" | "action" | "replay" | "help";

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
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) {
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
  // "?" is Shift+/ on most layouts, so it is the one shortcut a held
  // Shift must not disqualify. Anything else with Shift down is someone
  // selecting text or reaching for a browser shortcut, never us.
  if (e.key === "?") return "help";
  if (e.shiftKey) return null;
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

// --- Which shortcuts THIS screen actually has ---------------------------
//
// A legend that lists a key doing nothing here is worse than no legend,
// so nothing is written down twice: every hook registers what it bound
// while it is bound, and components/ShortcutLegend.tsx renders the live
// set. A key that is unbound right now — replay on an unflipped
// flashcard, the action key mid-lesson — simply is not listed.

/** How each key is written, and what it does when nothing says better. */
export const SHORTCUT_KEYS: Record<Shortcut, string> = {
  prev: "←",
  next: "→",
  action: "Space",
  replay: "R",
  help: "?",
};

const DEFAULT_MEANS: Record<Shortcut, string> = {
  prev: "Go back",
  next: "Go on",
  action: "Do this screen's main thing",
  replay: "Hear it again",
  help: "Show these shortcuts",
};

/** The order a legend reads in: move through, act, listen, then help. */
const ORDER: Shortcut[] = ["prev", "next", "action", "replay", "help"];

export interface ActiveShortcut {
  shortcut: Shortcut;
  /** The key itself, e.g. "←". */
  keys: string;
  /** What it does HERE — the binder's own words where it gave any. */
  means: string;
}

let nextBindingId = 0;
const bindings = new Map<number, { want: Shortcut; label?: string }>();
const shortcutListeners = new Set<() => void>();
const NO_SHORTCUTS: ActiveShortcut[] = [];
let shortcutSnapshot: ActiveShortcut[] = NO_SHORTCUTS;

function computeActive(): ActiveShortcut[] {
  const labels = new Map<Shortcut, string>();
  for (const { want, label } of bindings.values()) {
    // First binding to name itself wins; a later anonymous one cannot
    // blank a good label out from under it.
    if (!labels.get(want)) labels.set(want, label ?? "");
  }
  return ORDER.filter((s) => labels.has(s)).map((shortcut) => ({
    shortcut,
    keys: SHORTCUT_KEYS[shortcut],
    means: labels.get(shortcut) || DEFAULT_MEANS[shortcut],
  }));
}

/**
 * Recompute, and emit ONLY on a real change. useSyncExternalStore
 * compares snapshots by reference, so handing back a fresh array every
 * time anything mounts would re-render forever.
 */
function publishShortcuts() {
  const next = computeActive();
  const same =
    next.length === shortcutSnapshot.length &&
    next.every(
      (s, i) =>
        s.shortcut === shortcutSnapshot[i].shortcut &&
        s.means === shortcutSnapshot[i].means
    );
  if (same) return;
  shortcutSnapshot = next;
  for (const listener of shortcutListeners) listener();
}

export function subscribeShortcuts(cb: () => void): () => void {
  shortcutListeners.add(cb);
  return () => {
    shortcutListeners.delete(cb);
  };
}

export const getShortcutsSnapshot = () => shortcutSnapshot;
/** The server knows nothing about a keyboard; it renders no legend. */
export const getShortcutsServerSnapshot = () => NO_SHORTCUTS;

/**
 * Run `fn` when a key means `want`. Pass undefined for an action this
 * screen cannot do right now; the key then falls through untouched
 * rather than being swallowed, and drops out of the legend.
 *
 * `label` is what the legend should say this key does here ("Say it
 * into the microphone" beats "Do this screen's main thing").
 *
 * The handler is read through a ref so the window listener binds once
 * and still calls the latest closure — a fresh listener on every render
 * would be a subscribe/unsubscribe per keystroke of state.
 */
function useShortcut(
  want: Shortcut,
  fn: (() => void) | undefined,
  label?: string
) {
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

  const bound = Boolean(fn);
  useEffect(() => {
    if (!bound) return;
    const id = nextBindingId++;
    bindings.set(id, { want, label });
    publishShortcuts();
    return () => {
      bindings.delete(id);
      publishShortcuts();
    };
  }, [want, bound, label]);
}

/**
 * → advances, ← goes back. Omit a direction with nowhere to go.
 * `labels` name the two moves for the legend ("Back one step").
 */
export function useArrowNav(
  onPrev: (() => void) | undefined,
  onNext: (() => void) | undefined,
  labels?: { prev?: string; next?: string }
) {
  useShortcut("prev", onPrev, labels?.prev);
  useShortcut("next", onNext, labels?.next);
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
export function useActionKey(
  onAction: (() => void) | undefined,
  label?: string
) {
  useShortcut("action", onAction, label);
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
export function useReplayKey(
  onReplay: (() => void) | undefined,
  label?: string
) {
  useShortcut("replay", onReplay, label);
}

/**
 * "?" opens the shortcut legend. Bound once, in the root layout, by
 * components/ShortcutLegend.tsx — every page has it because every page
 * is inside that layout, which is what makes it worth teaching.
 */
export function useHelpKey(onHelp: (() => void) | undefined) {
  useShortcut("help", onHelp);
}
