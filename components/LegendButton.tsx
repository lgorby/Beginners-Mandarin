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
 * `haskeys:` hides it where no keyboard is likely attached (see
 * app/globals.css): a legend of key presses is noise on a phone, and
 * the button would be the only control on the screen that cannot do
 * anything useful. The "?" key keeps working regardless.
 *
 * Sized to sit in a row that already exists — it must never be the
 * thing that makes a rail taller. On the lesson screen it shares the
 * progress-bar row, so it costs no height at all.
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
      className={`hidden shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-700 haskeys:inline-flex dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 ${className}`}
    >
      <span aria-hidden>⌨️</span>
    </button>
  );
}
