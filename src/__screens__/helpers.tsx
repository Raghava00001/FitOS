// Shared setup for screen tests: a fresh in-memory store, optionally seeded with a saved state.
import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { render, waitFor } from "@testing-library/react-native";
import { AppProvider } from "../store/AppContext";
import { STORAGE_KEY } from "../store/persistence";
import type { UserProfile } from "../types";

export const testProfile: UserProfile = {
  name: "Ravi",
  email: "",
  weightKg: 72,
  heightCm: 173,
  bodyFatPct: 18,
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

/** Clears storage, seeds a saved state if given, renders inside AppProvider and waits for hydration. */
export const renderWithApp = async (ui: React.ReactElement, saved?: Record<string, unknown>) => {
  await AsyncStorage.clear();
  if (saved) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  // Skip the one-time legacy import so it can't interfere.
  await AsyncStorage.setItem("fitos-legacy-memory-imported-v1", "test");
  const result = await render(<AppProvider>{ui}</AppProvider>);
  // Hydration is async. Once it finishes, the app saves its state, so wait for that save.
  if (!saved) await waitFor(async () => expect(await AsyncStorage.getItem(STORAGE_KEY)).not.toBeNull());
  return result;
};

/** The state the app last saved. */
export const savedState = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? "null");
