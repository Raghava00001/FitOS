// Onboarding form: option lists, initial answers, per-step validation and the final profile.
// Pure (no React) so it can be unit tested.
import { firstProfileError, readNumber } from "../../engine/profileInput";
import type {
  ActivityLevel,
  FitnessGoal,
  FoodPreference,
  LifestyleStress,
  MedicalFlag,
  MedicalFlagArea,
  RecoveryConsistency,
  ReminderMode,
  SportType,
  UserProfile
} from "../../types";

export const GOALS: FitnessGoal[] = [
  "fat loss",
  "lean body",
  "bulking",
  "strength gain",
  "bodybuilding",
  "Olympic-style fitness",
  "sports-based fitness"
];
export const SPORTS: SportType[] = ["running", "javelin", "throws", "badminton", "bowling", "batting", "other sports"];
export const FOOD_PREFS: FoodPreference[] = [
  "vegetarian",
  "non-vegetarian",
  "eggetarian",
  "Indian",
  "salad-based",
  "high-protein",
  "fat-loss",
  "muscle-gain"
];
export const STRESS_LEVELS: LifestyleStress[] = ["low", "moderate", "high"];
export const ACTIVITY_LEVELS: ActivityLevel[] = ["low", "moderate", "high"];
export const RECOVERY_LEVELS: RecoveryConsistency[] = ["poor", "average", "good"];
export const INJURY_AREAS: MedicalFlagArea[] = ["knee", "shoulder", "back", "elbow", "other"];
export const REMINDER_MODES: Array<{ id: ReminderMode; label: string }> = [
  { id: "notifications", label: "Phone reminders on" },
  { id: "off", label: "No reminders" }
];
export const TRAINING_DAYS_OPTIONS = [2, 3, 4, 5, 6];
export const SUPPLEMENT_OPTIONS = ["whey protein", "creatine", "multivitamin", "omega-3", "pre-workout", "recovery support"];

/** Used when the user leaves body fat blank, as the step's hint suggests. */
export const DEFAULT_BODY_FAT_PCT = 20;

export type OnboardingForm = {
  name: string;
  goal: FitnessGoal;
  primarySport: SportType;
  weightKg: string;
  heightCm: string;
  bodyFatPct: string;
  sleepHours: string;
  sleepQuality: 1 | 2 | 3 | 4 | 5;
  workHoursPerDay: string;
  workDaysPerWeek: string;
  lifestyleStress: LifestyleStress;
  activityLevel: ActivityLevel;
  recoveryConsistency: RecoveryConsistency;
  injuries: MedicalFlag[];
  medicalNotes: string;
  foodPreference: FoodPreference;
  followsDiet: boolean;
  takesSupplements: boolean;
  selectedSupplements: string[];
  customSupplement: string;
  trainingDaysPerWeek: number;
  reminderMode: ReminderMode;
};

export const INITIAL_FORM: OnboardingForm = {
  name: "",
  goal: "lean body",
  primarySport: "running",
  weightKg: "",
  heightCm: "",
  bodyFatPct: "",
  sleepHours: "7",
  sleepQuality: 3,
  workHoursPerDay: "8",
  workDaysPerWeek: "5",
  lifestyleStress: "moderate",
  activityLevel: "moderate",
  recoveryConsistency: "average",
  injuries: [],
  medicalNotes: "",
  foodPreference: "high-protein",
  followsDiet: true,
  takesSupplements: false,
  selectedSupplements: [],
  customSupplement: "",
  trainingDaysPerWeek: 4,
  reminderMode: "notifications"
};

export const STEPS = [
  { title: "Name and goal", subtitle: "Tell FitOS who you are and what you're training for." },
  { title: "Weight and height", subtitle: "Used for BMI, readiness and starting weights." },
  { title: "Body fat", subtitle: "Used for body-composition labels and your protein target." },
  { title: "Sleep and work", subtitle: "Used for your stress and recovery scores." },
  { title: "Stress and lifestyle", subtitle: "These set how hard FitOS lets you push on a given day." },
  { title: "Injuries and medical notes", subtitle: "FitOS steers loads and exercises away from flagged areas." },
  { title: "Diet and schedule", subtitle: "Your food style, supplements and training rhythm." }
] as const;

export const TOTAL_STEPS = STEPS.length;

/** The first problem with the answers on this step, or null when the user can move on. */
export const validateStep = (step: number, form: OnboardingForm): string | null => {
  switch (step) {
    case 1:
      return firstProfileError({ weightKg: form.weightKg, heightCm: form.heightCm });
    case 2:
      return form.bodyFatPct.trim() === "" ? null : firstProfileError({ bodyFatPct: form.bodyFatPct });
    case 3:
      return firstProfileError({
        sleepHours: form.sleepHours,
        workHoursPerDay: form.workHoursPerDay,
        workDaysPerWeek: form.workDaysPerWeek
      });
    default:
      return null;
  }
};

/** First step with a problem, so "Launch" can send the user back to it. */
export const firstInvalidStep = (form: OnboardingForm) => {
  for (let step = 0; step < TOTAL_STEPS; step += 1) {
    if (validateStep(step, form)) return step;
  }
  return null;
};

const oneDecimal = (raw: string) => Math.round(readNumber(raw) * 10) / 10;

/** Builds the profile. Call only after firstInvalidStep(form) is null. */
export const buildProfile = (form: OnboardingForm): UserProfile => ({
  name: form.name.trim() || "Athlete",
  email: "",
  weightKg: oneDecimal(form.weightKg),
  heightCm: Math.round(readNumber(form.heightCm)),
  bodyFatPct: form.bodyFatPct.trim() === "" ? DEFAULT_BODY_FAT_PCT : oneDecimal(form.bodyFatPct),
  sleepHours: oneDecimal(form.sleepHours),
  sleepQuality: form.sleepQuality,
  workHoursPerDay: oneDecimal(form.workHoursPerDay),
  workDaysPerWeek: Math.round(readNumber(form.workDaysPerWeek)),
  lifestyleStress: form.lifestyleStress,
  medicalNotes: form.medicalNotes.trim(),
  injuries: form.injuries,
  primaryGoal: form.goal,
  primarySport: form.goal === "sports-based fitness" ? form.primarySport : undefined,
  followsDiet: form.followsDiet,
  dietNotes: form.followsDiet ? `Prefers ${form.foodPreference}` : "Generate one",
  supplementNames: form.takesSupplements
    ? [...new Set([...form.selectedSupplements, form.customSupplement.trim()].filter(Boolean))]
    : [],
  reminderMode: form.reminderMode,
  trainingDaysPerWeek: form.trainingDaysPerWeek,
  foodPreference: form.foodPreference,
  activityLevel: form.activityLevel,
  recoveryConsistency: form.recoveryConsistency
});
