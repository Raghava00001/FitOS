// Reads the per-lift histories saved before workout logs became the single source of sets.
// Used once, to import them into the logs; nothing writes these keys any more.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ExerciseMemoryEntry } from "../engine/workoutLog";

const normalizeExerciseKey = (exerciseName: string) =>
  exerciseName.trim().replace(/\s/g, "_") || "exercise";

const normalizeLegacyKey = (exerciseName: string) =>
  exerciseName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "exercise";

const getExerciseMemoryKey = (exerciseName: string) =>
  `exercise_${normalizeExerciseKey(exerciseName || "exercise")}`;

const getLegacyStorageKey = (exerciseName: string) =>
  `fitos-exercise-memory-${normalizeLegacyKey(exerciseName || "exercise")}`;

const normalizeEntry = (entry: unknown): ExerciseMemoryEntry | null => {
  if (!entry || typeof entry !== "object") return null;

  const candidate = entry as {
    weight?: unknown;
    weightKg?: unknown;
    reps?: unknown;
    date?: unknown;
  };

  const weight =
    typeof candidate.weight === "number"
      ? candidate.weight
      : typeof candidate.weightKg === "number"
        ? candidate.weightKg
        : null;

  if (weight === null || typeof candidate.reps !== "number") return null;

  return {
    weight,
    reps: candidate.reps,
    date: typeof candidate.date === "string" ? candidate.date : new Date().toISOString()
  };
};

const parseHistory = (raw: string | null): ExerciseMemoryEntry[] => {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEntry).filter((entry): entry is ExerciseMemoryEntry => entry !== null);
  } catch {
    return [];
  }
};


const loadStoredHistory = async (storageKey: string, legacyKey: string) => {
  const currentRaw = await AsyncStorage.getItem(storageKey);
  if (currentRaw !== null) return parseHistory(currentRaw);
  return parseHistory(await AsyncStorage.getItem(legacyKey));
};

export const readLegacyExerciseMemory = async (exerciseName: string) => {
  const storageKey = getExerciseMemoryKey(exerciseName);
  const legacyKey = getLegacyStorageKey(exerciseName);
  return loadStoredHistory(storageKey, legacyKey);
};
