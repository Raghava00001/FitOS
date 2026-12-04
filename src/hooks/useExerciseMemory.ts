// Per-lift set history, derived from the shared workout logs.
import { useMemo } from "react";
import { EXERCISES } from "../data/exercises";
import { memoryEntriesFor, type ExerciseMemoryEntry } from "../engine/workoutLog";
import { useApp } from "../store/AppContext";

export type { ExerciseMemoryEntry };

export const pickBestSet = (history: ExerciseMemoryEntry[]) =>
  history.reduce<ExerciseMemoryEntry | null>((best, entry) => {
    if (!best) return entry;
    if (entry.weight > best.weight) return entry;
    if (entry.weight === best.weight && entry.reps > best.reps) return entry;
    return best;
  }, null);

/**
 * A lift's set history, derived from the shared workout logs. Logging a set adds it to today's
 * session for the lift, so it counts everywhere (sessions, volume, streaks, readiness).
 */
export const useExerciseMemory = (exerciseName: string) => {
  const { state, logQuickSet } = useApp();
  const history = useMemo(() => memoryEntriesFor(state.workoutLogs, exerciseName), [state.workoutLogs, exerciseName]);

  const logSet = async (weight: number, reps: number, rir?: number): Promise<ExerciseMemoryEntry> => {
    const exercise = EXERCISES.find((item) => item.name.toLowerCase() === exerciseName.trim().toLowerCase());
    const loggedAt = new Date().toISOString();
    logQuickSet({
      exerciseId: exercise?.id ?? exerciseName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      exerciseName: exercise?.name ?? exerciseName.trim(),
      weightKg: weight,
      reps,
      restSeconds: exercise?.restSeconds ?? 90,
      now: loggedAt,
      rir
    });
    return { weight, reps, date: loggedAt };
  };

  return {
    hydrated: state.hydrated,
    history,
    lastSet: history.length > 0 ? history[history.length - 1] : null,
    bestSet: pickBestSet(history),
    logSet
  };
};
