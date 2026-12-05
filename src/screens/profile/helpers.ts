// Pure helpers for the Profile screen, kept free of React so they can be unit tested.
import { toLocalDayKey } from "../../engine/dates";
import { firstProfileError, readNumber } from "../../engine/profileInput";
import type { BiologicalSex, FitnessGoal, ReminderMode } from "../../types";

export type ProfileMode = "overview" | "body" | "fuel" | "reports" | "history" | "backup";

export const PROFILE_MODES: Array<{ id: ProfileMode; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "body", label: "Body" },
  { id: "fuel", label: "Fuel" },
  { id: "reports", label: "Reports" },
  { id: "history", label: "History" },
  { id: "backup", label: "Backup" }
];

/** Every goal onboarding offers, so editing the profile never swaps a goal for a default. */
export const GOAL_OPTIONS: Array<{ label: string; value: FitnessGoal }> = [
  { label: "fat loss", value: "fat loss" },
  { label: "lean body", value: "lean body" },
  { label: "bulking", value: "bulking" },
  { label: "strength", value: "strength gain" },
  { label: "bodybuilding", value: "bodybuilding" },
  { label: "Olympic-style", value: "Olympic-style fitness" },
  { label: "sports", value: "sports-based fitness" }
];

type MemoryEntry = { weight: number; reps: number; date: string };

export type HistoryRow = {
  exerciseId: string;
  exerciseName: string;
  /** Local day key (YYYY-MM-DD) of the session. */
  day: string;
  /** Timestamp of the latest set that day, for ordering. */
  lastAt: string;
  setCount: number;
  setsText: string;
  key: string;
};

/**
 * One row per exercise per local day. Sets logged one at a time carry their own timestamps,
 * so grouping by exact timestamp would show every quick-logged set as a separate session.
 */
export const buildExerciseHistoryRows = (
  exercise: { id: string; name: string },
  entries: MemoryEntry[]
): HistoryRow[] => {
  const byDay = new Map<string, MemoryEntry[]>();
  entries.forEach((entry) => {
    const day = toLocalDayKey(entry.date);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push(entry);
  });

  return [...byDay.entries()].map(([day, dayEntries]) => {
    const ordered = [...dayEntries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      day,
      lastAt: ordered[ordered.length - 1].date,
      setCount: ordered.length,
      setsText: ordered.map((entry) => `${entry.weight} kg x ${entry.reps}`).join(" / "),
      key: `${exercise.id}-${day}`
    };
  });
};

/** Newest day first; within a day, the most recently trained exercise first. */
export const groupHistoryByDay = (rows: HistoryRow[]) => {
  const sorted = [...rows].sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
  const grouped = new Map<string, HistoryRow[]>();
  sorted.forEach((row) => {
    if (!grouped.has(row.day)) grouped.set(row.day, []);
    grouped.get(row.day)!.push(row);
  });
  return [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, logs]) => ({ day, logs }));
};

export type ProfileEditFields = {
  weight: string;
  height: string;
  sleepHours: string;
  workHours: string;
  goal: FitnessGoal;
  remindersOn: boolean;
  /** Optional fields: blank leaves age unset and marks body fat as not measured. */
  age?: string;
  bodyFat?: string;
  sex?: BiologicalSex | "unsaid";
};

export type ProfileEditResult =
  | {
      ok: true;
      value: {
        weightKg: number;
        heightCm: number;
        sleepHours: number;
        workHoursPerDay: number;
        primaryGoal: FitnessGoal;
        reminderMode: ReminderMode;
        ageYears?: number;
        sex?: BiologicalSex;
        bodyFatPct?: number;
        bodyFatMeasured?: boolean;
      };
    }
  | { ok: false; error: string };

export const parseProfileEdit = (fields: ProfileEditFields): ProfileEditResult => {
  const error = firstProfileError({
    weightKg: fields.weight,
    heightCm: fields.height,
    sleepHours: fields.sleepHours,
    workHoursPerDay: fields.workHours
  });
  if (error) return { ok: false, error };
  const age = fields.age?.trim() ?? "";
  const bodyFat = fields.bodyFat?.trim();
  const optionalError = firstProfileError({
    ...(age ? { ageYears: age } : {}),
    ...(bodyFat ? { bodyFatPct: bodyFat } : {})
  });
  if (optionalError) return { ok: false, error: optionalError };
  const num = (raw: string) => Math.round(readNumber(raw) * 10) / 10;

  return {
    ok: true,
    value: {
      weightKg: num(fields.weight),
      heightCm: Math.round(readNumber(fields.height)),
      sleepHours: num(fields.sleepHours),
      workHoursPerDay: num(fields.workHours),
      primaryGoal: fields.goal,
      reminderMode: fields.remindersOn ? "notifications" : "off",
      ...(fields.age !== undefined ? { ageYears: age ? Math.round(readNumber(age)) : undefined } : {}),
      ...(fields.sex !== undefined ? { sex: fields.sex === "unsaid" ? undefined : fields.sex } : {}),
      ...(bodyFat !== undefined
        ? bodyFat
          ? { bodyFatPct: num(bodyFat), bodyFatMeasured: true }
          : { bodyFatMeasured: false }
        : {})
    }
  };
};
