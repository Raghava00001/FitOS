import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "../../data/exercises";
import { localDateKey, shiftDayKey } from "../dates";
import {
  calculateStressScore,
  deriveMetrics,
  describeReadinessRules,
  READINESS_WEIGHTS,
  recommendProgression,
  smallestLoadStep
} from "../fitness";
import type { DerivedMetrics, LoggedSet, UserProfile, WorkoutLog } from "../../types";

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
  lifestyleStress: "low",
  medicalNotes: "",
  injuries: [],
  primaryGoal: "strength gain",
  followsDiet: true,
  dietNotes: "",
  supplementNames: [],
  reminderMode: "off",
  trainingDaysPerWeek: 4,
  foodPreference: "high-protein",
  activityLevel: "moderate",
  recoveryConsistency: "good"
};

const exercise = (id: string) => EXERCISES.find((item) => item.id === id)!;
const metrics = (overrides: Partial<DerivedMetrics> = {}): DerivedMetrics => ({
  ...deriveMetrics(profile, [], []),
  readinessScore: 80,
  trainingLoadSuitability: "high",
  safeProgressionRangePct: 5,
  ...overrides
});
const logOf = (exerciseId: string, top: Partial<LoggedSet> & { weightKg: number; reps: number }, daysAgo = 2): WorkoutLog => ({
  id: `${exerciseId}-${daysAgo}`,
  exerciseId,
  exerciseName: exercise(exerciseId).name,
  date: `${shiftDayKey(localDateKey(), -daysAgo)}T10:00:00`,
  sets: [{ setNumber: 1, restSeconds: 120, durationSeconds: 40, ...top }]
});

test("a light isolation lift adds reps before a large relative jump", () => {
  const advice = recommendProgression(profile, metrics(), exercise("lateral-raise"), [
    logOf("lateral-raise", { weightKg: 5, reps: 20, rir: 2 })
  ]);
  assert.equal(advice.recommendedWeightKg, 5);
  assert.equal(advice.action, "hold");
  assert.equal(advice.targetReps, "21");
  assert.match(advice.summary, /20% jump/);
});

test("a light barbell at the top of its range still moves up one 2.5 kg step", () => {
  const advice = recommendProgression(profile, metrics(), exercise("lat-pulldown"), [
    logOf("lat-pulldown", { weightKg: 22.5, reps: 12, rir: 2 })
  ]);
  assert.equal(advice.recommendedWeightKg, 25);
  assert.equal(advice.targetReps, "8-10");
});

test("a heavy compound lift at the top of its range goes up by a share of the load", () => {
  const advice = recommendProgression(profile, metrics(), exercise("back-squat"), [
    logOf("back-squat", { weightKg: 140, reps: 8, rir: 3 })
  ]);
  assert.equal(advice.recommendedWeightKg, 147.5);
  assert.equal(advice.targetReps, "3-5");
  assert.equal(advice.action, "increase-large");
});

test("without reps in reserve, a compound jump stays small (about 2.5%)", () => {
  const advice = recommendProgression(profile, metrics(), exercise("back-squat"), [
    logOf("back-squat", { weightKg: 140, reps: 8 })
  ]);
  assert.equal(advice.recommendedWeightKg, 142.5);
  assert.equal(advice.action, "increase-small");
});

test("a set at failure is repeated, not loaded up", () => {
  const advice = recommendProgression(profile, metrics(), exercise("bench-press"), [
    logOf("bench-press", { weightKg: 100, reps: 10, rir: 0 })
  ]);
  assert.equal(advice.recommendedWeightKg, 100);
  assert.equal(advice.targetReps, "10");
});

test("below the top of the range, the next goal is one more rep at the same load", () => {
  const advice = recommendProgression(profile, metrics(), exercise("bench-press"), [
    logOf("bench-press", { weightKg: 100, reps: 7, rir: 2 })
  ]);
  assert.equal(advice.recommendedWeightKg, 100);
  assert.equal(advice.targetReps, "8");
});

test("low readiness lightens the load by about 10%", () => {
  const advice = recommendProgression(profile, metrics({ readinessScore: 30, trainingLoadSuitability: "rest" }), exercise("bench-press"), [
    logOf("bench-press", { weightKg: 100, reps: 10, rir: 3 })
  ]);
  assert.equal(advice.action, "reduce");
  assert.equal(advice.recommendedWeightKg, 90);
});

test("an injury on the lift holds the load even at the top of the range", () => {
  const injured = { ...profile, injuries: [{ area: "shoulder" as const, note: "" }] };
  const advice = recommendProgression(injured, metrics(), exercise("bench-press"), [
    logOf("bench-press", { weightKg: 100, reps: 10, rir: 4 })
  ]);
  assert.equal(advice.recommendedWeightKg, 100);
  assert.ok(advice.warnings.length > 0);
});

test("a first session gets a light opener and a rep range, not a max", () => {
  const advice = recommendProgression(profile, metrics(), exercise("bench-press"), []);
  assert.equal(advice.recommendedWeightKg, 22.5);
  assert.equal(advice.targetReps, "4-10");
});

test("smallest loadable steps match common gym equipment", () => {
  assert.equal(smallestLoadStep(5, "isolation"), 1);
  assert.equal(smallestLoadStep(20, "isolation"), 2);
  assert.equal(smallestLoadStep(100, "compound"), 2.5);
});

test("sleep counts only in readiness, not in life strain", () => {
  assert.equal(calculateStressScore({ ...profile, sleepHours: 4 }), calculateStressScore(profile));
  const rested = deriveMetrics(profile, [], []).readinessScore;
  const short = deriveMetrics({ ...profile, sleepHours: 5 }, [], []).readinessScore;
  assert.equal(rested - short, 2 * READINESS_WEIGHTS.perSleepHour);
});

test("two training days in a row are free; a longer run lowers readiness", () => {
  const days = (count: number) =>
    Array.from({ length: count }, (_, i) => logOf("bench-press", { weightKg: 60, reps: 8 }, i + 1));
  const two = deriveMetrics(profile, days(2), []).readinessScore;
  const one = deriveMetrics(profile, days(1), []).readinessScore;
  const five = deriveMetrics(profile, days(5), []).readinessScore;
  assert.equal(two, one);
  assert.ok(five < two);
});

test("the readiness explanation is built from the same weights the score uses", () => {
  const text = describeReadinessRules().join(" ");
  assert.match(text, new RegExp(`Starts at ${READINESS_WEIGHTS.base}`));
  assert.match(text, /not a medical or physiological measurement/);
});
