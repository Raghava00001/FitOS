import { test } from "node:test";
import assert from "node:assert/strict";
import { formatShortDate } from "../../../engine/fitness";
import { buildExerciseHistoryRows, groupHistoryByDay, parseProfileEdit } from "../helpers";

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();
const bench = { id: "bench", name: "Bench Press" };
const squat = { id: "squat", name: "Squat" };

test("sets logged one at a time on the same day form one session", () => {
  const rows = buildExerciseHistoryRows(bench, [
    { weight: 60, reps: 8, date: at(3, 18, 10) },
    { weight: 50, reps: 10, date: at(3, 18, 0) },
    { weight: 62.5, reps: 6, date: at(3, 18, 20) },
    { weight: 60, reps: 8, date: at(1, 9) }
  ]);
  assert.equal(rows.length, 2);
  const dec3 = rows.find((row) => row.day === "2026-12-03")!;
  assert.equal(dec3.setCount, 3);
  assert.equal(dec3.setsText, "50 kg x 10 / 60 kg x 8 / 62.5 kg x 6");
  assert.equal(dec3.lastAt, at(3, 18, 20));
});

test("history groups put the newest day and latest lift first", () => {
  const rows = [
    ...buildExerciseHistoryRows(bench, [{ weight: 60, reps: 8, date: at(3, 18) }]),
    ...buildExerciseHistoryRows(squat, [
      { weight: 100, reps: 5, date: at(3, 19) },
      { weight: 90, reps: 5, date: at(1, 19) }
    ])
  ];
  const groups = groupHistoryByDay(rows);
  assert.deepEqual(groups.map((group) => group.day), ["2026-12-03", "2026-12-01"]);
  assert.deepEqual(groups[0].logs.map((log) => log.exerciseName), ["Squat", "Bench Press"]);
});

test("formatShortDate reads a day key as that local day", () => {
  assert.equal(formatShortDate("2026-12-04"), "Dec 4");
});

const fields = { weight: "72.5", height: "175", sleepHours: "7", workHours: "8", goal: "lean body" as const, remindersOn: true };

test("parseProfileEdit accepts realistic values and maps reminders", () => {
  const result = parseProfileEdit({ ...fields, weight: "72,5", remindersOn: false });
  assert.ok(result.ok);
  if (result.ok) {
    assert.equal(result.value.weightKg, 72.5);
    assert.equal(result.value.reminderMode, "off");
  }
});

test("parseProfileEdit allows zero work hours but rejects unrealistic numbers", () => {
  assert.ok(parseProfileEdit({ ...fields, workHours: "0" }).ok);
  assert.equal(parseProfileEdit({ ...fields, weight: "" }).ok, false);
  assert.equal(parseProfileEdit({ ...fields, height: "17.5" }).ok, false);
  assert.equal(parseProfileEdit({ ...fields, sleepHours: "30" }).ok, false);
  assert.equal(parseProfileEdit({ ...fields, workHours: "-1" }).ok, false);
});
