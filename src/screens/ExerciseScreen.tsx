import React, { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { OptionChip, ScreenHero } from "../components/ui";
import { EXERCISES } from "../data/exercises";
import { formatShortDate, getExerciseById, getExerciseLogs, recommendProgression } from "../engine/fitness";
import { useExerciseMemory } from "../hooks/useExerciseMemory";
import type { ExerciseStackParamList } from "../navigation/types";
import { useApp } from "../store/AppContext";
import type { LoggedSet } from "../types";
import {
  buildTrendPoints,
  DASHBOARD_MODES,
  DashboardMode,
  dedupeMemoryHistory,
  DraftSet,
  makeDrafts
} from "./exercise/helpers";
import { PlanPanel } from "./exercise/PlanPanel";
import { useExerciseStyles } from "./exercise/styles";
import { TodayPanel } from "./exercise/TodayPanel";
import { TrainPanel } from "./exercise/TrainPanel";
import { useWorkoutTimers } from "./exercise/useWorkoutTimers";

type Props = NativeStackScreenProps<ExerciseStackParamList, "ExerciseToday">;

/**
 * Exercise tab shell: owns the selected exercise, its draft sets and the
 * quick-log form, and hands each dashboard mode to its own panel in ./exercise.
 */
export const ExerciseScreen = ({ navigation }: Props) => {
  const { state, metrics, logWorkout, palette } = useApp();
  const styles = useExerciseStyles();
  const profile = state.profile;
  const [dashboardMode, setDashboardMode] = useState<DashboardMode>("today");
  // Picking an exercise opens ExerciseDetail, so this stays on the default lift here.
  const [selectedExerciseId] = useState(EXERCISES[0].id);
  const [draftSets, setDraftSets] = useState<DraftSet[]>(makeDrafts(20, 90));
  const [notes, setNotes] = useState("");
  const [quickWeight, setQuickWeight] = useState("");
  const [quickReps, setQuickReps] = useState("8");
  const [quickLogged, setQuickLogged] = useState(false);
  const [actionNote, setActionNote] = useState("Pick an exercise and log a set to build your weight memory.");

  const exercise = useMemo(() => getExerciseById(selectedExerciseId) ?? EXERCISES[0], [selectedExerciseId]);
  const exerciseLogs = useMemo(
    () => getExerciseLogs(state.workoutLogs, selectedExerciseId),
    [state.workoutLogs, selectedExerciseId]
  );
  const lastLog = exerciseLogs[0];
  const {
    hydrated: memoryHydrated,
    history: memoryHistory,
    lastSet: memoryLastSet,
    bestSet,
    logSet,
    logSets
  } = useExerciseMemory(exercise.name);
  const advice = useMemo(() => {
    if (!profile || !metrics) return null;
    return recommendProgression(profile, metrics, exercise, state.workoutLogs);
  }, [exercise, metrics, profile, state.workoutLogs]);

  const recommendedRestSeconds = Math.max(15, Number(draftSets[0]?.restSeconds) || exercise.restSeconds);
  const timers = useWorkoutTimers({
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    exerciseRestSeconds: exercise.restSeconds,
    recommendedRestSeconds,
    onNote: setActionNote
  });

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

  // Same fallback chain for the full-session draft sets.
  useEffect(() => {
    if (memoryLastSet) {
      setDraftSets(makeDrafts(memoryLastSet.weight, exercise.restSeconds, memoryLastSet.reps));
      return;
    }
    if (lastLog) {
      setDraftSets(
        lastLog.sets.map((set) => ({
          reps: `${set.reps}`,
          weightKg: `${set.weightKg}`,
          restSeconds: `${set.restSeconds}`
        }))
      );
      return;
    }
    setDraftSets(makeDrafts(advice?.recommendedWeightKg ?? 20, exercise.restSeconds));
  }, [selectedExerciseId, memoryLastSet?.date, lastLog?.id, advice?.recommendedWeightKg, exercise.restSeconds]);

  const trendPoints = useMemo(() => buildTrendPoints(memoryHistory), [memoryHistory]);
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
  const pageTitle = dashboardMode === "train" ? exercise.name : "Exercise";
  const pageEyebrow =
    dashboardMode === "train" ? "Exercise detail" : dashboardMode === "plan" ? "Split builder" : "Readiness-first training";
  const pageNote = dashboardMode === "train" ? actionNote : focusCopy;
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
    timers.startSession();
    timers.startRest(recommendedRestSeconds, false);
    setQuickLogged(true);
    setActionNote(`Logged ${exercise.name}: ${weight} kg x ${reps}. Memory updated for your next session.`);
    setTimeout(() => setQuickLogged(false), 1600);
  };

  const saveWorkout = async () => {
    const sets: LoggedSet[] = draftSets.map((set, index) => ({
      setNumber: index + 1,
      reps: Number(set.reps) || 0,
      weightKg: Number(set.weightKg) || 0,
      restSeconds: Number(set.restSeconds) || exercise.restSeconds,
      durationSeconds: 40
    }));
    if (!sets.some((set) => set.reps > 0 && Number.isFinite(set.weightKg))) {
      setActionNote("Add at least one valid set before saving the full session.");
      return;
    }
    logWorkout({ exerciseId: exercise.id, exerciseName: exercise.name, sets, notes });
    await logSets(sets.map((set) => ({ weightKg: set.weightKg, reps: set.reps })));
    const completedSessionLabel = timers.finishSession();
    setNotes("");
    setDashboardMode("today");
    setActionNote(
      `Saved ${sets.length} sets for ${exercise.name}.${completedSessionLabel ? ` Session ${completedSessionLabel}.` : ""} Full session and memory history are updated.`
    );
  };

  const addAnotherSet = () => {
    timers.startSession();
    setDraftSets((current) => [
      ...current,
      {
        reps: quickReps || "8",
        weightKg: quickWeight || `${advice?.recommendedWeightKg ?? 20}`,
        restSeconds: `${exercise.restSeconds}`
      }
    ]);
    setActionNote(`Added set ${draftSets.length + 1} for ${exercise.name}.`);
  };

  const changeDraftSet = (index: number, field: keyof DraftSet, value: string) =>
    setDraftSets((current) => current.map((item, rowIndex) => (rowIndex === index ? { ...item, [field]: value } : item)));

  const openReference = async () => {
    try {
      if (!(await Linking.canOpenURL(exercise.youtubeUrl))) {
        setActionNote("This device could not open the YouTube reference link.");
        return;
      }
      await Linking.openURL(exercise.youtubeUrl);
      setActionNote(`Opened the YouTube reference for ${exercise.name}.`);
    } catch {
      setActionNote("The reference link could not be opened right now.");
    }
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

      {dashboardMode === "train" ? (
        <TrainPanel
          exercise={exercise}
          advice={advice}
          trendPoints={trendPoints}
          onSelectExercise={selectExercise}
          onOpenReference={() => void openReference()}
          session={{
            exerciseName: exercise.name,
            draftSets,
            onChangeSet: changeDraftSet,
            recommendedRestSeconds,
            timers,
            onAddSet: addAnotherSet,
            notes,
            onNotesChange: setNotes,
            onSave: () => void saveWorkout()
          }}
        />
      ) : null}

      {dashboardMode === "plan" ? <PlanPanel onNote={setActionNote} /> : null}
    </ScrollView>
  );
};
