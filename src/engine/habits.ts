import { CHALLENGE_POOL } from "../data/mockContent";
import { EXERCISES } from "../data/exercises";
import { detectPlateau, needsDeload } from "./fitness";
import {
  Challenge,
  DerivedMetrics,
  Habit,
  MuscleGroup,
  RankTitle,
  UserProfile,
  WorkoutLog
} from "../types";

import { daysBetween, localDateKey } from "./dates";

export { daysBetween, localDateKey };

const todayKey = () => localDateKey();

const sumWeight = (logs: WorkoutLog[]) =>
  logs.reduce(
    (total, log) =>
      total + log.sets.reduce((setTotal, set) => setTotal + set.weightKg * set.reps, 0),
    0
  );

export const getExercisesByMuscle = (muscle: MuscleGroup) =>
  EXERCISES.filter((exercise) => exercise.targetMuscle === muscle);

export const calculateRank = (logs: WorkoutLog[], habits: Habit[]): RankTitle => {
  const totalVolume = sumWeight(logs);
  const avgStreak =
    habits.length > 0
      ? habits.reduce((total, habit) => total + habit.streak, 0) / habits.length
      : 0;
  const score = totalVolume / 1500 + avgStreak * 3 + logs.length * 2;
  if (score > 220) return "Monster";
  if (score > 150) return "Legendary";
  if (score > 95) return "Elite";
  if (score > 50) return "Strong";
  if (score > 20) return "Novice";
  return "Rookie";
};

/** Heaviest set ever logged (more reps wins a tie), e.g. "Bench: 80 kg x 5". */
export const getWorkoutPR = (logs: WorkoutLog[]) => {
  let best: { exerciseName: string; weightKg: number; reps: number } | null = null;
  for (const log of logs) {
    for (const set of log.sets) {
      if (!best || set.weightKg > best.weightKg || (set.weightKg === best.weightKg && set.reps > best.reps)) {
        best = { exerciseName: log.exerciseName, weightKg: set.weightKg, reps: set.reps };
      }
    }
  }
  return best ? `${best.exerciseName}: ${best.weightKg} kg x ${best.reps}` : null;
};

export const generateProgressBotMessage = (
  profile: UserProfile,
  metrics: DerivedMetrics,
  logs: WorkoutLog[],
  habits: Habit[]
) => {
  const totalTodayHabits = habits.reduce((total, habit) => total + habit.timeSlots.length, 0);
  const completedTodayHabits = habits.reduce(
    (total, habit) => total + habit.completedSlotsToday.length,
    0
  );
  const deload = needsDeload(logs);
  const lastPR = getWorkoutPR(logs);

  const lines = [
    metrics.readinessScore < 40
      ? "Recovery is leading today. Swap heavy compounds for mobility, walking, or lighter technique work."
      : `Readiness is ${metrics.readinessScore}/100, so today can support ${
          metrics.trainingLoadSuitability === "high" ? "a strong progression session" : "controlled productive work"
        }.`,
    `Life strain is ${metrics.stressScore}/100 and recovery potential is ${metrics.recoveryPotential}/100.`,
    `Habit execution today: ${completedTodayHabits}/${totalTodayHabits} reminders completed.`
  ];

  if (lastPR) lines.push(`Most recent notable PR marker: ${lastPR}.`);
  if (deload) lines.push("You have stacked 4-6 progressive weeks. A 60% volume deload is a smart next move.");
  if (profile.injuries.length > 0) lines.push("Keep injury notes active in exercise selection and trim loading on sensitive patterns.");
  if (metrics.stressScore > 65) lines.push("Fix today: protect sleep, trim junk volume, and keep rest times disciplined.");
  if (!deload && detectPlateau(logs, logs[0]?.exerciseId ?? "")) {
    lines.push("Plateau watch is active. Rotate a variation or add tempo/drop-set work on the stalled lift.");
  }
  return lines.join(" ");
};

export const getWeeklySummary = (logs: WorkoutLog[]) => {
  const weekly = logs.filter((log) => daysBetween(log.date, todayKey()) <= 7);
  return {
    sessions: weekly.length,
    sets: weekly.reduce((total, log) => total + log.sets.length, 0),
    volume: Math.round(sumWeight(weekly))
  };
};

export const getMonthlySummary = (logs: WorkoutLog[]) => {
  const monthly = logs.filter((log) => daysBetween(log.date, todayKey()) <= 30);
  return {
    sessions: monthly.length,
    sets: monthly.reduce((total, log) => total + log.sets.length, 0),
    volume: Math.round(sumWeight(monthly))
  };
};

export const getRandomChallenge = (): Challenge =>
  CHALLENGE_POOL[Math.floor(Math.random() * CHALLENGE_POOL.length)];

export const makeDefaultHabits = (_profile: UserProfile): Habit[] => {
  const habits: Habit[] = [
    {
      id: "habit-gym",
      name: "Gym",
      category: "Gym",
      timeSlots: ["18:00"],
      streak: 0,
      lastCompletedDate: null,
      completedSlotsToday: []
    },
    {
      id: "habit-water",
      name: "Water",
      category: "Water",
      timeSlots: ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
      streak: 0,
      lastCompletedDate: null,
      completedSlotsToday: [],
      targetEveryHours: 2
    },
    {
      id: "habit-tablets",
      name: "Tablets",
      category: "Tablets",
      timeSlots: ["07:10", "22:00"],
      streak: 0,
      lastCompletedDate: null,
      completedSlotsToday: []
    }
  ];

  return habits;
};

export const normalizeHabitForToday = (habit: Habit, today = todayKey()): Habit => {
  // Older saves have no completedSlotsDate; fall back to the last full completion.
  const slotsDay = habit.completedSlotsDate ?? habit.lastCompletedDate;
  if (slotsDay === today) return habit;
  return {
    ...habit,
    completedSlotsToday: [],
    completedSlotsDate: today,
    streakBeforeToday: null
  };
};

/** Streak value after fully completing a habit today: continues from yesterday, otherwise restarts. */
export const nextStreakOnComplete = (habit: Habit, today = todayKey()) => {
  if (habit.lastCompletedDate === today) return habit.streak;
  if (habit.lastCompletedDate && daysBetween(habit.lastCompletedDate, today) === 1) return habit.streak + 1;
  return 1;
};

/** Habits that had a streak but skipped at least one full day: eligible for a recovery challenge. */
export const getBrokenHabits = (habits: Habit[], today = todayKey()) =>
  habits.filter(
    (habit) =>
      habit.streak > 0 &&
      !!habit.lastCompletedDate &&
      daysBetween(habit.lastCompletedDate, today) > 1
  );

/** Habits with a live streak that still have open slots today. */
export const getAtRiskHabits = (habits: Habit[], today = todayKey()) =>
  habits.filter(
    (habit) =>
      habit.streak > 0 &&
      habit.completedSlotsToday.length < habit.timeSlots.length &&
      !getBrokenHabits([habit], today).length
  );

/** Ticks one slot for today. Returns the updated habit and whether the streak grew. */
export const completeHabitSlotForDay = (habit: Habit, slot: string, today = todayKey()) => {
  const normalized = normalizeHabitForToday(habit, today);
  if (!normalized.timeSlots.includes(slot) || normalized.completedSlotsToday.includes(slot)) {
    return { habit: normalized, streakIncreased: false };
  }
  const completedSlotsToday = [...normalized.completedSlotsToday, slot];
  const completedAll = normalized.timeSlots.every((item) => completedSlotsToday.includes(item));
  if (!completedAll) {
    return { habit: { ...normalized, completedSlotsToday, completedSlotsDate: today }, streakIncreased: false };
  }
  const streak = nextStreakOnComplete(normalized, today);
  const historyDates = normalized.historyDates ?? [];
  return {
    habit: {
      ...normalized,
      completedSlotsToday,
      completedSlotsDate: today,
      streak,
      lastCompletedDate: today,
      historyDates: historyDates.includes(today) ? historyDates : [...historyDates, today],
      streakBeforeToday:
        normalized.lastCompletedDate === today
          ? normalized.streakBeforeToday ?? null
          : { streak: normalized.streak, lastCompletedDate: normalized.lastCompletedDate }
    },
    streakIncreased: streak > normalized.streak
  };
};

/** Un-ticks one slot for today, rolling back today's streak credit if the habit was fully done. */
export const undoHabitSlotForDay = (habit: Habit, slot: string, today = todayKey()): Habit => {
  const normalized = normalizeHabitForToday(habit, today);
  if (!normalized.completedSlotsToday.includes(slot)) return normalized;
  const completedSlotsToday = normalized.completedSlotsToday.filter((item) => item !== slot);
  if (normalized.lastCompletedDate !== today) {
    return { ...normalized, completedSlotsToday, completedSlotsDate: today };
  }
  const previous = normalized.streakBeforeToday ?? {
    streak: Math.max(0, normalized.streak - 1),
    lastCompletedDate: null
  };
  return {
    ...normalized,
    completedSlotsToday,
    completedSlotsDate: today,
    streak: previous.streak,
    lastCompletedDate: previous.lastCompletedDate,
    historyDates: (normalized.historyDates ?? []).filter((day) => day !== today),
    streakBeforeToday: null
  };
};

/**
 * Recovery challenge reward: marks every slot done today and treats the missed
 * gap as covered, so the streak continues instead of restarting.
 */
export const restoreHabitStreak = (habit: Habit, today = todayKey()): Habit => {
  const normalized = normalizeHabitForToday(habit, today);
  if (normalized.lastCompletedDate === today) {
    return { ...normalized, completedSlotsToday: normalized.timeSlots };
  }
  const historyDates = normalized.historyDates ?? [];
  return {
    ...normalized,
    streak: normalized.streak + 1,
    lastCompletedDate: today,
    completedSlotsToday: normalized.timeSlots,
    completedSlotsDate: today,
    historyDates: historyDates.includes(today) ? historyDates : [...historyDates, today],
    streakBeforeToday: { streak: normalized.streak, lastCompletedDate: normalized.lastCompletedDate }
  };
};

/** A completed recovery challenge restores only the habits whose streak had broken. */
export const applyChallengeRecovery = (habits: Habit[], today = todayKey()): Habit[] => {
  const brokenIds = new Set(getBrokenHabits(habits.map((habit) => normalizeHabitForToday(habit, today)), today).map((habit) => habit.id));
  return habits.map((habit) => (brokenIds.has(habit.id) ? restoreHabitStreak(habit, today) : habit));
};
