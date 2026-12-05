import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyChallengeRecovery,
  getAtRiskHabits,
  getBrokenHabits,
  getWorkoutPR,
  nextStreakOnComplete,
  normalizeHabitForToday,
} from "../habits";
import { localDateKey, shiftDayKey } from "../dates";
import type { Habit, WorkoutLog } from "../../types";

const TODAY = "2026-12-04";

const habit = (overrides: Partial<Habit> = {}): Habit => ({
  id: "h1",
  name: "Water",
  category: "Water",
  timeSlots: ["08:00", "20:00"],
  streak: 5,
  lastCompletedDate: null,
  completedSlotsToday: [],
  historyDates: [],
  ...overrides,
});

test("streak continues when the habit was completed yesterday", () => {
  assert.equal(nextStreakOnComplete(habit({ lastCompletedDate: "2026-12-03" }), TODAY), 6);
});

test("streak restarts at 1 after a skipped day", () => {
  assert.equal(nextStreakOnComplete(habit({ lastCompletedDate: "2026-12-01" }), TODAY), 1);
  assert.equal(nextStreakOnComplete(habit({ lastCompletedDate: null, streak: 0 }), TODAY), 1);
});

test("completing twice in one day does not double count", () => {
  assert.equal(nextStreakOnComplete(habit({ lastCompletedDate: TODAY }), TODAY), 5);
});

test("streak continues across a month boundary", () => {
  assert.equal(nextStreakOnComplete(habit({ lastCompletedDate: "2026-11-30" }), "2026-12-01"), 6);
});

test("broken vs at-risk habits are mutually exclusive", () => {
  const broken = habit({ id: "broken", lastCompletedDate: "2026-12-01" });
  const atRisk = habit({ id: "atRisk", lastCompletedDate: "2026-12-03" });
  const doneToday = habit({ id: "done", lastCompletedDate: TODAY, completedSlotsToday: ["08:00", "20:00"] });
  const noStreak = habit({ id: "fresh", streak: 0 });
  const all = [broken, atRisk, doneToday, noStreak];

  assert.deepEqual(getBrokenHabits(all, TODAY).map((h) => h.id), ["broken"]);
  assert.deepEqual(getAtRiskHabits(all, TODAY).map((h) => h.id), ["atRisk"]);
});

test("normalizeHabitForToday clears slots from a previous local day", () => {
  const today = localDateKey();
  const stale = habit({ lastCompletedDate: shiftDayKey(today, -1), completedSlotsToday: ["08:00"] });
  const fresh = habit({ lastCompletedDate: today, completedSlotsToday: ["08:00"] });
  assert.deepEqual(normalizeHabitForToday(stale).completedSlotsToday, []);
  assert.deepEqual(normalizeHabitForToday(fresh).completedSlotsToday, ["08:00"]);
});

test("getWorkoutPR ignores logs without sets", () => {
  const set = (weightKg: number, reps: number) => ({ setNumber: 1, weightKg, reps, restSeconds: 90, durationSeconds: 0 });
  const logs: WorkoutLog[] = [
    { id: "a", exerciseId: "squat", exerciseName: "Squat", date: TODAY, sets: [] },
    { id: "b", exerciseId: "bench", exerciseName: "Bench", date: TODAY, sets: [set(80, 5), set(70, 8)] },
  ];
  assert.equal(getWorkoutPR(logs), "Bench: 80 kg x 5");
  assert.equal(getWorkoutPR([]), null);
});

test("challenge recovery restores only habits whose streak broke", () => {
  const broken = habit({ id: "broken", lastCompletedDate: shiftDayKey(TODAY, -3), streak: 4 });
  const healthy = habit({ id: "healthy", lastCompletedDate: shiftDayKey(TODAY, -1), streak: 7 });
  const result = applyChallengeRecovery([broken, healthy], TODAY);
  assert.equal(result[0].lastCompletedDate, TODAY);
  assert.equal(result[1], healthy);
  assert.equal(result[1].streak, 7);
});
