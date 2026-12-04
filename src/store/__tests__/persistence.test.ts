import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDailyTotals, normalizeHydratedState, parseStoredJson } from "../persistence";
import type { FoodLogEntry } from "../../types";

const NOW = "2026-12-04T10:00:00.000Z";

const food = (loggedAt: string, calories: number): FoodLogEntry =>
  ({ id: loggedAt, name: "Oats", calories, protein: 10, carbs: 20, fats: 5, loggedAt }) as FoodLogEntry;

test("empty or missing saves produce a valid hydrated state", () => {
  for (const input of [null, undefined, {}, "garbage", 42, []]) {
    const state = normalizeHydratedState(input, NOW);
    assert.equal(state.hydrated, true);
    assert.deepEqual(state.habits, []);
    assert.deepEqual(state.workoutLogs, []);
    assert.equal(state.profile, null);
    assert.deepEqual(state.dailyStreak, { current: 0, lastCheckInDate: null });
  }
});

test("wrong field types do not throw (they used to wipe the save)", () => {
  const state = normalizeHydratedState(
    {
      profile: { name: "Ravi", weightKg: 72, heightCm: 173 },
      habits: { not: "an array" },
      workoutLogs: "nope",
      foodLogs: [null, 5, food(NOW, 300)],
      completedChallengeIds: ["a", 7, null],
      activeChallenge: "broken",
      dailyStreak: { current: -3, lastCheckInDate: 99 },
    },
    NOW
  );
  assert.equal(state.profile?.name, "Ravi");
  assert.deepEqual(state.habits, []);
  assert.deepEqual(state.workoutLogs, []);
  assert.equal(state.foodLogs.length, 1);
  assert.deepEqual(state.completedChallengeIds, ["a"]);
  assert.equal(state.activeChallenge, null);
  assert.deepEqual(state.dailyStreak, { current: 0, lastCheckInDate: null });
});

test("habits from older saves get every field the engine expects", () => {
  const state = normalizeHydratedState(
    { habits: [{ id: "h", name: "Water", category: "Water", timeSlots: ["08:00", 9], streak: "5" }] },
    NOW
  );
  const [habit] = state.habits;
  assert.deepEqual(habit.timeSlots, ["08:00"]);
  assert.equal(habit.streak, 0);
  assert.equal(habit.lastCompletedDate, null);
  assert.deepEqual(habit.completedSlotsToday, []);
  assert.deepEqual(habit.historyDates, []);
});

test("food logs without a timestamp get one, and bad macros become 0", () => {
  const state = normalizeHydratedState({ foodLogs: [{ id: "x", name: "Rice", calories: "lots" }] }, NOW);
  assert.equal(state.foodLogs[0].loggedAt, NOW);
  assert.equal(state.foodLogs[0].calories, 0);
});

test("daily totals are rebuilt from food logs, ignoring stale stored totals", () => {
  const morning = new Date(2026, 11, 4, 1, 0).toISOString(); // 1 AM local
  const state = normalizeHydratedState(
    { foodLogs: [food(morning, 300), food(morning, 200)], dailyTotals: { "1999-01-01": { calories: 9999 } } },
    NOW
  );
  assert.deepEqual(Object.keys(state.dailyTotals), ["2026-12-04"]);
  assert.equal(state.dailyTotals["2026-12-04"].calories, 500);
});

test("buildDailyTotals sums per local day", () => {
  const totals = buildDailyTotals([
    food(new Date(2026, 11, 3, 23, 0).toISOString(), 100),
    food(new Date(2026, 11, 4, 0, 30).toISOString(), 200),
  ]);
  assert.equal(totals["2026-12-03"].calories, 100);
  assert.equal(totals["2026-12-04"].calories, 200);
});

test("parseStoredJson reports unreadable saves instead of throwing", () => {
  assert.deepEqual(parseStoredJson(null), { ok: true, value: null });
  assert.deepEqual(parseStoredJson('{"a":1}'), { ok: true, value: { a: 1 } });
  assert.deepEqual(parseStoredJson('{"a":'), { ok: false, raw: '{"a":' });
});

test("a restored profile with junk numbers is cleaned before any formula uses it", () => {
  const state = normalizeHydratedState({
    profile: {
      name: "",
      weightKg: 72,
      heightCm: 173,
      bodyFatPct: "lots",
      sleepHours: 40,
      sleepQuality: 9,
      ageYears: "old",
      sex: "robot",
      lifestyleStress: "extreme",
      injuries: "knee",
      supplementNames: null
    }
  });
  const profile = state.profile!;
  assert.equal(profile.name, "Athlete");
  assert.equal(profile.bodyFatPct, 20);
  assert.equal(profile.sleepHours, 16);
  assert.equal(profile.sleepQuality, 5);
  assert.equal(profile.ageYears, undefined);
  assert.equal(profile.sex, undefined);
  assert.equal(profile.lifestyleStress, "moderate");
  assert.deepEqual(profile.injuries, []);
  assert.deepEqual(profile.supplementNames, []);
});

test("a profile without a body size is treated as not onboarded", () => {
  assert.equal(normalizeHydratedState({ profile: { name: "Ravi" } }).profile, null);
});
