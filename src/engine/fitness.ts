import { CHALLENGE_POOL } from "../data/mockContent";
import { applyCheckInToProfile, checkInReadinessAdjustment } from "./checkIn";
import { EXERCISES } from "../data/exercises";
import { daysBetween, localDateKey, shiftDayKey, toLocalDayKey, weekStartKey } from "./dates";
import {
  Challenge,
  DailyCheckIn,
  DerivedMetrics,
  DietPlan,
  ExerciseDefinition,
  FoodPreference,
  Habit,
  JumpCheckResult,
  MedicalFlag,
  MuscleGroup,
  ProgressionAdvice,
  RankTitle,
  UserProfile,
  WorkoutLog,
  WorkoutPlanOption
} from "../types";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const roundToStep = (value: number, step = 2.5) =>
  Math.round(value / step) * step;

const todayKey = () => localDateKey();

/** Most recent log date, regardless of the order logs are stored in. */
const getLatestLogDate = (logs: WorkoutLog[]) =>
  logs.reduce<string | undefined>(
    (latest, log) =>
      !latest || new Date(log.date).getTime() > new Date(latest).getTime() ? log.date : latest,
    undefined
  );

const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Formats a timestamp or a local day key (YYYY-MM-DD, read as a local date rather than UTC midnight). */
export const formatShortDate = (value: string) => {
  const dayKey = DAY_KEY_PATTERN.exec(value);
  const date = dayKey ? new Date(Number(dayKey[1]), Number(dayKey[2]) - 1, Number(dayKey[3])) : new Date(value);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
};

/** Body fat for display; an unmeasured default is marked as assumed. */
export const formatBodyFat = (profile: Pick<UserProfile, "bodyFatPct" | "bodyFatMeasured">) =>
  profile.bodyFatMeasured === false ? `~${profile.bodyFatPct}% (assumed)` : `${profile.bodyFatPct}%`;

export const calculateBMI = (profile: UserProfile) => {
  const meters = profile.heightCm / 100;
  return profile.weightKg / (meters * meters);
};

export const getBMILabel = (bmi: number) => {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Balanced";
  if (bmi < 30) return "Overweight";
  return "High BMI";
};

export const getBodyCompositionLabel = (bodyFatPct: number) => {
  if (bodyFatPct < 12) return "Athletic";
  if (bodyFatPct < 18) return "Lean";
  if (bodyFatPct < 25) return "Average";
  return "Higher body-fat phase";
};

const getRecoveryBonus = (consistency: UserProfile["recoveryConsistency"]) =>
  ({ poor: 0, average: 6, good: 12 }[consistency]);

const getConsecutiveTrainingDays = (logs: WorkoutLog[]) => {
  if (!logs.length) return 0;
  const trainedDays = new Set(logs.map((log) => toLocalDayKey(log.date)));
  // A run counts if it ends today, or yesterday (today's session may not have happened yet).
  let cursor = todayKey();
  if (!trainedDays.has(cursor)) cursor = shiftDayKey(cursor, -1);
  let streak = 0;
  while (trainedDays.has(cursor)) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
};

const sumWeight = (logs: WorkoutLog[]) =>
  logs.reduce(
    (total, log) =>
      total + log.sets.reduce((setTotal, set) => setTotal + set.weightKg * set.reps, 0),
    0
  );

const getHabitConsistency = (habits: Habit[]) => {
  if (!habits.length) return 0;
  const maxStreak = Math.max(...habits.map((habit) => habit.streak), 0);
  const completionRate =
    habits.reduce(
      (acc, habit) =>
        acc + (habit.timeSlots.length > 0 ? habit.completedSlotsToday.length / habit.timeSlots.length : 0),
      0
    ) /
    habits.length;
  return clamp(Math.round(maxStreak * 2 + completionRate * 50), 0, 100);
};

// ---- Readiness and life strain ----
// These are rule-of-thumb estimates built from what the user enters, not physiological measurements.
// The weights below were set by hand and are kept in one place so they can be read, questioned and
// tuned. Each factor is counted once: sleep only in readiness, non-training stress only in strain,
// training load only through recent sessions. How the user says they feel (the daily check-in) has
// the largest single effect, because self-reported wellness tracks the training response better than
// most single objective markers (Saw, Main & Gastin, Br J Sports Med 2016).

export const STRAIN_WEIGHTS = {
  base: 10,
  /** Self-reported lifestyle stress: the main input. */
  lifestyle: { low: 0, moderate: 15, high: 30 } as Record<UserProfile["lifestyleStress"], number>,
  /** Per work hour over 8 a day, capped. */
  perLongWorkHour: 4,
  longWorkHoursCap: 20,
  /** Per work day over 5 a week, capped. */
  perExtraWorkDay: 4,
  extraWorkDaysCap: 8,
  /** Physical demand of the day outside training. */
  activity: { low: 0, moderate: 5, high: 10 } as Record<UserProfile["activityLevel"], number>,
  /** Recovery habits (stretching, walks, rest days) lower strain. */
  recoveryHabits: { poor: 0, average: 5, good: 10 } as Record<UserProfile["recoveryConsistency"], number>
};

/** Life strain, 0-100: stress from life outside training (work, self-reported stress, daily activity). */
export const calculateStressScore = (profile: UserProfile, _logs: WorkoutLog[] = []) => {
  const w = STRAIN_WEIGHTS;
  let score = w.base;
  score += w.lifestyle[profile.lifestyleStress] ?? 0;
  score += clamp((profile.workHoursPerDay - 8) * w.perLongWorkHour, 0, w.longWorkHoursCap);
  score += clamp((profile.workDaysPerWeek - 5) * w.perExtraWorkDay, 0, w.extraWorkDaysCap);
  score += w.activity[profile.activityLevel] ?? 0;
  score -= w.recoveryHabits[profile.recoveryConsistency] ?? 0;
  return clamp(Math.round(score), 0, 100);
};

export const READINESS_WEIGHTS = {
  base: 75,
  /** Per hour of sleep above or below 7 h (most adults need 7+ h: Watson et al., Sleep 2015). */
  perSleepHour: 6,
  sleepFloor: -18,
  sleepCeiling: 6,
  /** Per point of sleep quality above or below 3 on a 1-5 scale. */
  perSleepQualityPoint: 4,
  /** Share of life strain taken off readiness (strain 50 costs 10 points). */
  strainShare: 0.2,
  /** Back-to-back training days that cost nothing (normal in most splits), then a cost per extra day. */
  freeConsecutiveDays: 2,
  perExtraConsecutiveDay: 5,
  consecutiveCap: 15,
  /** Rest days since the last session, up to a cap. */
  perRestDay: 3,
  restCap: 9,
  /** Injuries mainly change exercise choice (handled per lift); a small overall cost, capped. */
  perInjury: 5,
  injuryCap: 10
};

/** Readiness before today's check-in, 0-100. */
export const calculateReadinessScore = (
  profile: UserProfile,
  stressScore: number,
  logs: WorkoutLog[]
) => {
  const w = READINESS_WEIGHTS;
  const consecutiveTrainingDays = getConsecutiveTrainingDays(logs);
  const lastWorkoutDate = getLatestLogDate(logs);
  const daysSinceLastWorkout = lastWorkoutDate ? daysBetween(lastWorkoutDate, todayKey()) : 3;
  let score = w.base;
  score += clamp((profile.sleepHours - 7) * w.perSleepHour, w.sleepFloor, w.sleepCeiling);
  score += (profile.sleepQuality - 3) * w.perSleepQualityPoint;
  score -= Math.round(stressScore * w.strainShare);
  score -= clamp((consecutiveTrainingDays - w.freeConsecutiveDays) * w.perExtraConsecutiveDay, 0, w.consecutiveCap);
  score += clamp(daysSinceLastWorkout * w.perRestDay, 0, w.restCap);
  score -= Math.min(profile.injuries.length * w.perInjury, w.injuryCap);
  return clamp(Math.round(score), 0, 100);
};

/** The rules above in plain words, for the "How this is estimated" panel. */
export const describeReadinessRules = () => {
  const w = READINESS_WEIGHTS;
  return [
    `Starts at ${w.base}, then each factor adds or takes away points.`,
    `Sleep: ${w.perSleepHour} points per hour above or below 7 h (from -${-w.sleepFloor} to +${w.sleepCeiling}), and ${w.perSleepQualityPoint} per point of sleep quality above or below 3/5.`,
    `How you feel (check-in): soreness from +5 (none) to -15 (very sore), energy from -8 to +8. This has the biggest effect, because how you feel tracks recovery better than most single measures (Saw et al. 2016).`,
    `Life strain: ${Math.round(w.strainShare * 100)}% of your strain score (work hours, work days, the stress you report, and how active your day is).`,
    `Training: no cost for up to ${w.freeConsecutiveDays} days in a row, then -${w.perExtraConsecutiveDay} per extra day (up to -${w.consecutiveCap}); +${w.perRestDay} per rest day since your last session (up to +${w.restCap}).`,
    `Injuries: -${w.perInjury} each (up to -${w.injuryCap}); they mainly change which lifts are suggested.`,
    "These weights are set by hand as a rule of thumb. The score is a guide for planning today's session, not a medical or physiological measurement."
  ];
};

export const calculateRecoveryPotential = (profile: UserProfile, stressScore: number) => {
  let potential = 55;
  potential += profile.sleepHours * 3;
  potential += profile.sleepQuality * 4;
  potential -= Math.round(stressScore * 0.35);
  potential += getRecoveryBonus(profile.recoveryConsistency);
  potential -= profile.injuries.length * 6;
  return clamp(Math.round(potential), 0, 100);
};

export const getTrainingLoadSuitability = (readiness: number, stress: number) => {
  if (readiness < 40) return "rest";
  if (readiness < 55 || stress > 70) return "recovery";
  if (readiness < 75) return "moderate";
  return "high";
};

export const deriveMetrics = (
  baseProfile: UserProfile,
  logs: WorkoutLog[],
  habits: Habit[],
  checkIn: DailyCheckIn | null = null
): DerivedMetrics => {
  // A check-in swaps in last night's sleep for the usual values; soreness and energy adjust readiness.
  const profile = applyCheckInToProfile(baseProfile, checkIn);
  const bmi = calculateBMI(profile);
  const stressScore = calculateStressScore(profile, logs);
  const readinessScore = clamp(
    calculateReadinessScore(profile, stressScore, logs) + checkInReadinessAdjustment(checkIn),
    0,
    100
  );
  const recoveryPotential = calculateRecoveryPotential(profile, stressScore);
  const loadSuitability = getTrainingLoadSuitability(readinessScore, stressScore);
  const lastWeekLogs = logs.filter((log) => daysBetween(log.date, todayKey()) <= 7);
  return {
    bmi: Number(bmi.toFixed(1)),
    bmiLabel: getBMILabel(bmi),
    stressScore,
    readinessScore,
    recoveryPotential,
    safeProgressionRangePct:
      loadSuitability === "high" ? 5 : loadSuitability === "moderate" ? 2.5 : 0,
    trainingLoadSuitability: loadSuitability,
    bodyCompositionLabel:
      profile.bodyFatMeasured === false ? "Body fat not measured" : getBodyCompositionLabel(profile.bodyFatPct),
    totalWeightLiftedWeek: Math.round(sumWeight(lastWeekLogs)),
    totalSetsWeek: lastWeekLogs.reduce((total, log) => total + log.sets.length, 0),
    consistencyRank: getHabitConsistency(habits),
    usesCheckIn: checkIn !== null
  };
};

export const getExerciseById = (exerciseId: string) =>
  EXERCISES.find((exercise) => exercise.id === exerciseId);

export const getExerciseLogs = (logs: WorkoutLog[], exerciseId: string) =>
  logs
    .filter((log) => log.exerciseId === exerciseId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

const getTopSet = (log: WorkoutLog | undefined) => {
  if (!log) return null;
  return [...log.sets].sort((a, b) => b.weightKg * b.reps - a.weightKg * a.reps)[0] ?? null;
};

export const getMedicalWarnings = (exercise: ExerciseDefinition, injuries: MedicalFlag[]) =>
  injuries
    .filter((injury) => exercise.cautionAreas.includes(injury.area))
    .map((injury) => {
      if (injury.area === "knee") {
        return `Knee note logged: ease heavy leg loading and keep ROM pain-free for ${exercise.name}.`;
      }
      if (injury.area === "shoulder") {
        return `Shoulder note logged: watch overhead or end-range loading and stay strict on ${exercise.name}.`;
      }
      return `${injury.area[0].toUpperCase()}${injury.area.slice(1)} note logged: adjust load and range of motion for ${exercise.name}.`;
    });

export const detectPlateau = (logs: WorkoutLog[], exerciseId: string) => {
  const recent = getExerciseLogs(logs, exerciseId).slice(0, 4);
  if (recent.length < 3) return false;
  const topSets = recent.map((log) => getTopSet(log)).filter(Boolean);
  if (topSets.length < 3) return false;
  const [latest, previous, older] = topSets as NonNullable<ReturnType<typeof getTopSet>>[];
  return (
    latest.weightKg === previous.weightKg &&
    previous.weightKg === older.weightKg &&
    latest.reps <= previous.reps &&
    previous.reps <= older.reps
  );
};

export const needsDeload = (logs: WorkoutLog[]) => {
  if (logs.length < 8) return false;
  const byWeek = new Map<string, number>();
  logs.forEach((log) => {
    const weekKey = weekStartKey(log.date);
    byWeek.set(weekKey, (byWeek.get(weekKey) ?? 0) + sumWeight([log]));
  });
  // Week keys are YYYY-MM-DD Mondays, so a string sort is chronological.
  const recentWeeks = [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, volume]) => volume)
    .slice(-6);
  if (recentWeeks.length < 4) return false;
  let progressiveWeeks = 0;
  for (let index = 1; index < recentWeeks.length; index += 1) {
    if (recentWeeks[index] >= recentWeeks[index - 1]) progressiveWeeks += 1;
  }
  return progressiveWeeks >= 4;
};

// ---- Load progression ----
// Double progression: keep the load and add reps until the top of the rep range, then add load and
// drop back to the bottom of the range. Jumps are a share of the current load, rounded to a step you
// can actually load, so a 5 kg raise and a 140 kg squat are treated in proportion. Reps in reserve
// (RIR, how many clean reps were left) stops a grinding set from triggering a jump (Helms et al.,
// Strength Cond J 2016). These are coaching rules of thumb, not a guarantee against injury.

/** Rep range for a lift, from its definition, or a sensible default for its category. */
export const parseRepRange = (exercise: ExerciseDefinition): { low: number; high: number } => {
  const match = /^(\d+)\s*-\s*(\d+)$/.exec(exercise.defaultRepRange.trim());
  if (match) return { low: Number(match[1]), high: Number(match[2]) };
  return exercise.category === "compound" ? { low: 5, high: 8 } : { low: 8, high: 12 };
};

/** The smallest jump that can usually be loaded: small dumbbells move by 1 kg, barbells by 2.5 kg. */
export const smallestLoadStep = (loadKg: number, category: ExerciseDefinition["category"]) => {
  if (category === "compound") return loadKg < 20 ? 1 : 2.5;
  return loadKg < 10 ? 1 : loadKg < 30 ? 2 : 2.5;
};

/** A share of the current load, never below the smallest loadable step. */
export const progressionIncrement = (loadKg: number, category: ExerciseDefinition["category"], pct: number) => {
  const step = smallestLoadStep(loadKg, category);
  return Math.max(step, roundToStep(loadKg * pct, step));
};

/**
 * Above this share, the next loadable step is too big a jump; add reps instead. 12.5% still lets a
 * 20 kg bar go to 22.5 kg, but stops a 5 kg dumbbell jumping to 6 kg (20%).
 */
export const MAX_JUMP_SHARE = 0.125;

const getStarterRecommendation = (profile: UserProfile, exercise: ExerciseDefinition) => {
  // A deliberately light opener: the first session finds the working weight by feel (RIR 2-3).
  if (exercise.category === "compound") return roundToStep(profile.weightKg * 0.3);
  if (exercise.category === "isolation") return Math.max(2, roundToStep(profile.weightKg * 0.08, 1));
  return 0;
};

export const recommendProgression = (
  profile: UserProfile,
  metrics: DerivedMetrics,
  exercise: ExerciseDefinition,
  logs: WorkoutLog[]
): ProgressionAdvice => {
  const exerciseLogs = getExerciseLogs(logs, exercise.id);
  const latestTopSet = getTopSet(exerciseLogs[0]);
  const warnings = getMedicalWarnings(exercise, profile.injuries);
  const plateau = detectPlateau(logs, exercise.id);
  const range = parseRepRange(exercise);
  const rangeText = `${range.low}-${range.high}`;
  const loaded = exercise.category === "compound" || exercise.category === "isolation";

  if (!latestTopSet) {
    const starter = getStarterRecommendation(profile, exercise);
    return {
      recommendedWeightKg: starter,
      incrementKg: 0,
      targetReps: rangeText,
      action: "hold",
      summary: loaded
        ? `Start ${exercise.name} light, around ${starter} kg, and find a weight you can lift for ${rangeText} reps with 2-3 left in reserve.`
        : `Use today's ${exercise.name} session to set a baseline.`,
      reasoning: [
        "No earlier log, so the opener is deliberately light; adjust it by feel on your first sets.",
        "Log your sets (and how many reps you had left) so the next session can progress from real numbers."
      ],
      warnings
    };
  }

  const load = latestTopSet.weightKg;
  const reps = latestTopSet.reps;
  const rir = latestTopSet.rir;
  const nearFailure = rir !== undefined && rir <= 1;
  const easy = rir !== undefined && rir >= 3;
  const reasoning = [
    `Last top set: ${load} kg x ${reps}${rir !== undefined ? ` with ${rir} rep${rir === 1 ? "" : "s"} in reserve` : ""}. Target range ${rangeText} reps.`,
    `Readiness estimate ${metrics.readinessScore}/100.`
  ];

  let increment = 0;
  let action: ProgressionAdvice["action"] = "hold";
  let targetReps = `${Math.min(reps + 1, range.high)}`;
  let summary: string;

  if (metrics.readinessScore < 40) {
    increment = -progressionIncrement(load, exercise.category, 0.1);
    if (load + increment < 0) increment = -load;
    action = "reduce";
    targetReps = rangeText;
    warnings.push("Readiness is below 40: a lighter day (about 10% less) or recovery work is the safer choice.");
    summary = `Take a lighter day: ${roundToStep(load + increment, smallestLoadStep(load, exercise.category))} kg for ${rangeText} easy reps.`;
  } else if (warnings.length > 0 || metrics.trainingLoadSuitability === "rest" || metrics.trainingLoadSuitability === "recovery") {
    summary = `Hold ${load} kg on ${exercise.name}; keep every rep pain-free and controlled.`;
    reasoning.push(warnings.length > 0 ? "A logged injury affects this lift, so the load is not increased." : "Readiness is low, so the load is held.");
  } else if (plateau) {
    summary = `Hold ${load} kg and change the stimulus: slower tempo, a variation, or a lighter week.`;
    warnings.push("Plateau: the same load for 3+ sessions without more reps. Try a tempo change, a variation or a deload.");
  } else if (!loaded || load <= 0) {
    summary = `Aim for ${targetReps} reps on ${exercise.name}, or make it harder before adding reps.`;
  } else if (reps >= range.high && !nearFailure) {
    const pct = exercise.category === "compound" && easy && metrics.readinessScore >= 75 ? 0.05 : exercise.category === "compound" ? 0.025 : 0.05;
    const jump = progressionIncrement(load, exercise.category, pct);
    if (jump / load > MAX_JUMP_SHARE && reps < range.high + 3) {
      targetReps = `${reps + 1}`;
      summary = `Stay at ${load} kg and add a rep: the next loadable step (+${jump} kg) would be a ${Math.round((jump / load) * 100)}% jump.`;
      reasoning.push("Small loads progress by reps first, then by the smallest step once the extra reps are solid.");
    } else {
      increment = jump;
      action = jump / load >= 0.05 ? "increase-large" : "increase-small";
      targetReps = `${range.low}-${Math.min(range.low + 2, range.high)}`;
      summary = `Add ${jump} kg: ${roundToStep(load + jump, smallestLoadStep(load, exercise.category))} kg for ${targetReps} reps.`;
      reasoning.push(`You reached the top of the range (${range.high}), so the load goes up about ${Math.round((jump / load) * 100)}% and reps reset.`);
    }
  } else if (nearFailure) {
    targetReps = `${reps}`;
    summary = `Repeat ${load} kg x ${reps} and aim to finish with a rep or two in reserve.`;
    reasoning.push("Your last top set was at or near failure, so FitOS repeats it before adding anything.");
  } else {
    summary = `Stay at ${load} kg and aim for ${targetReps} reps; add load once you hit ${range.high}.`;
  }

  const step = smallestLoadStep(load, exercise.category);
  const recommendedWeightKg = clamp(roundToStep(load + increment, step), 0, 999);
  if (rir === undefined && loaded) reasoning.push("Tip: log how many reps you had left; it makes these suggestions safer.");

  return { recommendedWeightKg, incrementKg: increment, targetReps, action, summary, reasoning, warnings };
};

/** One-line target for the next session, e.g. "Next: 62.5 kg x 6-8 reps". */
export const formatTarget = (advice: Pick<ProgressionAdvice, "recommendedWeightKg" | "targetReps">) =>
  advice.recommendedWeightKg > 0
    ? `Next: ${advice.recommendedWeightKg} kg x ${advice.targetReps} reps`
    : `Next: ${advice.targetReps} reps`;

/** Most steps a path will list; a longer path means the target is too far off to plan in one go. */
export const MAX_PATH_STEPS = 24;

/**
 * A staged path from today's load to a heavier target: each step is about 5% of the current load,
 * rounded to a loadable step (1 kg under 20 kg, 2.5 kg above), roughly one step a week.
 */
export const buildJumpCheck = (currentWeight: number, targetWeight: number): JumpCheckResult => {
  if (!(currentWeight > 0) || !Number.isFinite(targetWeight)) {
    return {
      percentageJump: 0,
      risk: "low",
      steps: [],
      summary: "Log a working weight first, then FitOS can plan the jump."
    };
  }
  const percentageJump = ((targetWeight - currentWeight) / currentWeight) * 100;
  const risk = percentageJump > 15 ? "high" : percentageJump > 8 ? "moderate" : "low";
  const steps: number[] = [currentWeight];
  let cursor = currentWeight;
  while (cursor < targetWeight && steps.length <= MAX_PATH_STEPS) {
    const unit = cursor < 20 ? 1 : 2.5;
    const next = Math.max(cursor + unit, roundToStep(cursor * 1.05, unit));
    cursor = Math.min(targetWeight, next);
    steps.push(Number(cursor.toFixed(2)));
  }
  const reached = steps[steps.length - 1] >= targetWeight;
  const weeks = steps.length - 1;
  const path = steps.join(" -> ");
  const jump = `That is a ${Math.round(percentageJump)}% jump.`;
  const summary = !reached
    ? `${jump} That is more than ${MAX_PATH_STEPS} small steps away: set a nearer target first. Start: ${path}.`
    : risk === "high"
      ? `${jump} Too big for one move. Take it in about ${weeks} steps, roughly one a week: ${path}.`
      : risk === "moderate"
        ? `${jump} Split it into ${weeks} steps: ${path}.`
        : `${jump} A small move: take it once your last session at ${currentWeight} kg felt solid.`;
  return {
    percentageJump: Number(percentageJump.toFixed(1)),
    risk,
    steps,
    summary
  };
};
