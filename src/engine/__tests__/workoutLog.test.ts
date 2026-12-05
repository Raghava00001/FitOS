import { test } from "node:test";
import assert from "node:assert/strict";
import type { WorkoutLog } from "../../types";
import { appendQuickSet, importLegacyMemory, memoryEntriesFor, parseSetInput } from "../workoutLog";

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();
const bench = { id: "bench-press", name: "Bench Press", restSeconds: 120 };
const quick = (now: string, weightKg: number, reps = 8) => ({
  id: `w-${now}`,
  exerciseId: bench.id,
  exerciseName: bench.name,
  weightKg,
  reps,
  restSeconds: 120,
  now
});

test("quick sets on the same day join one session; a new day starts another", () => {
  let logs: WorkoutLog[] = [];
  logs = appendQuickSet(logs, quick(at(3, 18), 60));
  logs = appendQuickSet(logs, quick(at(3, 18, 5), 62.5, 6));
  assert.equal(logs.length, 1);
  assert.deepEqual(logs[0].sets.map((set) => [set.setNumber, set.weightKg]), [[1, 60], [2, 62.5]]);
  logs = appendQuickSet(logs, quick(at(4, 7), 65));
  assert.equal(logs.length, 2);
  assert.equal(logs[0].sets.length, 1);
});

test("memoryEntriesFor lists a lift's sets oldest first, ignoring other lifts and empty sets", () => {
  const logs: WorkoutLog[] = [
    {
      id: "a",
      exerciseId: bench.id,
      exerciseName: "bench press",
      date: at(4, 9),
      sets: [
        { setNumber: 1, reps: 5, weightKg: 70, restSeconds: 120, durationSeconds: 40 },
        { setNumber: 2, reps: 0, weightKg: 70, restSeconds: 120, durationSeconds: 40 }
      ]
    },
    { id: "b", exerciseId: "squat", exerciseName: "Squat", date: at(4, 10), sets: [{ setNumber: 1, reps: 5, weightKg: 100, restSeconds: 120, durationSeconds: 40 }] },
    ...appendQuickSet([], quick(at(3, 18), 60))
  ];
  assert.deepEqual(
    memoryEntriesFor(logs, "Bench Press").map((entry) => entry.weight),
    [60, 70]
  );
});

test("importing old histories skips sets that saved workouts already recorded", () => {
  // A saved workout on Dec 3 was written to both places; a quick set that day was only in memory.
  const saved: WorkoutLog = {
    id: "saved",
    exerciseId: bench.id,
    exerciseName: bench.name,
    date: at(3, 18),
    sets: [
      { setNumber: 1, reps: 8, weightKg: 60, restSeconds: 120, durationSeconds: 40 },
      { setNumber: 2, reps: 8, weightKg: 60, restSeconds: 120, durationSeconds: 40 }
    ]
  };
  const legacy = [
    {
      exercise: bench,
      entries: [
        { weight: 60, reps: 8, date: at(3, 18) },
        { weight: 60, reps: 8, date: at(3, 18) },
        { weight: 62.5, reps: 6, date: at(3, 19) },
        { weight: 57.5, reps: 8, date: at(1, 18) }
      ]
    }
  ];
  const merged = importLegacyMemory([saved], legacy, (i) => `imported-${i}`);
  const entries = memoryEntriesFor(merged, bench.name);
  assert.equal(entries.length, 4);
  assert.deepEqual(entries.map((entry) => entry.weight), [57.5, 60, 60, 62.5]);
  // Newest first, like the app stores them: the Dec 3 quick set, the saved workout, then Dec 1.
  const times = merged.map((log) => new Date(log.date).getTime());
  assert.deepEqual(times, [...times].sort((a, b) => b - a));
  assert.equal(merged.length, 3);
});

test("importing nothing leaves the logs unchanged", () => {
  const logs = appendQuickSet([], quick(at(3, 18), 60));
  assert.deepEqual(importLegacyMemory(logs, [], () => "x"), logs);
});

test("typed sets accept commas and bodyweight, and refuse impossible numbers", () => {
  assert.deepEqual(parseSetInput("62,5", "8"), { ok: true, weightKg: 62.5, reps: 8 });
  assert.deepEqual(parseSetInput("0", "12"), { ok: true, weightKg: 0, reps: 12 });
  assert.equal(parseSetInput("-5", "8").ok, false);
  assert.equal(parseSetInput("60", "8.5").ok, false);
  assert.equal(parseSetInput("60", "0").ok, false);
  assert.equal(parseSetInput("", "8").ok, false);
  assert.equal(parseSetInput("abc", "8").ok, false);
});

test("a mistyped set can be removed; an emptied session disappears", async () => {
  const { removeLoggedSet, setsForLiftDay } = await import("../workoutLog");
  const logs: WorkoutLog[] = [
    {
      id: "a",
      exerciseId: "bench-press",
      exerciseName: "Bench Press",
      date: "2026-12-04T10:00:00",
      sets: [
        { setNumber: 1, weightKg: 60, reps: 8, restSeconds: 90, durationSeconds: 40 },
        { setNumber: 2, weightKg: 600, reps: 8, restSeconds: 90, durationSeconds: 40 }
      ]
    },
    {
      id: "b",
      exerciseId: "bench-press",
      exerciseName: "Bench Press",
      date: "2026-12-03T10:00:00",
      sets: [{ setNumber: 1, weightKg: 55, reps: 8, restSeconds: 90, durationSeconds: 40 }]
    }
  ];
  const today = setsForLiftDay(logs, "bench press", "2026-12-04");
  assert.deepEqual(today.map((set) => set.weightKg), [60, 600]);
  const fixed = removeLoggedSet(logs, today[1].ref);
  assert.deepEqual(fixed[0].sets.map((set) => [set.setNumber, set.weightKg]), [[1, 60]]);
  const emptied = removeLoggedSet(fixed, setsForLiftDay(fixed, "Bench Press", "2026-12-03")[0].ref);
  assert.deepEqual(emptied.map((log) => log.id), ["a"]);
});
