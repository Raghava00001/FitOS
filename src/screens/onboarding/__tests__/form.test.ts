import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProfileNumber } from "../../../engine/profileInput";
import { buildProfile, DEFAULT_BODY_FAT_PCT, firstInvalidStep, INITIAL_FORM, OnboardingForm, validateStep } from "../form";

const filled: OnboardingForm = { ...INITIAL_FORM, name: "  Ravi ", weightKg: "72,5", heightCm: "173", ageYears: "24", sex: "male" };

test("weight and height must be entered before moving on", () => {
  assert.match(validateStep(1, INITIAL_FORM) ?? "", /body weight/);
  assert.match(validateStep(1, { ...filled, heightCm: "17" }) ?? "", /height/);
  assert.match(validateStep(1, { ...filled, ageYears: "" }) ?? "", /age/);
  assert.match(validateStep(1, { ...filled, ageYears: "9" }) ?? "", /age/);
  assert.equal(validateStep(1, filled), null);
});

test("body fat is optional but must be realistic when given", () => {
  assert.equal(validateStep(2, filled), null);
  assert.match(validateStep(2, { ...filled, bodyFatPct: "80" }) ?? "", /body fat/);
});

test("zero work hours and days are accepted; impossible values are not", () => {
  assert.equal(validateStep(3, { ...filled, workHoursPerDay: "0", workDaysPerWeek: "0" }), null);
  assert.match(validateStep(3, { ...filled, workDaysPerWeek: "9" }) ?? "", /work days/);
  assert.match(validateStep(3, { ...filled, sleepHours: "" }) ?? "", /sleep/);
});

test("firstInvalidStep points at the step to fix", () => {
  assert.equal(firstInvalidStep(INITIAL_FORM), 1);
  assert.equal(firstInvalidStep(filled), null);
});

test("buildProfile keeps what the user typed instead of swapping in defaults", () => {
  const profile = buildProfile({
    ...filled,
    workHoursPerDay: "0",
    takesSupplements: true,
    selectedSupplements: ["creatine"],
    customSupplement: " creatine "
  });
  assert.equal(profile.name, "Ravi");
  assert.equal(profile.weightKg, 72.5);
  assert.equal(profile.workHoursPerDay, 0);
  assert.equal(profile.bodyFatPct, DEFAULT_BODY_FAT_PCT);
  assert.deepEqual(profile.supplementNames, ["creatine"]);
  assert.equal(profile.primarySport, undefined);
  assert.equal(buildProfile({ ...filled, name: " " }).name, "Athlete");
});

test("parseProfileNumber rounds to one decimal and rejects junk", () => {
  assert.deepEqual(parseProfileNumber("sleepHours", "7.25"), { ok: true, value: 7.3 });
  assert.equal(parseProfileNumber("weightKg", "abc").ok, false);
});
