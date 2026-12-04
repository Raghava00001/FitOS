// Pure helpers for the Profile screen, kept free of React so they can be unit tested.
import { toLocalDayKey } from "../../engine/dates";
import type { FitnessGoal, ReminderMode } from "../../types";

export type ProfileMode = "overview" | "body" | "fuel" | "reports" | "history";

export const PROFILE_MODES: Array<{ id: ProfileMode; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "body", label: "Body" },
  { id: "fuel", label: "Fuel" },
  { id: "reports", label: "Reports" },
  { id: "history", label: "History" }
];

export const GOAL_OPTIONS: Array<{ label: string; value: FitnessGoal }> = [
  { label: "fat loss", value: "fat loss" },
  { label: "lean body", value: "lean body" },
  { label: "bulking", value: "bulking" },
  { label: "strength", value: "strength gain" }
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
      };
    }
  | { ok: false; error: string };

const readNumber = (raw: string) => {
  const trimmed = raw.trim().replace(",", ".");
  return trimmed === "" ? NaN : Number(trimmed);
};

const inRange = (value: number, min: number, max: number) => Number.isFinite(value) && value >= min && value <= max;

/** Validates the edit-profile form with realistic ranges. Work hours may be 0 (students, rest days, retired). */
export const parseProfileEdit = (fields: ProfileEditFields): ProfileEditResult => {
  const weightKg = readNumber(fields.weight);
  const heightCm = readNumber(fields.height);
  const sleepHours = readNumber(fields.sleepHours);
  const workHoursPerDay = readNumber(fields.workHours);

  if (!inRange(weightKg, 25, 350)) return { ok: false, error: "Enter a body weight between 25 and 350 kg." };
  if (!inRange(heightCm, 100, 250)) return { ok: false, error: "Enter a height between 100 and 250 cm." };
  if (!inRange(sleepHours, 1, 16)) return { ok: false, error: "Enter sleep between 1 and 16 hours." };
  if (!inRange(workHoursPerDay, 0, 20)) return { ok: false, error: "Enter work hours between 0 and 20." };

  return {
    ok: true,
    value: {
      weightKg: Math.round(weightKg * 10) / 10,
      heightCm: Math.round(heightCm),
      sleepHours: Math.round(sleepHours * 10) / 10,
      workHoursPerDay: Math.round(workHoursPerDay * 10) / 10,
      primaryGoal: fields.goal,
      reminderMode: fields.remindersOn ? "notifications" : "off"
    }
  };
};
