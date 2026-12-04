// Pure helpers for the Exercise tab. No React here, so they can be unit tested.
import { daysBetween, toLocalDayKey } from "../../engine/dates";
import type { ExerciseMemoryEntry } from "../../hooks/useExerciseMemory";
import type { DailyStreakState, MuscleGroup } from "../../types";

export type DraftSet = {
  reps: string;
  weightKg: string;
  restSeconds: string;
  /** Reps in reserve, optional: blank means not recorded. */
  rir: string;
};

/** Parses an optional reps-in-reserve entry: blank or junk is undefined, otherwise 0-10. */
export const parseRir = (raw: string | undefined) => {
  const value = Number((raw ?? "").trim());
  if (!raw || raw.trim() === "" || !Number.isFinite(value) || value < 0) return undefined;
  return Math.min(10, Math.round(value));
};

export type DashboardMode = "today" | "train" | "plan";

export const DASHBOARD_MODES: Array<{ id: DashboardMode; label: string }> = [
  { id: "today", label: "Today" },
  { id: "train", label: "Train" },
  { id: "plan", label: "Plan" }
];

export const MUSCLES: MuscleGroup[] = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "abs"
];

export const makeDrafts = (weightKg: number, restSeconds: number, reps = 8): DraftSet[] =>
  Array.from({ length: 3 }, () => ({
    reps: `${reps}`,
    weightKg: `${weightKg}`,
    restSeconds: `${restSeconds}`,
    rir: ""
  }));

/** mm:ss, clamped at zero. */
export const formatDuration = (totalSeconds: number) => {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, "0");
  const seconds = Math.floor(safeSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
};

/** Drops repeat entries (same day, weight and reps), keeping the latest of each and the original order. */
export const dedupeMemoryHistory = (history: ExerciseMemoryEntry[]) => {
  const seen = new Set<string>();
  return [...history]
    .reverse()
    .filter((entry) => {
      const signature = `${toLocalDayKey(entry.date)}-${entry.weight}-${entry.reps}`;
      if (seen.has(signature)) return false;
      seen.add(signature);
      return true;
    })
    .reverse();
};

/** Distinct local days with at least one logged set. */
export const countLoggedDays = (history: ExerciseMemoryEntry[]) =>
  new Set(history.map((entry) => toLocalDayKey(entry.date))).size;

/** One point per day (the last set logged that day), newest five. */
export const buildTrendPoints = (history: ExerciseMemoryEntry[]) => {
  const byDay = new Map<string, { date: string; weight: number }>();
  history.forEach((entry) => {
    const date = toLocalDayKey(entry.date);
    byDay.set(date, { date, weight: entry.weight });
  });
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-5);
};

/** Everything the daily streak card needs to say, derived from the stored streak. */
export const getDailyStreakView = (streak: DailyStreakState, today: string) => {
  const gap = streak.lastCheckInDate ? daysBetween(streak.lastCheckInDate, today) : null;
  const missed = gap !== null && gap > 1;
  const checkedToday = streak.lastCheckInDate === today;

  const headline = missed
    ? "Reset clean and build again."
    : checkedToday && streak.current >= 7
      ? "Seven-day rhythm. Stay with it."
      : checkedToday
        ? "Today's check-in is locked."
        : streak.current >= 7
          ? "You're carrying real momentum now."
          : streak.current >= 3
            ? "Momentum is building. Protect it."
            : "Start the habit before motivation fades.";

  const copy = checkedToday
    ? "Checked in today. Keep the streak alive tomorrow."
    : missed
      ? "A day was missed. The next check-in will restart the streak."
      : streak.current > 0
        ? "The streak is live. Check in once today to keep it moving."
        : "Start your daily streak with a quick check-in.";

  const checkInNote = checkedToday
    ? "You already checked in today."
    : missed
      ? "Missed a day. Daily streak restarted."
      : streak.current > 0
        ? "Daily streak extended."
        : "Daily streak started.";

  return {
    missed,
    checkedToday,
    headline,
    copy,
    checkInNote,
    buttonLabel: checkedToday ? "Checked in today" : "Check in today",
    pillLabel: checkedToday ? "Checked today" : missed ? "Broken streak" : "Keep going"
  };
};
