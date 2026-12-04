import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildTrendPoints,
  dedupeMemoryHistory,
  formatDuration,
  getDailyStreakView,
  makeDrafts,
} from "../helpers";
import type { ExerciseMemoryEntry } from "../../../hooks/useExerciseMemory";

const TODAY = "2026-12-04";

test("formatDuration pads and clamps", () => {
  assert.equal(formatDuration(0), "00:00");
  assert.equal(formatDuration(95), "01:35");
  assert.equal(formatDuration(-5), "00:00");
});

test("makeDrafts builds three independent sets", () => {
  const drafts = makeDrafts(60, 90, 5);
  assert.equal(drafts.length, 3);
  assert.deepEqual(drafts[0], { reps: "5", weightKg: "60", restSeconds: "90", rir: "" });
  drafts[0].reps = "1";
  assert.equal(drafts[1].reps, "5");
});

test("daily streak view: fresh, live, checked in, and missed", () => {
  assert.equal(getDailyStreakView({ current: 0, lastCheckInDate: null }, TODAY).buttonLabel, "Check in today");

  const live = getDailyStreakView({ current: 4, lastCheckInDate: "2026-12-03" }, TODAY);
  assert.equal(live.missed, false);
  assert.equal(live.headline, "Momentum is building. Protect it.");
  assert.equal(live.checkInNote, "Daily streak extended.");

  const checked = getDailyStreakView({ current: 8, lastCheckInDate: TODAY }, TODAY);
  assert.equal(checked.checkedToday, true);
  assert.equal(checked.headline, "Seven-day rhythm. Stay with it.");
  assert.equal(checked.pillLabel, "Checked today");

  const missed = getDailyStreakView({ current: 8, lastCheckInDate: "2026-12-01" }, TODAY);
  assert.equal(missed.missed, true);
  assert.equal(missed.pillLabel, "Broken streak");
  assert.equal(missed.checkInNote, "Missed a day. Daily streak restarted.");
});

test("dedupeMemoryHistory drops same-day repeats and keeps order", () => {
  const history: ExerciseMemoryEntry[] = [
    { date: "2026-12-01", weight: 60, reps: 8 },
    { date: "2026-12-01", weight: 60, reps: 8 },
    { date: "2026-12-02", weight: 62.5, reps: 8 },
  ];
  assert.deepEqual(
    dedupeMemoryHistory(history).map((entry) => entry.weight),
    [60, 62.5]
  );
});

test("buildTrendPoints keeps one point per day, newest five, oldest first", () => {
  const history: ExerciseMemoryEntry[] = ["01", "02", "02", "03", "04", "05", "06"].map((day, index) => ({
    date: `2026-12-${day}`,
    weight: 50 + index,
    reps: 8,
  }));
  const points = buildTrendPoints(history);
  assert.deepEqual(points.map((point) => point.date), ["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
  assert.equal(points[0].weight, 52); // last set logged on the 2nd wins
});
