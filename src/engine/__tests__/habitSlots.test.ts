import { test } from "node:test";
import assert from "node:assert/strict";
import {
  completeHabitSlotForDay,
  normalizeHabitForToday,
  restoreHabitStreak,
  undoHabitSlotForDay,
} from "../habits";
import type { Habit } from "../../types";

const TODAY = "2026-12-04";
const YESTERDAY = "2026-12-03";

const water = (overrides: Partial<Habit> = {}): Habit => ({
  id: "water",
  name: "Water",
  category: "Water",
  timeSlots: ["08:00", "20:00"],
  streak: 3,
  lastCompletedDate: YESTERDAY,
  completedSlotsToday: [],
  historyDates: [YESTERDAY],
  ...overrides,
});

test("partial progress on a multi-slot habit survives normalization (regression)", () => {
  const { habit } = completeHabitSlotForDay(water(), "08:00", TODAY);
  assert.deepEqual(normalizeHabitForToday(habit, TODAY).completedSlotsToday, ["08:00"]);
});

test("completing every slot increments the streak once and records history", () => {
  const first = completeHabitSlotForDay(water(), "08:00", TODAY);
  assert.equal(first.streakIncreased, false);
  const second = completeHabitSlotForDay(first.habit, "20:00", TODAY);
  assert.equal(second.streakIncreased, true);
  assert.equal(second.habit.streak, 4);
  assert.equal(second.habit.lastCompletedDate, TODAY);
  assert.deepEqual(second.habit.historyDates, [YESTERDAY, TODAY]);
});

test("ticking the same or an unknown slot is a no-op", () => {
  const { habit } = completeHabitSlotForDay(water(), "08:00", TODAY);
  assert.deepEqual(completeHabitSlotForDay(habit, "08:00", TODAY).habit.completedSlotsToday, ["08:00"]);
  assert.deepEqual(completeHabitSlotForDay(habit, "13:00", TODAY).habit.completedSlotsToday, ["08:00"]);
});

test("yesterday's slots are cleared on a new day", () => {
  const { habit } = completeHabitSlotForDay(water(), "08:00", YESTERDAY);
  assert.deepEqual(normalizeHabitForToday(habit, TODAY).completedSlotsToday, []);
});

test("undo after a full completion restores the previous streak exactly", () => {
  let habit = completeHabitSlotForDay(water(), "08:00", TODAY).habit;
  habit = completeHabitSlotForDay(habit, "20:00", TODAY).habit;
  const undone = undoHabitSlotForDay(habit, "20:00", TODAY);
  assert.equal(undone.streak, 3);
  assert.equal(undone.lastCompletedDate, YESTERDAY);
  assert.deepEqual(undone.historyDates, [YESTERDAY]);
  assert.deepEqual(undone.completedSlotsToday, ["08:00"]);

  // Re-completing gives the streak back without double counting.
  const redone = completeHabitSlotForDay(undone, "20:00", TODAY).habit;
  assert.equal(redone.streak, 4);
});

test("undo of a partial slot leaves the streak alone", () => {
  const habit = completeHabitSlotForDay(water(), "08:00", TODAY).habit;
  const undone = undoHabitSlotForDay(habit, "08:00", TODAY);
  assert.equal(undone.streak, 3);
  assert.deepEqual(undone.completedSlotsToday, []);
});

test("restoreHabitStreak bridges a gap and continues the streak", () => {
  const broken = water({ lastCompletedDate: "2026-12-01", streak: 7 });
  const restored = restoreHabitStreak(broken, TODAY);
  assert.equal(restored.streak, 8);
  assert.equal(restored.lastCompletedDate, TODAY);
  assert.deepEqual(restored.completedSlotsToday, ["08:00", "20:00"]);
});

test("restoreHabitStreak does not double count a habit already done today", () => {
  let habit = completeHabitSlotForDay(water(), "08:00", TODAY).habit;
  habit = completeHabitSlotForDay(habit, "20:00", TODAY).habit;
  assert.equal(restoreHabitStreak(habit, TODAY).streak, 4);
});
