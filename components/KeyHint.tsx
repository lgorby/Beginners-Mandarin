/**
 * A keycap badge inside a button's label — "🔊 Listen [R]".
 *
 * The ONLY component that renders a keyboard hint, so every shortcut in
 * the grown-up section looks the same and none of them drifts into a
 * different notation. A shortcut nobody can see is a shortcut nobody
 * uses: lib/shortcuts.ts binds the keys, this shows where.
 *
 * Grown-up surfaces only. The kid path deliberately shows no hints —
 * it is built for a child who cannot read yet — and carries the same
 * information in `title` and `aria-keyshortcuts` instead.
 */
export default function KeyHint({ children }: { children: React.ReactNode }) {
  return (
    <kbd
      aria-hidden
      className="ml-1.5 rounded border border-zinc-300 bg-white px-1 py-px font-sans text-[0.65rem] font-semibold text-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"
    >
      {children}
    </kbd>
  );
}
