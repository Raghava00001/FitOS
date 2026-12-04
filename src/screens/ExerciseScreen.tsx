import React, { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { OptionChip, ScreenHero } from "../components/ui";
import { EXERCISES } from "../data/exercises";
import { formatShortDate, getExerciseById, getExerciseLogs, recommendProgression } from "../engine/fitness";
import { useExerciseMemory } from "../hooks/useExerciseMemory";
import type { ExerciseStackParamList } from "../navigation/types";
import { useApp } from "../store/AppContext";
import { DASHBOARD_MODES, DashboardMode, dedupeMemoryHistory } from "./exercise/helpers";
import { ExercisePickerPanel } from "./exercise/ExercisePickerPanel";
import { PlanPanel } from "./exercise/PlanPanel";
import { useExerciseStyles } from "./exercise/styles";
import { TodayPanel } from "./exercise/TodayPanel";

type Props = NativeStackScreenProps<ExerciseStackParamList, "ExerciseToday">;

/**
 * Exercise tab shell. Today = quick log for your current lift, Train = pick a
 * lift (full training happens on ExerciseDetail), Plan = split + ideas.
 */
export const ExerciseScreen = ({ navigation }: Props) => {
  const { state, metrics, palette } = useApp();
  const styles = useExerciseStyles();
  const profile = state.profile;
  const [dashboardMode, setDashboardMode] = useState<DashboardMode>("today");
  // Today's quick log follows the most recently trained lift.
  const selectedExerciseId = useMemo(() => {
    const latest = state.workoutLogs.reduce<(typeof state.workoutLogs)[number] | undefined>(
      (best, log) => (!best || new Date(log.date).getTime() > new Date(best.date).getTime() ? log : best),
      undefined
    );
    return latest && getExerciseById(latest.exerciseId) ? latest.exerciseId : EXERCISES[0].id;
  }, [state.workoutLogs]);
  const [quickWeight, setQuickWeight] = useState("");
  const [quickReps, setQuickReps] = useState("8");
  const [quickLogged, setQuickLogged] = useState(false);
  const [actionNote, setActionNote] = useState<string | null>(null);

  const exercise = useMemo(() => getExerciseById(selectedExerciseId) ?? EXERCISES[0], [selectedExerciseId]);
  const exerciseLogs = useMemo(
    () => getExerciseLogs(state.workoutLogs, selectedExerciseId),
    [state.workoutLogs, selectedExerciseId]
  );
  const lastLog = exerciseLogs[0];
  const { hydrated: memoryHydrated, history: memoryHistory, lastSet: memoryLastSet, bestSet, logSet } =
    useExerciseMemory(exercise.name);
  const advice = useMemo(() => {
    if (!profile || !metrics) return null;
    return recommendProgression(profile, metrics, exercise, state.workoutLogs);
  }, [exercise, metrics, profile, state.workoutLogs]);

  // Prefill the quick-log form from memory, then the last saved log, then the coach suggestion.
  useEffect(() => {
    if (memoryLastSet) {
      setQuickWeight(`${memoryLastSet.weight}`);
      setQuickReps(`${memoryLastSet.reps}`);
      return;
    }
    const previousSet = lastLog?.sets[lastLog.sets.length - 1];
    if (previousSet) {
      setQuickWeight(`${previousSet.weightKg}`);
      setQuickReps(`${previousSet.reps}`);
      return;
    }
    setQuickWeight(`${advice?.recommendedWeightKg ?? 20}`);
    setQuickReps("8");
  }, [memoryLastSet?.date, lastLog?.id, advice?.recommendedWeightKg, selectedExerciseId]);

  const recentMemorySets = useMemo(
    () =>
      dedupeMemoryHistory(memoryHistory)
        .slice(-4)
        .reverse()
        .map((entry, index) => ({ ...entry, key: `${entry.date}-${entry.weight}-${entry.reps}-${index}` })),
    [memoryHistory]
  );

  const fallbackLastSet = lastLog?.sets[lastLog.sets.length - 1];
  const displayLastSet =
    memoryLastSet ?? (fallbackLastSet ? { weight: fallbackLastSet.weightKg, reps: fallbackLastSet.reps } : null);

  const focusCopy = !metrics
    ? "Complete onboarding so FitOS can personalize your load, readiness, and split."
    : metrics.readinessScore < 40
      ? "Mobility, walking, or technique work will move you forward more than heavy loading today."
      : advice?.summary ?? "Log your first working set so FitOS can start learning this exercise.";
  const pageTitle = dashboardMode === "train" ? "Pick a lift" : "Exercise";
  const pageEyebrow =
    dashboardMode === "train" ? "Train" : dashboardMode === "plan" ? "Split builder" : "Readiness-first training";
  // Show feedback from the last action (log, check-in, plan pick) once there is any.
  const pageNote = actionNote ?? focusCopy;
  const readinessAccent =
    metrics && metrics.readinessScore < 40 ? palette.red : metrics && metrics.readinessScore < 70 ? palette.gold : palette.orange;

  const openReadiness = () => navigation.push("Readiness");
  const selectExercise = (exerciseId: string) => navigation.push("ExerciseDetail", { exerciseId });

  const handleQuickLog = async () => {
    const trimmedWeight = quickWeight.trim();
    const trimmedReps = quickReps.trim();
    if (!trimmedWeight || !trimmedReps) {
      setActionNote("Enter both weight and reps before logging a set.");
      return;
    }
    const weight = Number(trimmedWeight);
    const reps = Number(trimmedReps);
    if (!Number.isFinite(weight) || !Number.isFinite(reps) || reps <= 0) {
      setActionNote("Use numeric values for weight and reps so FitOS can store the set correctly.");
      return;
    }
    await logSet(weight, reps);
    setQuickLogged(true);
    setActionNote(`Logged ${exercise.name}: ${weight} kg x ${reps}. Memory updated for your next session.`);
    setTimeout(() => setQuickLogged(false), 1600);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ScreenHero
        eyebrow={pageEyebrow}
        title={pageTitle}
        subtitle={pageNote}
        metric={`${metrics?.readinessScore ?? "--"}`}
        metricLabel="ready"
        accent={readinessAccent}
        icon={dashboardMode === "plan" ? "map-outline" : dashboardMode === "train" ? "barbell-outline" : "flash-outline"}
      />

      <View style={styles.pageMetaRow}>
        <View style={styles.pageMetaPill}>
          <Text style={styles.pageMetaLabel}>Today</Text>
          <Text style={styles.pageMetaValue}>{formatShortDate(new Date().toISOString())}</Text>
        </View>
        <Pressable
          onPress={openReadiness}
          style={({ pressed }) => [styles.pageMetaPill, styles.pageMetaPillButton, pressed ? styles.pageMetaPillPressed : null]}
        >
          <Text style={styles.pageMetaLabel}>Readiness</Text>
          <Text style={[styles.pageMetaValue, styles.pageMetaValueAccent]}>{metrics?.readinessScore ?? "--"}</Text>
          <View style={styles.pageMetaActionRow}>
            <Text style={styles.pageMetaAction}>Open full breakdown</Text>
            <Ionicons name="chevron-forward" size={14} color={palette.orange} />
          </View>
        </Pressable>
      </View>

      <View style={styles.modeRow}>
        {DASHBOARD_MODES.map((mode) => (
          <OptionChip
            key={mode.id}
            label={mode.label}
            selected={dashboardMode === mode.id}
            onPress={() => setDashboardMode(mode.id)}
          />
        ))}
      </View>

      {dashboardMode === "today" ? (
        <TodayPanel
          exerciseName={exercise.name}
          onOpenExercise={() => selectExercise(exercise.id)}
          quickLog={{
            memoryHydrated,
            bestSet,
            lastSet: displayLastSet,
            recentSets: recentMemorySets,
            weight: quickWeight,
            reps: quickReps,
            onWeightChange: setQuickWeight,
            onRepsChange: setQuickReps,
            justLogged: quickLogged,
            onLog: () => void handleQuickLog()
          }}
          advice={advice}
          onNote={setActionNote}
          onOpenReadiness={openReadiness}
        />
      ) : null}

      {dashboardMode === "train" ? <ExercisePickerPanel onOpenExercise={selectExercise} /> : null}

      {dashboardMode === "plan" ? <PlanPanel onNote={setActionNote} /> : null}
    </ScrollView>
  );
};
