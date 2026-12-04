import { test } from "node:test";
import assert from "node:assert/strict";
import type { UserProfile } from "../../../types";
import { buildReadinessFactors, describeInjuries, getReadinessZone, ringDashOffset } from "../model";

test("the ring fills the same share as the score", () => {
  const circumference = 100;
  assert.ok(Math.abs(ringDashOffset(72, circumference) - 28) < 1e-9);
  assert.equal(ringDashOffset(0, circumference), 100);
  assert.equal(ringDashOffset(140, circumference), 0);
});

test("zones split at 40 and 70 and carry the safe jump into the plan", () => {
  assert.equal(getReadinessZone(70, 5).title, "Green zone");
  assert.match(getReadinessZone(70, 5).actionSteps.join(" "), /5% safe jump/);
  assert.equal(getReadinessZone(69, 5).title, "Yellow zone");
  assert.equal(getReadinessZone(40, 5).title, "Yellow zone");
  assert.equal(getReadinessZone(39, 5).title, "Red zone");
});

const profile = {
  sleepHours: 6,
  sleepQuality: 3,
  workHoursPerDay: 0,
  workDaysPerWeek: 0,
  lifestyleStress: "moderate",
  recoveryConsistency: "average",
  activityLevel: "moderate",
  injuries: []
} as unknown as UserProfile;

test("factors are clamped, labelled for direction, and describe no work honestly", () => {
  const factors = buildReadinessFactors(profile, {
    stressScore: 140,
    recoveryPotential: 55,
    totalSetsWeek: 30,
    totalWeightLiftedWeek: 4200
  });
  const byLabel = Object.fromEntries(factors.map((factor) => [factor.label, factor]));
  assert.equal(byLabel["Stress"].value, 100);
  assert.equal(byLabel["Stress"].hint, "lower is better");
  assert.equal(byLabel["Stress"].tone, "bad");
  assert.equal(byLabel["Training this week"].value, 100);
  assert.equal(byLabel["Sleep"].tone, "caution");
  assert.doesNotMatch(byLabel["Sleep"].note, /last night/);
  assert.match(byLabel["Work load"].note, /No regular work hours/);
  assert.equal(byLabel["Stress"].note, "Lifestyle stress is moderate.");
  assert.equal(byLabel["Work load"].tone, "good");
});

test("describeInjuries lists flagged areas", () => {
  assert.match(describeInjuries([{ area: "knee", note: "" }, { area: "back", note: "x" }]), /knee, back/);
  assert.match(describeInjuries([]), /No injuries flagged/);
});
