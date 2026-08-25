"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { UNITS, buildDrills, variantsIn } from "@/lib/clinic/drills";
import {
  doneCount,
  getClinicServerSnapshot,
  getClinicSnapshot,
  isDone,
  nextUnitId,
  resumeAt,
  subscribeClinic,
} from "@/lib/clinic/progress";

/**
 * The way in. Units are listed in encounter order but NOT locked to it:
 * a tech who needs the contrast unit before tonight's shift should be
 * able to open the contrast unit. The order is a recommendation.
 */
export default function UnitList() {
  const progress = useSyncExternalStore(
    subscribeClinic,
    getClinicSnapshot,
    getClinicServerSnapshot,
  );
  const next = nextUnitId(progress);
  const done = doneCount(progress);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold sm:text-3xl">
          🩺 Spanish for Healthcare
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          CT with contrast, start to finish — greeting, screening, the IV, the
          breath-holds and aftercare. Everything is <strong>usted</strong>, the
          form you use with an adult patient.
        </p>
      </div>

      {/* Stated up front, not buried in a footer. The phrase for calling
          an interpreter is taught in unit 1 for the same reason. */}
      <div className="shrink-0 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
        <p className="font-bold">Use this for rapport and instructions.</p>
        <p className="mt-1">
          Not for consent, medical history, or anything where a misunderstanding
          would change someone&apos;s care — those need a qualified interpreter,
          and your hospital is required to provide one. Unit 1 teaches how to
          say you are getting one.
        </p>
      </div>

      <p className="shrink-0 text-sm text-zinc-500">
        {done} of {UNITS.length} units finished
      </p>

      {/* The one thing here that genuinely cannot be bounded. */}
      <ol className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {UNITS.map((unit) => {
          const finished = isDone(progress, unit.id);
          const at = resumeAt(progress, unit.id);
          const total = buildDrills(unit.id).length;
          const patientOnly = variantsIn(unit).every((v) => v.fromPatient);
          return (
            <li key={unit.id}>
              <Link
                href={`/healthcare/${unit.id}`}
                className={`flex items-center gap-3 rounded-2xl border-4 bg-white p-3 transition hover:border-teal-400 dark:bg-zinc-900 ${
                  unit.id === next
                    ? "border-teal-500"
                    : "border-zinc-200 dark:border-zinc-700"
                }`}
              >
                <span className="text-2xl sm:text-3xl" aria-hidden>
                  {unit.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold sm:text-lg">
                    {unit.title}
                    {patientOnly && (
                      <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 align-middle text-xs font-medium text-zinc-500 dark:bg-zinc-800">
                        listening only
                      </span>
                    )}
                  </span>
                  <span className="block text-sm text-zinc-500">
                    {unit.goal}
                  </span>
                  <span className="block text-xs text-zinc-400">
                    {total} exercises
                    {at > 0 && !finished && ` · left off at ${at + 1}`}
                  </span>
                </span>
                <span className="shrink-0 text-xl" aria-hidden>
                  {finished ? "✅" : at > 0 ? "⏸️" : ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
