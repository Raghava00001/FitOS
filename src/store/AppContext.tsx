import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState as NativeAppState, Appearance, useColorScheme } from "react-native";
import { syncHabitReminders, notifyStreakMilestone, notifyStreakBroken, scheduleRecoveryReminder } from "../engine/reminders";
import { deriveMetrics } from "../engine/fitness";
import { generateDietPlan, recommendSupplements } from "../engine/nutrition";
import { getWorkoutSplitOptions } from "../engine/plans";
import {
  calculateRank,
  getRandomChallenge,
  makeDefaultHabits,
  completeHabitSlotForDay,
  normalizeHabitForToday,
  restoreHabitStreak,
  undoHabitSlotForDay
} from "../engine/habits";
import { localDateKey, toLocalDayKey } from "../engine/dates";
import { appendQuickSet, importLegacyMemory, removeLoggedSet, SetRef } from "../engine/workoutLog";
import { findCheckIn, upsertCheckIn } from "../engine/checkIn";
import { EXERCISES } from "../data/exercises";
import { readLegacyExerciseMemory } from "./legacyMemory";
import { PRE_RESTORE_PREFIX } from "./backup";
import {
  buildDailyTotals,
  CORRUPT_BACKUP_PREFIX,
  initialDailyStreak,
  initialState,
  normalizeHabit,
  normalizeHydratedState,
  parseStoredJson,
  STORAGE_KEY,
  USER_PROFILE_KEY
} from "./persistence";
import { AppPalette, getThemePalette } from "../theme";
import {
  AppState,
  DailyCheckIn,
  DailyMacroTotals,
  DailyStreakState,
  FoodItem,
  FoodLogEntry,
  Habit,
  ThemeMode,
  UserProfile,
  WorkoutLog
} from "../types";

type AppContextValue = {
  state: AppState;
  metrics: ReturnType<typeof deriveMetrics> | null;
  dietPlan: ReturnType<typeof generateDietPlan> | null;
  supplementPlan: string[];
  savedPlans: ReturnType<typeof getWorkoutSplitOptions>;
  rank: ReturnType<typeof calculateRank>;
  palette: AppPalette;
  themeMode: ThemeMode;
  setTab: (tab: AppState["tab"]) => void;
  completeOnboarding: (profile: UserProfile) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  logWorkout: (entry: Omit<WorkoutLog, "id" | "date"> & { date?: string }) => void;
  /** Adds one set to today's session for the lift. */
  logQuickSet: (input: {
    exerciseId: string;
    exerciseName: string;
    weightKg: number;
    reps: number;
    restSeconds: number;
    now: string;
    rir?: number;
  }) => void;
  completeHabitSlot: (habitId: string, slot: string) => void;
  undoHabitSlot: (habitId: string, slot: string) => void;
  addHabit: (habit: Pick<Habit, "name" | "category" | "timeSlots">) => void;
  logFood: (item: FoodItem) => void;
  /** Removes one food log entry (identified by its loggedAt timestamp). */
  removeFoodLog: (loggedAt: string) => void;
  /** Deletes one saved set (e.g. a typo); an emptied session is removed. */
  removeSet: (ref: SetRef) => void;
  removeHabit: (habitId: string) => void;
  choosePlan: (planId: string) => void;
  drawChallenge: () => void;
  completeChallenge: () => void;
  checkInDailyStreak: () => void;
  /** Today's check-in, if the user has done one. */
  todayCheckIn: DailyCheckIn | null;
  saveCheckIn: (checkIn: Omit<DailyCheckIn, "date">) => void;
  /**
   * Replaces all data with a parsed backup. The current data is copied to a
   * "before restore" key first; resolves false if that copy could not be made.
   */
  restoreBackup: (next: AppState) => Promise<boolean>;
  setThemeMode: (mode: ThemeMode) => void;
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

const createId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;


const daysBetween = (fromDateKey: string, toDateKey: string) => {
  const start = new Date(`${fromDateKey}T00:00:00`);
  const end = new Date(`${toDateKey}T00:00:00`);
  return Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
};

const themeFromScheme = (scheme: string | null | undefined): ThemeMode =>
  scheme === "light" ? "light" : "dark";

/** Set once the old per-lift histories have been merged into the saved workout logs. */
const LEGACY_MEMORY_IMPORTED_KEY = "fitos-legacy-memory-imported-v1";

/** Merges pre-unification per-lift histories into the workout logs (first launch after the update). */
const importLegacyMemoryIfNeeded = async (state: AppState): Promise<{ state: AppState; imported: boolean }> => {
  if ((await AsyncStorage.getItem(LEGACY_MEMORY_IMPORTED_KEY)) !== null) return { state, imported: false };
  const legacy = await Promise.all(
    EXERCISES.map(async (exercise) => ({ exercise, entries: await readLegacyExerciseMemory(exercise.name) }))
  );
  const workoutLogs = importLegacyMemory(
    state.workoutLogs,
    legacy.filter((item) => item.entries.length > 0),
    (index) => createId(`workout-imported-${index}`)
  );
  return { state: { ...state, workoutLogs }, imported: true };
};

const persistUserProfile = async (profile: UserProfile | null) => {
  if (!profile) return;
  try {
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.warn("FitOS profile persist failed", error);
  }
};

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const colorScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => themeFromScheme(colorScheme));
  const [state, setState] = useState<AppState>(initialState);
  const reminderSignatureRef = useRef<string>("");
  // Set when the save could not be read at all; stops us overwriting it this session.
  const persistBlockedRef = useRef(false);
  // True until the first save that includes imported legacy sets has landed.
  const legacyImportPendingRef = useRef(false);

  useEffect(() => {
    setThemeMode(themeFromScheme(colorScheme));
  }, [colorScheme]);

  useEffect(() => {
    const subscription = NativeAppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      setThemeMode(themeFromScheme(Appearance.getColorScheme() ?? colorScheme));
    });
    return () => subscription.remove();
  }, [colorScheme]);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const stored = parseStoredJson(await AsyncStorage.getItem(STORAGE_KEY));
        if (!stored.ok) {
          // Keep the unreadable save before the persist effect writes a fresh state over it.
          await AsyncStorage.setItem(`${CORRUPT_BACKUP_PREFIX}${Date.now()}`, stored.raw);
          console.warn("FitOS save was unreadable; backed it up and started fresh");
        }
        let parsed = (stored.ok && stored.value && typeof stored.value === "object" ? stored.value : {}) as Partial<AppState>;

        if (!parsed.profile) {
          const savedProfile = parseStoredJson(await AsyncStorage.getItem(USER_PROFILE_KEY));
          if (savedProfile.ok && savedProfile.value) {
            parsed = { ...parsed, profile: savedProfile.value as UserProfile };
          }
        }

        const { state: withLegacy, imported } = await importLegacyMemoryIfNeeded(normalizeHydratedState(parsed));
        legacyImportPendingRef.current = imported;
        setState(withLegacy);
      } catch (error) {
        // Storage itself failed (not the data). Let the app open, but never persist
        // this session: an empty state would overwrite the user's real save.
        console.warn("FitOS state hydration failed; saving disabled this session", error);
        persistBlockedRef.current = true;
        setState((current) => ({ ...current, hydrated: true }));
      }
    };

    void hydrate();
  }, []);

  useEffect(() => {
    if (!state.hydrated || persistBlockedRef.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      .then(async () => {
        if (!legacyImportPendingRef.current) return;
        legacyImportPendingRef.current = false;
        await AsyncStorage.setItem(LEGACY_MEMORY_IMPORTED_KEY, new Date().toISOString());
      })
      .catch((error) => console.warn("FitOS state persist failed", error));
  }, [state]);

  const palette = useMemo(() => getThemePalette(themeMode), [themeMode]);

  const todayKey = localDateKey();
  const todayCheckIn = useMemo(() => findCheckIn(state.checkIns, todayKey), [state.checkIns, todayKey]);

  const metrics = useMemo(() => {
    if (!state.profile) return null;
    return deriveMetrics(
      state.profile,
      state.workoutLogs,
      state.habits.map((habit) => normalizeHabitForToday(habit)),
      todayCheckIn
    );
  }, [state.profile, state.workoutLogs, state.habits, todayCheckIn]);

  const dietPlan = useMemo(() => (state.profile ? generateDietPlan(state.profile) : null), [state.profile]);

  const supplementPlan = useMemo(() => (state.profile ? recommendSupplements(state.profile) : []), [state.profile]);

  const savedPlans = useMemo(() => {
    if (!state.profile || !metrics) return [];
    return getWorkoutSplitOptions(state.profile, metrics);
  }, [state.profile, metrics]);

  const rank = useMemo(
    () => calculateRank(state.workoutLogs, state.habits.map((habit) => normalizeHabitForToday(habit))),
    [state.workoutLogs, state.habits]
  );

  useEffect(() => {
    if (!state.hydrated || !state.profile) return;
    const signature = JSON.stringify({
      mode: state.profile.reminderMode,
      habits: state.habits.map((habit) => ({
        id: habit.id,
        name: habit.name,
        slots: habit.timeSlots
      }))
    });

    if (signature === reminderSignatureRef.current) return;
    reminderSignatureRef.current = signature;

    void syncHabitReminders(state.habits, state.profile.reminderMode).catch((error) => {
      console.warn("FitOS reminder sync failed", error);
    });
  }, [state.hydrated, state.profile?.reminderMode, state.habits]);

  const setTab: AppContextValue["setTab"] = (tab) => {
    setState((current) => ({ ...current, tab }));
  };

  const completeOnboarding: AppContextValue["completeOnboarding"] = (profile) => {
    const habits = makeDefaultHabits(profile).map(normalizeHabit);
    const seedMetrics = deriveMetrics(profile, [], habits);
    const plans = getWorkoutSplitOptions(profile, seedMetrics);
    setState((current) => ({
      ...current,
      profile,
      habits,
      dailyStreak: initialDailyStreak,
      activePlanId: plans[0]?.id ?? null
    }));
    void persistUserProfile(profile);
  };

  const updateProfile: AppContextValue["updateProfile"] = (updates) => {
    setState((current) => {
      if (!current.profile) return current;
      const nextProfile = {
        ...current.profile,
        ...updates
      };
      void persistUserProfile(nextProfile);
      return {
        ...current,
        profile: nextProfile
      };
    });
  };

  const checkInDailyStreak: AppContextValue["checkInDailyStreak"] = () => {
    setState((current) => {
      const today = localDateKey();
      const lastCheckInDate = current.dailyStreak.lastCheckInDate;
      if (lastCheckInDate === today) return current;

      if (!lastCheckInDate) {
        return {
          ...current,
          dailyStreak: { current: 1, lastCheckInDate: today },
        };
      }

      const gap = daysBetween(lastCheckInDate, today);
      if (gap === 1) {
        const next = current.dailyStreak.current + 1;
        // Fire milestone notification asynchronously
        void notifyStreakMilestone(next);
        return {
          ...current,
          dailyStreak: { current: next, lastCheckInDate: today },
        };
      }

      return {
        ...current,
        dailyStreak: { current: 1, lastCheckInDate: today },
      };
    });
  };

  const logWorkout: AppContextValue["logWorkout"] = (entry) => {
    setState((current) => ({
      ...current,
      workoutLogs: [
        {
          id: createId("workout"),
          date: entry.date ?? new Date().toISOString(),
          exerciseId: entry.exerciseId,
          exerciseName: entry.exerciseName,
          sets: entry.sets,
          notes: entry.notes
        },
        ...current.workoutLogs
      ]
    }));
  };

  const saveCheckIn: AppContextValue["saveCheckIn"] = (checkIn) => {
    setState((current) => ({
      ...current,
      checkIns: upsertCheckIn(current.checkIns, { ...checkIn, date: localDateKey() })
    }));
    // Checking in counts the day toward the daily streak.
    checkInDailyStreak();
  };

  const restoreBackup: AppContextValue["restoreBackup"] = async (next) => {
    if (persistBlockedRef.current) return false;
    try {
      await AsyncStorage.setItem(`${PRE_RESTORE_PREFIX}${Date.now()}`, JSON.stringify(state));
    } catch (error) {
      console.warn("FitOS could not keep a copy before restoring", error);
      return false;
    }
    setState({ ...next, hydrated: true, tab: state.tab });
    void persistUserProfile(next.profile);
    return true;
  };

  const logQuickSet: AppContextValue["logQuickSet"] = (input) => {
    setState((current) => ({
      ...current,
      workoutLogs: appendQuickSet(current.workoutLogs, { ...input, id: createId("workout") })
    }));
  };

  const completeHabitSlot: AppContextValue["completeHabitSlot"] = (habitId, slot) => {
    const today = localDateKey();
    const target = state.habits.find((habit) => habit.id === habitId);
    if (!target) return;
    const { habit: updated, streakIncreased } = completeHabitSlotForDay(normalizeHabit(target), slot, today);
    // Side effects stay outside the state updater so they fire exactly once.
    if (streakIncreased) void notifyStreakMilestone(updated.streak);
    setState((current) => ({
      ...current,
      habits: current.habits.map((habit) =>
        habit.id === habitId
          ? completeHabitSlotForDay(normalizeHabit(habit), slot, today).habit
          : normalizeHabitForToday(normalizeHabit(habit), today)
      ),
    }));
  };

  const undoHabitSlot: AppContextValue["undoHabitSlot"] = (habitId, slot) => {
    const today = localDateKey();
    setState((current) => ({
      ...current,
      habits: current.habits.map((habit) =>
        habit.id === habitId
          ? undoHabitSlotForDay(normalizeHabit(habit), slot, today)
          : normalizeHabitForToday(normalizeHabit(habit), today)
      ),
    }));
  };

  const addHabit: AppContextValue["addHabit"] = (habit) => {
    setState((current) => ({
      ...current,
      habits: [
        ...current.habits,
        {
          id: createId("habit"),
          ...habit,
          streak: 0,
          lastCompletedDate: null,
          completedSlotsToday: [],
          historyDates: []
        }
      ]
    }));
  };

  const logFood: AppContextValue["logFood"] = (item) => {
    const loggedAt = new Date().toISOString();
    const dateKey = toLocalDayKey(loggedAt);
    setState((current) => {
      const existing = current.dailyTotals[dateKey] ?? { calories: 0, protein: 0, carbs: 0, fats: 0 };
      return {
        ...current,
        foodLogs: [
          {
            ...item,
            loggedAt
          },
          ...current.foodLogs
        ],
        dailyTotals: {
          ...current.dailyTotals,
          [dateKey]: {
            calories: existing.calories + item.calories,
            protein: existing.protein + item.protein,
            carbs: existing.carbs + item.carbs,
            fats: existing.fats + item.fats
          }
        }
      };
    });
  };

  const removeSet: AppContextValue["removeSet"] = (ref) => {
    setState((current) => ({ ...current, workoutLogs: removeLoggedSet(current.workoutLogs, ref) }));
  };

  const removeHabit: AppContextValue["removeHabit"] = (habitId) => {
    setState((current) => ({ ...current, habits: current.habits.filter((habit) => habit.id !== habitId) }));
  };

  const removeFoodLog: AppContextValue["removeFoodLog"] = (loggedAt) => {
    setState((current) => {
      const foodLogs = current.foodLogs.filter((entry) => entry.loggedAt !== loggedAt);
      return { ...current, foodLogs, dailyTotals: buildDailyTotals(foodLogs) };
    });
  };

  const choosePlan: AppContextValue["choosePlan"] = (planId) => {
    setState((current) => ({ ...current, activePlanId: planId }));
  };


  const drawChallenge = () => {
    const challenge = getRandomChallenge();
    setState((current) => ({ ...current, activeChallenge: challenge }));
    // Remind at 20:00 if challenge isn't completed by end of day
    void scheduleRecoveryReminder(challenge.title, 20, 0);
  };


  const completeChallenge = () => {
    const today = localDateKey();
    setState((current) => {
      const activeChallenge = current.activeChallenge;
      if (!activeChallenge) return current;
      return {
        ...current,
        activeChallenge: null,
        completedChallengeIds: [...current.completedChallengeIds, activeChallenge.id],
        habits: current.habits.map((habit) => {
          return restoreHabitStreak(normalizeHabit(habit), today);
        })
      };
    });
  };

  const value: AppContextValue = {
    state,
    metrics,
    dietPlan,
    supplementPlan,
    savedPlans,
    rank,
    palette,
    themeMode,
    setTab,
    completeOnboarding,
    updateProfile,
    logWorkout,
    logQuickSet,
    todayCheckIn,
    saveCheckIn,
    restoreBackup,
    completeHabitSlot,
    undoHabitSlot,
    addHabit,
    logFood,
    removeFoodLog,
    removeSet,
    removeHabit,
    choosePlan,
    drawChallenge,
    completeChallenge,
    checkInDailyStreak,
    setThemeMode
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return context;
};
