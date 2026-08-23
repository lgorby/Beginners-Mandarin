"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  getShortcutsServerSnapshot,
  getShortcutsSnapshot,
  subscribeShortcuts,
  useHelpKey,
} from "@/lib/shortcuts";

/**
 * "?" shows what the keyboard does on THIS screen.
 *
 * Mounted once in the root layout, so every page has it. The list is
 * not written here — it is the live set of bindings from
 * lib/shortcuts.ts, so a key that does nothing on this screen is never
 * promised, and a page that gains a shortcut gains a legend line with
 * no edit here.
 *
 * A native <dialog> rather than a hand-rolled overlay: Escape, the
 * focus trap, and inerting the page behind come free and correct.
 *
 * NEVER put a display utility on the dialog itself. The UA stylesheet
 * hides a closed dialog with `dialog:not([open]) { display: none }`,
 * and any `block`/`hidden sm:block` class overrides that — the panel
 * then renders as a static box on every page, in the layout flow,
 * squeezing the step content behind it. It did exactly that, and the
 * open/closed state read fine in JS the whole time. Let the browser
 * own display; only showModal()/close() decide.
 *
 * Opened by "?" or by any LegendButton on the page. There is exactly
 * one legend (the root layout mounts it), so a module-level handle is
 * enough for a button anywhere to reach it — no context, no prop
 * drilling through layouts that are server components.
 */

let toggleLegend: (() => void) | null = null;

/** Open/close the one legend. No-op before it mounts. */
export function toggleShortcutLegend() {
  toggleLegend?.();
}

export default function ShortcutLegend() {
  const active = useSyncExternalStore(
    subscribeShortcuts,
    getShortcutsSnapshot,
    getShortcutsServerSnapshot
  );
  const ref = useRef<HTMLDialogElement>(null);

  // "?" toggles: the same key opens and closes, so nobody is trapped
  // hunting for the way out. (Escape closes too — <dialog> does that.)
  const toggle = useCallback(() => {
    const d = ref.current;
    if (!d) return;
    if (d.open) d.close();
    else d.showModal();
  }, []);
  useHelpKey(toggle);

  // Hand the same toggle to any LegendButton on the page.
  useEffect(() => {
    toggleLegend = toggle;
    return () => {
      toggleLegend = null;
    };
  }, [toggle]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="shortcut-legend-title"
      // Clicking the backdrop closes. The dialog's own box stops the
      // click, so a click INSIDE never counts as a click outside.
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="m-auto rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-xl backdrop:bg-black/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {/* A landscape phone is ~390px tall, so the panel caps its height
          and scrolls itself rather than growing past the screen. This
          is the one place the app's no-scrolling rule yields: a legend
          you cannot read to the end is worse than one that scrolls. */}
      <div className="max-h-[85dvh] w-80 max-w-[90vw] overflow-y-auto p-5">
        <h2 id="shortcut-legend-title" className="text-lg font-bold">
          ⌨️ Keyboard
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          What the keys do on this screen.
        </p>

        {/* On a screen whose only shortcut is "?" itself, listing that
            one line is circular — say plainly that there is nothing
            else here rather than looking broken. */}
        {active.length <= 1 && (
          <p className="mt-4 rounded-xl bg-zinc-50 px-3 py-2 text-sm text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            This screen has no keyboard shortcuts of its own — it is all
            links and pictures. Lessons and practice screens do.
          </p>
        )}

        <dl className="mt-4 space-y-2">
          {active.map(({ shortcut, keys, means }) => (
            <div key={shortcut} className="flex items-baseline gap-3">
              <dt className="shrink-0">
                <kbd className="rounded border border-zinc-300 bg-zinc-50 px-2 py-0.5 font-sans text-xs font-semibold text-zinc-600 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {keys}
                </kbd>
              </dt>
              <dd className="text-sm">{means}</dd>
            </div>
          ))}
        </dl>

        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="mt-5 w-full rounded-full bg-zinc-100 px-4 py-2 text-sm font-semibold transition hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          Close <span className="text-zinc-400">(Esc)</span>
        </button>
      </div>
    </dialog>
  );
}
