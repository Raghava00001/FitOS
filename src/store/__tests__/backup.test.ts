import { test } from "node:test";
import assert from "node:assert/strict";
import { BACKUP_VERSION, buildBackup, parseBackup } from "../backup";
import { normalizeHydratedState } from "../persistence";

const state = normalizeHydratedState({
  profile: { name: "Ravi", weightKg: 72, heightCm: 173 },
  workoutLogs: [
    {
      id: "w1",
      exerciseId: "bench-press",
      exerciseName: "Bench Press",
      date: "2026-12-03T12:30:00.000Z",
      sets: [{ setNumber: 1, reps: 8, weightKg: 60, restSeconds: 120, durationSeconds: 40 }]
    }
  ],
  foodLogs: [{ name: "Paneer (150 g)", calories: 398, protein: 27.5, carbs: 1.8, fats: 31.2, loggedAt: "2026-12-03T14:00:00.000Z" }],
  checkIns: [{ date: "2026-12-03", sleepHours: 7, sleepQuality: 4, soreness: 2, energy: 4 }]
});

test("a backup round-trips everything the user entered", () => {
  const parsed = parseBackup(buildBackup(state, "2026-12-04T10:00:00.000Z"));
  assert.ok(parsed.ok);
  if (!parsed.ok) return;
  assert.equal(parsed.state.profile?.name, "Ravi");
  assert.deepEqual(parsed.state.workoutLogs, state.workoutLogs);
  assert.deepEqual(parsed.state.foodLogs, state.foodLogs);
  assert.deepEqual(parsed.state.checkIns, state.checkIns);
  assert.deepEqual(parsed.state.dailyTotals, state.dailyTotals);
  assert.deepEqual(
    { workouts: parsed.summary.workouts, sets: parsed.summary.sets, foods: parsed.summary.foods },
    { workouts: 1, sets: 1, foods: 1 }
  );
  assert.equal(parsed.summary.exportedAt, "2026-12-04T10:00:00.000Z");
});

test("a backup does not carry the screen the user was on", () => {
  const file = JSON.parse(buildBackup({ ...state, tab: "progress" }));
  assert.equal(file.state.tab, undefined);
  assert.equal(file.state.hydrated, undefined);
});

test("bad pastes get a clear reason instead of a crash", () => {
  assert.match((parseBackup("") as { error: string }).error, /Paste/);
  assert.match((parseBackup('{"app":"fitos","version":1,"state":{') as { error: string }).error, /incomplete/);
  assert.match((parseBackup('{"hello":1}') as { error: string }).error, /isn't a FitOS backup/);
  assert.match(
    (parseBackup(JSON.stringify({ app: "fitos", version: BACKUP_VERSION + 1, state: {} })) as { error: string }).error,
    /newer FitOS/
  );
  assert.match(
    (parseBackup(JSON.stringify({ app: "fitos", version: 1, state: { workoutLogs: [] } })) as { error: string }).error,
    /no profile/
  );
});
