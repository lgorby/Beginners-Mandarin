"use client";

import { toggleShortcutLegend } from "./ShortcutLegend";

/**
 * Opens the keyboard legend — the on-screen way in, since "?" is only
 * discoverable to someone who already knows the convention.
 *
 * The ONLY component that renders this control, so the kid header, the
 * star path and both grown-up navs offer the same thing in the same
 * place-agnostic way.
 *
 * ALWAYS SHOWN. It was briefly gated behind an `any-pointer: fine`
 * media query, to keep a list of key presses off a touch-only phone.
 * That was a guess about the user's hardware dressed up as an
 * optimisation, and it hid the button on the reporter's actual desktop
 * — twice — while rendering fine in every browser I could test. The
 * thing it saved (a small "?" on a phone, opening a panel that says
 * this screen has no shortcuts) is worth far less than being reliably
 * visible. If it needs hiding somewhere, hide it on evidence.
 *
 * Sized to sit in a row that already exists — it must never be the
 * thing that makes a rail taller. On the lesson screen it shares the
 * progress-bar row, so it costs no height at all.
 *
 * It shows "?" rather than a keyboard glyph, and wears a border so it
 * reads as a control: the button IS the key, which teaches the
 * shortcut just by sitting there. A faint ⌨️ in a corner was the first
 * try and went unnoticed — decoration, not an affordance.
 */
export default function LegendButton({
  className = "",
}: {
  /** Extra classes for the host row's sizing (e.g. `short:` rules). */
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={toggleShortcutLegend}
      aria-label="Show keyboard shortcuts"
      aria-keyshortcuts="?"
      title="Keyboard shortcuts (?)"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white font-bold text-zinc-500 transition hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${className}`}
    >
      <span aria-hidden>?</span>
    </button>
  );
}
