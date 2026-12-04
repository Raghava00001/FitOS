import { test } from "node:test";
import assert from "node:assert/strict";
import { needsDeload } from "../fitness";
import type { WorkoutLog } from "../../types";

const log = (date: string, weightKg: number): WorkoutLog => ({
  id: `${date}-${weightKg}`,
  exerciseId: "squat",
  exerciseName: "Squat",
  date,
  sets: [{ setNumber: 1, weightKg, reps: 5, restSeconds: 120, durationSeconds: 0 }],
});

// Mondays from Nov 2 to Dec 7 2026, two sessions per week.
const mondays = ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07"];

test("needsDeload fires after five straight weeks of rising volume", () => {
  const logs = mondays.flatMap((monday, week) => [log(monday, 60 + week * 5), log(monday, 60 + week * 5)]);
  assert.equal(needsDeload(logs), true);
});

test("needsDeload is order independent (newest-first storage)", () => {
  const logs = mondays.flatMap((monday, week) => [log(monday, 60 + week * 5), log(monday, 60 + week * 5)]);
  assert.equal(needsDeload([...logs].reverse()), true);
});

test("needsDeload stays off when volume drops week to week", () => {
  const logs = mondays.flatMap((monday, week) => [log(monday, 100 - week * 5), log(monday, 100 - week * 5)]);
  assert.equal(needsDeload(logs), false);
});

test("needsDeload does not merge the same week-of-month across months", () => {
  // Old bug: Nov 2 and Dec 7 both mapped to "2026-2" and were summed together.
  const logs = [
    log("2026-11-02", 100),
    log("2026-11-03", 100),
    log("2026-12-07", 40),
    log("2026-12-08", 40),
    log("2026-11-09", 90),
    log("2026-11-16", 80),
    log("2026-11-23", 70),
    log("2026-11-30", 60),
  ];
  assert.equal(needsDeload(logs), false);
});
