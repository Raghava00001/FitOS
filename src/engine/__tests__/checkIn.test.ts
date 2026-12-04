import { test } from "node:test";
import assert from "node:assert/strict";
import type { DailyCheckIn, UserProfile } from "../../types";
import { checkInReadinessAdjustment, MAX_CHECK_INS, normalizeCheckIn, upsertCheckIn } from "../checkIn";
import { deriveMetrics } from "../fitness";
import { normalizeHydratedState } from "../../store/persistence";

const checkIn = (date: string, overrides: Partial<DailyCheckIn> = {}): DailyCheckIn => ({
  date,
  sleepHours: 7,
  sleepQuality: 3,
  soreness: 2,
  energy: 3,
  ...overrides
});

const profile: UserProfile = {
  name: "Test",
  email: "",
  weightKg: 72,
  heightCm: 173,
  bodyFatPct: 18,
  sleepHours: 7,
  sleepQuality: 3,
  workHoursPerDay: 8,
  workDaysPerWeek: 5,
  lifestyleStress: "moderate",
  medicalNotes: "",
  injuries: [],
  primaryGoal: "lean body",
  followsDiet: true,
  dietNotes: "",
  supplementNames: [],
  reminderMode: "off",
  trainingDaysPerWeek: 4,
  foodPreference: "high-protein",
  activityLevel: "moderate",
  recoveryConsistency: "average"
};

test("one check-in per day; a new answer replaces that day's", () => {
  const list = upsertCheckIn([checkIn("2026-12-03")], checkIn("2026-12-04"));
  const updated = upsertCheckIn(list, checkIn("2026-12-04", { energy: 5 }));
  assert.deepEqual(updated.map((entry) => entry.date), ["2026-12-03", "2026-12-04"]);
  assert.equal(updated[1].energy, 5);
});

test("only the newest check-ins are kept", () => {
  let list: DailyCheckIn[] = [];
  for (let day = 0; day < MAX_CHECK_INS + 5; day += 1) {
    list = upsertCheckIn(list, checkIn(new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10)));
  }
  assert.equal(list.length, MAX_CHECK_INS);
  assert.equal(list[0].date, "2026-01-06");
});

test("normalizeCheckIn rejects malformed entries", () => {
  assert.deepEqual(normalizeCheckIn(checkIn("2026-12-04")), checkIn("2026-12-04"));
  assert.equal(normalizeCheckIn({ ...checkIn("2026-12-04"), soreness: 9 }), null);
  assert.equal(normalizeCheckIn({ ...checkIn("yesterday") }), null);
  assert.equal(normalizeCheckIn(null), null);
});

test("soreness and energy move readiness in the expected direction", () => {
  assert.equal(checkInReadinessAdjustment(null), 0);
  assert.ok(checkInReadinessAdjustment(checkIn("d", { soreness: 1, energy: 5 })) > 0);
  assert.ok(checkInReadinessAdjustment(checkIn("d", { soreness: 5, energy: 1 })) < -20);
});

test("a bad night and heavy soreness lower today's readiness versus the usual profile", () => {
  const usual = deriveMetrics(profile, [], []);
  const rough = deriveMetrics(profile, [], [], checkIn("2026-12-04", { sleepHours: 4.5, sleepQuality: 1, soreness: 5, energy: 1 }));
  assert.equal(usual.usesCheckIn, false);
  assert.equal(rough.usesCheckIn, true);
  assert.ok(rough.readinessScore < usual.readinessScore - 20);
  // Sleep counts once, in readiness; life strain only covers stress from outside training.
  assert.equal(rough.stressScore, usual.stressScore);
});

test("saved check-ins load cleaned, and old saves without them still load", () => {
  const state = normalizeHydratedState({
    checkIns: [checkIn("2026-12-04"), { date: "bad" }, checkIn("2026-12-04", { energy: 4 })]
  });
  assert.equal(state.checkIns.length, 1);
  assert.equal(state.checkIns[0].energy, 4);
  assert.deepEqual(normalizeHydratedState({}).checkIns, []);
});
