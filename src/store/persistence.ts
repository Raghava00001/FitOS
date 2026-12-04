// Pure load/save helpers for the app state. No React or AsyncStorage here, so it is unit tested.
import { toLocalDayKey } from "../engine/dates";
import { normalizeCheckIn, upsertCheckIn } from "../engine/checkIn";
import type {
  AppState,
  DailyCheckIn,
  DailyMacroTotals,
  DailyStreakState,
  FoodLogEntry,
  Habit,
  UserProfile,
  WorkoutLog
} from "../types";

export const STORAGE_KEY = "fitos-state-v1";
export const USER_PROFILE_KEY = "user_profile";
/** Unreadable saves are copied here before anything can overwrite them. */
export const CORRUPT_BACKUP_PREFIX = "fitos-state-corrupt-";

export const initialDailyStreak: DailyStreakState = {
  current: 0,
  lastCheckInDate: null
};

export const initialState: AppState = {
  hydrated: false,
  profile: null,
  tab: "exercise",
  workoutLogs: [],
  habits: [],
  foodLogs: [],
  dailyTotals: {},
  activeChallenge: null,
  completedChallengeIds: [],
  activePlanId: null,
  dailyStreak: initialDailyStreak,
  checkIns: []
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asArray = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

const asStringArray = (value: unknown): string[] =>
  asArray<unknown>(value).filter((item): item is string => typeof item === "string");

const finiteOr = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

export const normalizeHabit = (habit: Habit): Habit => ({
  ...habit,
  timeSlots: asStringArray(habit.timeSlots),
  streak: Math.max(0, finiteOr(habit.streak, 0)),
  lastCompletedDate: typeof habit.lastCompletedDate === "string" ? habit.lastCompletedDate : null,
  completedSlotsToday: asStringArray(habit.completedSlotsToday),
  historyDates: asStringArray(habit.historyDates)
});

export const normalizeDailyStreak = (streak?: Partial<DailyStreakState> | null): DailyStreakState => ({
  current: typeof streak?.current === "number" && streak.current > 0 ? streak.current : 0,
  lastCheckInDate: typeof streak?.lastCheckInDate === "string" ? streak.lastCheckInDate : null
});

/** Daily macro totals keyed by local day, always derived from the food log (the source of truth). */
export const buildDailyTotals = (foodLogs: FoodLogEntry[]) =>
  foodLogs.reduce<Record<string, DailyMacroTotals>>((acc, entry) => {
    const dateKey = toLocalDayKey(entry.loggedAt);
    const current = acc[dateKey] ?? { calories: 0, protein: 0, carbs: 0, fats: 0 };
    acc[dateKey] = {
      calories: current.calories + entry.calories,
      protein: current.protein + entry.protein,
      carbs: current.carbs + entry.carbs,
      fats: current.fats + entry.fats
    };
    return acc;
  }, {});

const normalizeFoodLog = (entry: Partial<FoodLogEntry>, now: string): FoodLogEntry =>
  ({
    ...entry,
    calories: finiteOr(entry.calories, 0),
    protein: finiteOr(entry.protein, 0),
    carbs: finiteOr(entry.carbs, 0),
    fats: finiteOr(entry.fats, 0),
    loggedAt: typeof entry.loggedAt === "string" ? entry.loggedAt : now
  }) as FoodLogEntry;

const normalizeWorkoutLog = (log: WorkoutLog, now: string): WorkoutLog => ({
  ...log,
  exerciseName: typeof log.exerciseName === "string" ? log.exerciseName : "Exercise",
  date: typeof log.date === "string" ? log.date : now,
  sets: asArray<WorkoutLog["sets"][number]>(log.sets)
    .filter(isRecord)
    .map((set) => ({
      ...set,
      reps: finiteOr(set.reps, 0),
      weightKg: finiteOr(set.weightKg, 0),
      loggedAt: typeof set.loggedAt === "string" ? set.loggedAt : undefined
    }))
});

/**
 * Turns whatever was stored into a valid AppState. Tolerates missing fields
 * and wrong types (e.g. habits saved as an object) instead of throwing, since
 * a throw here used to fall back to an empty state that then overwrote the save.
 */
export const normalizeHydratedState = (input: unknown, now = new Date().toISOString()): AppState => {
  const parsed = isRecord(input) ? (input as Partial<AppState>) : {};
  const foodLogs = asArray<Partial<FoodLogEntry>>(parsed.foodLogs)
    .filter(isRecord)
    .map((entry) => normalizeFoodLog(entry, now));

  return {
    ...initialState,
    ...parsed,
    hydrated: true,
    profile: isRecord(parsed.profile) ? (parsed.profile as UserProfile) : null,
    workoutLogs: asArray<WorkoutLog>(parsed.workoutLogs).filter(isRecord).map((log) => normalizeWorkoutLog(log, now)),
    habits: asArray<Habit>(parsed.habits).filter(isRecord).map(normalizeHabit),
    foodLogs,
    // Rebuilt every load so older UTC-keyed totals move to local days.
    dailyTotals: buildDailyTotals(foodLogs),
    completedChallengeIds: asStringArray(parsed.completedChallengeIds),
    activeChallenge: isRecord(parsed.activeChallenge) ? parsed.activeChallenge : null,
    activePlanId: typeof parsed.activePlanId === "string" ? parsed.activePlanId : null,
    dailyStreak: normalizeDailyStreak(parsed.dailyStreak),
    checkIns: asArray<unknown>(parsed.checkIns)
      .map(normalizeCheckIn)
      .filter((entry): entry is DailyCheckIn => entry !== null)
      .reduce<DailyCheckIn[]>(upsertCheckIn, [])
  };
};

export type ParsedSave =
  | { ok: true; value: unknown }
  | { ok: false; raw: string };

/** JSON.parse that reports failure instead of throwing, so the caller can back up the raw text. */
export const parseStoredJson = (raw: string | null): ParsedSave => {
  if (raw === null) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false, raw };
  }
};
