import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estimateEnergy,
  generateDietPlan,
  katchMcArdleBmr,
  mifflinStJeorBmr,
  recommendSupplements
} from "../nutrition";
import type { UserProfile } from "../../types";

const base: UserProfile = {
  name: "Test",
  email: "",
  weightKg: 72,
  heightCm: 173,
  bodyFatPct: 18,
  bodyFatMeasured: true,
  ageYears: 24,
  sex: "male",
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

test("the published equations give their textbook values", () => {
  assert.equal(mifflinStJeorBmr(80, 180, 30, "male"), 1780);
  assert.equal(mifflinStJeorBmr(60, 165, 25, "female"), 1345.25);
  assert.ok(Math.abs(katchMcArdleBmr(72, 18) - 1645.264) < 0.01);
});

test("stress does not change calories (no unsupported metabolic penalty)", () => {
  const calm = generateDietPlan({ ...base, lifestyleStress: "low", workHoursPerDay: 6 });
  const stressed = generateDietPlan({ ...base, lifestyleStress: "high", workHoursPerDay: 14, sleepHours: 4 });
  assert.equal(calm.calories, stressed.calories);
});

test("skipped body fat uses Mifflin-St Jeor when age and sex are known", () => {
  const profile = { ...base, bodyFatPct: 20, bodyFatMeasured: false };
  const energy = estimateEnergy(profile);
  assert.equal(energy.bmr, mifflinStJeorBmr(72, 173, 24, "male"));
  assert.match(energy.basis[0], /Mifflin-St Jeor/);
});

test("a body fat that disagrees with age, height and weight is flagged", () => {
  const profile = { ...base, weightKg: 100, heightCm: 170, ageYears: 40, bodyFatPct: 4 };
  const basis = estimateEnergy(profile).basis.join(" ");
  assert.match(basis, /Check your body fat/);
});

test("old profiles without age or sex still get a plan, marked as an assumption", () => {
  const { ageYears, sex, ...legacy } = base;
  const plan = generateDietPlan({ ...legacy, bodyFatMeasured: false });
  assert.ok(plan.calories > 1200);
  assert.match(plan.basis.join(" "), /assumed/);
});

test("goal changes scale with maintenance, and the target never drops below resting energy", () => {
  const fatLoss = generateDietPlan({ ...base, primaryGoal: "fat loss" });
  assert.equal(fatLoss.calories, Math.round((fatLoss.maintenanceCalories * 0.8) / 10) * 10);
  const sedentaryCut = generateDietPlan({ ...base, primaryGoal: "fat loss", trainingDaysPerWeek: 0, activityLevel: "low" });
  assert.ok(sedentaryCut.calories >= sedentaryCut.bmr);
});

test("protein stays within 1.6-2.2 g/kg and uses a reference weight above BMI 30", () => {
  const lean = generateDietPlan(base);
  assert.ok(lean.protein / base.weightKg >= 1.6 && lean.protein / base.weightKg <= 2.2);
  const heavy = generateDietPlan({ ...base, weightKg: 130, heightCm: 170, primaryGoal: "fat loss" });
  assert.equal(heavy.protein, Math.round(25 * 1.7 * 1.7 * 2.2));
});

test("fat is at least 20% of calories and macros add up to the target", () => {
  for (const goal of ["fat loss", "bulking", "sports-based fitness"] as const) {
    const plan = generateDietPlan({ ...base, primaryGoal: goal });
    assert.ok(plan.fats * 9 >= plan.calories * 0.2 - 9, goal);
    const fromMacros = plan.protein * 4 + plan.carbs * 4 + plan.fats * 9;
    assert.ok(Math.abs(fromMacros - plan.calories) <= 10, goal);
  }
});

test("supplement suggestions stay with well-supported options", () => {
  const list = recommendSupplements({ ...base, lifestyleStress: "high", workHoursPerDay: 12 }).join(" ");
  assert.match(list, /creatine/);
  assert.doesNotMatch(list, /recovery support|multivitamin|pre-workout/);
});
