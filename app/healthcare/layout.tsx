import Link from "next/link";
import LegendButton from "@/components/LegendButton";
import VoicePicker from "@/components/VoicePicker";

/**
 * Its own chrome, not the Spanish grown-up navbar. That section is one
 * person teaching themselves alongside their child; this one is worked
 * through before a shift, and its tools (sounds, spelling, flashcards)
 * are not the ones on screen here. Sharing a navbar would put five
 * links in the way of the only two that matter.
 *
 * Teal rather than the kid path's red or the grown-up emerald — a third
 * area, told apart at a glance.
 */
export default function HealthcareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="z-50 shrink-0 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2 short:py-0.5">
          <Link href="/healthcare" className="flex items-center gap-2 font-bold">
            <span className="text-xl short:text-base" aria-hidden>
              🩺
            </span>
            <span>
              Spanish for <span className="text-teal-600">Healthcare</span>
            </span>
          </Link>
          <span className="ml-auto flex items-center gap-1">
            <LegendButton className="h-8 w-8 text-sm" />
          </span>
        </div>
      </header>
      {/*
        A flex column that does NOT scroll, unlike the grown-up sections.
        A drill screen has to fit: its answer buttons are the point, and
        a `main` that scrolls hands the runner a box of whatever height
        is left and lets the choices page off the bottom. Measured at
        844x390 (a phone in landscape) that is exactly what happened —
        the question on screen and its three answers on page two.
        Pages that genuinely have a list own their own scroll region.
      */}
      <main className="mx-auto flex w-full min-h-0 max-w-3xl flex-1 flex-col px-4 py-3 sm:py-6 short:py-2">
        {children}
      </main>
      <footer className="flex shrink-0 items-center gap-2 border-t border-zinc-200 px-4 py-2 text-xs text-zinc-400 short:py-0.5 dark:border-zinc-800">
        <Link href="/" className="shrink-0 hover:underline">
          ← Home
        </Link>
        <span className="hidden min-w-0 flex-1 truncate lg:inline">
          A learning aid — not a substitute for a qualified medical interpreter.
        </span>
        <span className="ml-auto shrink-0">
          <VoicePicker lang="es" />
        </span>
      </footer>
    </>
  );
}
