"use client";

// Progress through the clinical path. Its own store and its own key —
// the kid path's `mandarin-kid-v1` belongs to a child working through
// stages, and mixing an adult's work shift into it would let a reset in
// one wipe the other.
//
// SSOT is `done`: a unit id mapped to when it was finished. Everything
// else — which unit is next, whether one is unlocked — is DERIVED, so
// there is nothing to keep in sync.
//
// Unlike the kid path, units are NOT locked in order. A tech who needs
// the contrast unit before their next shift should get the contrast
// unit; the order is a recommendation, not a gate.

import { createClientStore } from "../clientStore";
import { UNITS, unitIndex } from "./drills";

export const CLINIC_KEY = "clinic-es-v1";

export interface ClinicProgress {
  /** Unit id → epoch millis it was completed. */
  done: Record<string, number>;
  /** Unit id → the drill to come back to, for a unit left half-finished. */
  at: Record<string, number>;
}

const EMPTY: ClinicProgress = { done: {}, at: {} };

/** The unit to offer next: the first unfinished one, else the last. */
export function nextUnitId(p: ClinicProgress): string {
  return (UNITS.find((u) => !p.done[u.id]) ?? UNITS[UNITS.length - 1]).id;
}

export function isDone(p: ClinicProgress, id: string): boolean {
  return Boolean(p.done[id]);
}

export function doneCount(p: ClinicProgress): number {
  return UNITS.filter((u) => p.done[u.id]).length;
}

/** Where a half-finished unit was left. Zero for one never started. */
export function resumeAt(p: ClinicProgress, id: string): number {
  return p.at[id] ?? 0;
}

/** Returns new progress; never mutates. */
export function markDone(
  p: ClinicProgress,
  id: string,
  when: number = Date.now()
): ClinicProgress {
  // Finishing clears the bookmark: `done` and `at` can then never
  // disagree about whether there is anything left in this unit.
  const at = { ...p.at };
  delete at[id];
  return { done: { ...p.done, [id]: when }, at };
}

export function markPlace(
  p: ClinicProgress,
  id: string,
  drill: number
): ClinicProgress {
  return { ...p, at: { ...p.at, [id]: drill } };
}

function isValid(value: unknown): value is ClinicProgress {
  if (typeof value !== "object" || value === null) return false;
  const p = value as ClinicProgress;
  if (typeof p.done !== "object" || p.done === null) return false;
  if (typeof p.at !== "object" || p.at === null) return false;
  return (
    Object.keys(p.done).every((id) => unitIndex(id) >= 0) &&
    Object.entries(p.at).every(
      ([id, n]) => unitIndex(id) >= 0 && typeof n === "number" && n >= 0
    )
  );
}

/** Never throws. Corrupt or stale storage resolves to a fresh start. */
export function readClinicProgress(): ClinicProgress {
  if (typeof localStorage === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(CLINIC_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : EMPTY;
  } catch {
    return EMPTY;
  }
}

const store = createClientStore<ClinicProgress>(readClinicProgress, EMPTY);

export const subscribeClinic = store.subscribe;
export const getClinicSnapshot = store.getSnapshot;
export const getClinicServerSnapshot = store.getServerSnapshot;

export function saveClinicProgress(p: ClinicProgress): void {
  try {
    localStorage.setItem(CLINIC_KEY, JSON.stringify(p));
  } catch {
    // Storage unavailable (private mode, quota) — it just won't persist.
  }
  store.set(p);
}

export function reloadClinicProgress(): void {
  store.invalidate();
}
