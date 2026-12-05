// Workout logs are the single source of truth for every set. Per-lift "memory" (last set, best set,
// trend) is derived from them, and quick-logged sets join that day's session for the lift.
import { toLocalDayKey } from "./dates";
import { readNumber } from "./profileInput";
import type { LoggedSet, WorkoutLog } from "../types";

/** One set as the per-lift views use it. */
export type ExerciseMemoryEntry = {
  weight: number;
  reps: number;
  date: string;
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Every valid set for a lift, oldest first. */
export const memoryEntriesFor = (logs: WorkoutLog[], exerciseName: string): ExerciseMemoryEntry[] =>
  logs
    .filter((log) => sameName(log.exerciseName, exerciseName))
    .flatMap((log) =>
      log.sets
        .filter((set) => set.reps > 0 && Number.isFinite(set.weightKg))
        .map((set) => ({ weight: set.weightKg, reps: set.reps, date: set.loggedAt ?? log.date }))
    )
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

type QuickSet = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  restSeconds: number;
  now: string;
  rir?: number;
};

/**
 * Adds one set to today's log for the lift (creating it if needed), so quick-logged sets count
 * toward sessions, volume, streaks and readiness like any saved workout.
 */
export const appendQuickSet = (logs: WorkoutLog[], input: QuickSet): WorkoutLog[] => {
  const today = toLocalDayKey(input.now);
  const index = logs.findIndex(
    (log) => log.exerciseId === input.exerciseId && toLocalDayKey(log.date) === today
  );
  const makeSet = (setNumber: number): LoggedSet => ({
    setNumber,
    reps: input.reps,
    weightKg: input.weightKg,
    restSeconds: input.restSeconds,
    durationSeconds: 40,
    loggedAt: input.now,
    ...(input.rir !== undefined ? { rir: input.rir } : {})
  });

  if (index === -1) {
    const log: WorkoutLog = {
      id: input.id,
      exerciseId: input.exerciseId,
      exerciseName: input.exerciseName,
      date: input.now,
      sets: [makeSet(1)]
    };
    return [log, ...logs];
  }

  return logs.map((log, i) =>
    i === index ? { ...log, sets: [...log.sets, makeSet(log.sets.length + 1)] } : log
  );
};

type LegacyHistory = { exercise: { id: string; name: string; restSeconds: number }; entries: ExerciseMemoryEntry[] };

/**
 * Converts the old per-lift histories into workout logs, skipping sets already present in the logs
 * (saved workouts were written to both places), matched per lift and day by weight and reps.
 */
export const importLegacyMemory = (
  logs: WorkoutLog[],
  legacy: LegacyHistory[],
  makeId: (index: number) => string
): WorkoutLog[] => {
  const imported: WorkoutLog[] = [];

  legacy.forEach(({ exercise, entries }) => {
    // Sets already in the logs for this lift, counted per day and (weight, reps).
    const existing = new Map<string, number>();
    logs
      .filter((log) => log.exerciseId === exercise.id || sameName(log.exerciseName, exercise.name))
      .forEach((log) =>
        log.sets.forEach((set) => {
          const key = `${toLocalDayKey(set.loggedAt ?? log.date)}|${set.weightKg}|${set.reps}`;
          existing.set(key, (existing.get(key) ?? 0) + 1);
        })
      );

    const byDay = new Map<string, ExerciseMemoryEntry[]>();
    entries.forEach((entry) => {
      const day = toLocalDayKey(entry.date);
      const key = `${day}|${entry.weight}|${entry.reps}`;
      const remaining = existing.get(key) ?? 0;
      if (remaining > 0) {
        existing.set(key, remaining - 1);
        return;
      }
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day)!.push(entry);
    });

    byDay.forEach((dayEntries) => {
      const ordered = [...dayEntries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      imported.push({
        id: makeId(imported.length),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        date: ordered[0].date,
        sets: ordered.map((entry, i) => ({
          setNumber: i + 1,
          reps: entry.reps,
          weightKg: entry.weight,
          restSeconds: exercise.restSeconds,
          durationSeconds: 40,
          loggedAt: entry.date
        }))
      });
    });
  });

  return [...logs, ...imported].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const SET_INPUT_ERROR = "Enter a weight from 0 to 1000 kg and a whole number of reps from 1 to 100.";

/** Reads typed weight and reps (a comma works as the decimal mark). 0 kg is allowed for bodyweight work. */
export const parseSetInput = (
  rawWeight: string,
  rawReps: string
): { ok: true; weightKg: number; reps: number } | { ok: false; error: string } => {
  const weightKg = readNumber(rawWeight);
  const reps = readNumber(rawReps);
  if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 1000) return { ok: false, error: SET_INPUT_ERROR };
  if (!Number.isInteger(reps) || reps < 1 || reps > 100) return { ok: false, error: SET_INPUT_ERROR };
  return { ok: true, weightKg: Math.round(weightKg * 100) / 100, reps };
};

/** Points at one saved set. */
export type SetRef = { logId: string; setIndex: number };

/** Every set of a lift on one local day, in the order they were done, with a reference for removal. */
export const setsForLiftDay = (logs: WorkoutLog[], exerciseName: string, dayKey: string) =>
  logs
    .filter((log) => sameName(log.exerciseName, exerciseName))
    .flatMap((log) =>
      log.sets.map((set, setIndex) => ({
        ref: { logId: log.id, setIndex } as SetRef,
        weightKg: set.weightKg,
        reps: set.reps,
        rir: set.rir,
        date: set.loggedAt ?? log.date
      }))
    )
    .filter((entry) => toLocalDayKey(entry.date) === dayKey)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

/** Removes one set, renumbers the rest, and drops the session if it is left empty. */
export const removeLoggedSet = (logs: WorkoutLog[], ref: SetRef): WorkoutLog[] =>
  logs.flatMap((log) => {
    if (log.id !== ref.logId) return [log];
    const sets = log.sets
      .filter((_, index) => index !== ref.setIndex)
      .map((set, index) => ({ ...set, setNumber: index + 1 }));
    return sets.length > 0 ? [{ ...log, sets }] : [];
  });
