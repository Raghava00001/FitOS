import React, { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { LineChart } from "react-native-chart-kit";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ExerciseDemo } from "../components/ExerciseDemo";
import { SetLogger } from "../components/SetLogger";
import { GhostButton, LabeledInput, MiniStat, PrimaryButton, SectionCard } from "../components/ui";
import { EXERCISES } from "../data/exercises";
import { formatShortDate, formatTarget, getExerciseById, getExerciseLogs, recommendProgression } from "../engine/fitness";
import { useExerciseMemory } from "../hooks/useExerciseMemory";
import type { ExerciseStackParamList } from "../navigation/types";
import { useApp } from "../store/AppContext";
import { radius, spacing } from "../theme";
import type { LoggedSet } from "../types";
import { buildTrendPoints, countLoggedDays, dedupeMemoryHistory, DraftSet, makeDrafts, parseRir } from "./exercise/helpers";
import { SessionLoggerCard } from "./exercise/SessionLoggerCard";
import { useWorkoutTimers } from "./exercise/useWorkoutTimers";

type Props = NativeStackScreenProps<ExerciseStackParamList, "ExerciseDetail">;

/** The one place to train a lift: memory, coach advice, form, trend and the full session logger. */
export const ExerciseDetailScreen = ({ route, navigation }: Props) => {
  const { exerciseId } = route.params;
  const { state, metrics, logWorkout, palette } = useApp();
  const styles = useMemo(() => createStyles(palette), [palette]);
  const profile = state.profile;

  const exercise = useMemo(() => getExerciseById(exerciseId) ?? EXERCISES[0], [exerciseId]);
  const exerciseLogs = useMemo(() => getExerciseLogs(state.workoutLogs, exerciseId), [state.workoutLogs, exerciseId]);
  const lastLog = exerciseLogs[0];

  const {
    hydrated: memoryHydrated,
    history: memoryHistory,
    lastSet: memoryLastSet,
    bestSet,
    logSet
  } = useExerciseMemory(exercise.name);

  const advice = useMemo(() => {
    if (!profile || !metrics) return null;
    return recommendProgression(profile, metrics, exercise, state.workoutLogs);
  }, [exercise, metrics, profile, state.workoutLogs]);

  const [quickWeight, setQuickWeight] = useState("");
  const [quickReps, setQuickReps] = useState("8");
  const [quickLogged, setQuickLogged] = useState(false);
  const [actionNote, setActionNote] = useState("Review the last set and PR, then log your working sets.");
  const [draftSets, setDraftSets] = useState<DraftSet[]>(makeDrafts(20, 90));
  const [notes, setNotes] = useState("");

  const recommendedRest = Math.max(15, Number(draftSets[0]?.restSeconds) || exercise.restSeconds);
  const timers = useWorkoutTimers({
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    exerciseRestSeconds: exercise.restSeconds,
    recommendedRestSeconds: recommendedRest,
    onNote: setActionNote
  });

  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.max(280, screenWidth - spacing.lg * 2 - 8);
  const trendPoints = useMemo(() => buildTrendPoints(memoryHistory), [memoryHistory]);
  const recentSets = useMemo(
    () =>
      dedupeMemoryHistory(memoryHistory)
        .slice(-4)
        .reverse()
        .map((e, i) => ({ ...e, key: `${e.date}-${e.weight}-${e.reps}-${i}` })),
    [memoryHistory]
  );

  const fallbackLast = lastLog?.sets[lastLog.sets.length - 1];
  const displayLast = memoryLastSet ?? (fallbackLast ? { weight: fallbackLast.weightKg, reps: fallbackLast.reps } : null);

  // Prefill from memory, then the last saved log, then the coach suggestion.
  useEffect(() => {
    if (memoryLastSet) {
      setQuickWeight(`${memoryLastSet.weight}`);
      setQuickReps(`${memoryLastSet.reps}`);
      return;
    }
    const prev = lastLog?.sets[lastLog.sets.length - 1];
    if (prev) {
      setQuickWeight(`${prev.weightKg}`);
      setQuickReps(`${prev.reps}`);
      return;
    }
    setQuickWeight(`${advice?.recommendedWeightKg ?? 20}`);
    setQuickReps("8");
  }, [memoryLastSet?.date, lastLog?.id, advice?.recommendedWeightKg, exerciseId]);

  useEffect(() => {
    if (memoryLastSet) {
      setDraftSets(makeDrafts(memoryLastSet.weight, exercise.restSeconds, memoryLastSet.reps));
      return;
    }
    if (lastLog) {
      setDraftSets(lastLog.sets.map((s) => ({ reps: `${s.reps}`, weightKg: `${s.weightKg}`, restSeconds: `${s.restSeconds}`, rir: "" })));
      return;
    }
    setDraftSets(makeDrafts(advice?.recommendedWeightKg ?? 20, exercise.restSeconds));
  }, [exerciseId, memoryLastSet?.date, lastLog?.id, advice?.recommendedWeightKg, exercise.restSeconds]);

  const handleQuickLog = async () => {
    const w = Number(quickWeight.trim());
    const r = Number(quickReps.trim());
    if (!quickWeight.trim() || !Number.isFinite(w) || !Number.isFinite(r) || r <= 0) {
      setActionNote("Enter valid weight and reps.");
      return;
    }
    await logSet(w, r);
    timers.startRest(recommendedRest, false);
    setQuickLogged(true);
    setActionNote(`Logged ${exercise.name}: ${w} kg x ${r}. Memory updated.`);
    setTimeout(() => setQuickLogged(false), 1600);
  };

  const saveWorkout = async () => {
    const sets: LoggedSet[] = draftSets.map((s, i) => ({
      setNumber: i + 1,
      reps: Number(s.reps) || 0,
      weightKg: Number(s.weightKg) || 0,
      restSeconds: Number(s.restSeconds) || exercise.restSeconds,
      durationSeconds: 40,
      ...(parseRir(s.rir) !== undefined ? { rir: parseRir(s.rir) } : {})
    }));
    if (!sets.some((s) => s.reps > 0 && Number.isFinite(s.weightKg))) {
      setActionNote("Add at least one valid set.");
      return;
    }
    logWorkout({ exerciseId: exercise.id, exerciseName: exercise.name, sets, notes });
    timers.finishSession();
    const totalVolume = sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
    navigation.replace("WorkoutSummary", {
      exerciseName: exercise.name,
      setsCount: sets.length,
      totalVolume: Math.round(totalVolume)
    });
  };

  const addSet = () => {
    timers.startSession();
    setDraftSets((c) => [
      ...c,
      {
        reps: quickReps || "8",
        weightKg: quickWeight || `${advice?.recommendedWeightKg ?? 20}`,
        restSeconds: `${exercise.restSeconds}`,
        rir: ""
      }
    ]);
    setActionNote(`Added set ${draftSets.length + 1} for ${exercise.name}.`);
  };

  const changeDraftSet = (index: number, field: keyof DraftSet, value: string) =>
    setDraftSets((c) => c.map((s, j) => (j === index ? { ...s, [field]: value } : s)));

  const openRef = async () => {
    try {
      if (!(await Linking.canOpenURL(exercise.youtubeUrl))) {
        setActionNote("This device could not open the YouTube reference link.");
        return;
      }
      await Linking.openURL(exercise.youtubeUrl);
    } catch {
      setActionNote("The reference link could not be opened right now.");
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <GhostButton label="Back" onPress={() => navigation.goBack()} />
        <Text style={styles.eyebrow}>Exercise detail</Text>
        <Text style={styles.title}>{exercise.name}</Text>
        <Text style={styles.sub}>
          {exercise.targetMuscle} - {exercise.defaultRepRange} reps - rest {exercise.restSeconds}s - {exercise.movementPattern}
        </Text>
        <Text style={styles.note}>{actionNote}</Text>
      </View>

      <SectionCard title="Core loop" subtitle="Log today's set. Next time, FitOS starts you from it." accent={palette.teal}>
        <View style={styles.statRow}>
          <MiniStat label="Days logged" value={memoryHydrated ? `${countLoggedDays(memoryHistory)}` : "..."} />
          <MiniStat label="PR" value={bestSet ? `${bestSet.weight} kg x ${bestSet.reps}` : "Not yet"} />
          <MiniStat label="Last set" value={displayLast ? `${displayLast.weight} kg x ${displayLast.reps}` : "None"} />
        </View>
        <View style={styles.grid}>
          <LabeledInput label="Weight (kg)" value={quickWeight} onChangeText={setQuickWeight} keyboardType="numeric" />
          <LabeledInput label="Reps" value={quickReps} onChangeText={setQuickReps} keyboardType="numeric" />
        </View>
        <PrimaryButton label={quickLogged ? "Set logged!" : "Log this set"} onPress={() => void handleQuickLog()} tone={quickLogged ? palette.lime : palette.orange} />
        {recentSets.length > 0 ? (
          <View style={styles.recentWrap}>
            <Text style={styles.sectionLabel}>Recent memory</Text>
            {recentSets.map((e) => (
              <View key={e.key} style={styles.recentRow}>
                <Text style={styles.recentVal}>{e.weight} kg x {e.reps}</Text>
                <Text style={styles.recentMeta}>{formatShortDate(e.date)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </SectionCard>

      {advice ? (
        <SectionCard title="Coach guardrails" subtitle={advice.summary} accent={palette.red}>
          <Text style={styles.adviceValue}>{formatTarget(advice)}</Text>
          {advice.reasoning.slice(0, 2).map((r) => <Text key={r} style={styles.copy}>- {r}</Text>)}
          {advice.warnings.slice(0, 2).map((w) => <Text key={w} style={[styles.copy, styles.warningCopy]}>Warning: {w}</Text>)}
        </SectionCard>
      ) : null}

      <SectionCard title="Form reference" accent={palette.blue}>
        <ExerciseDemo name={exercise.name} />
        {exercise.instructions.map((step, i) => (
          <Text key={`inst-${i}`} style={styles.copy}>{i + 1}. {step}</Text>
        ))}
        <SetLogger exerciseName={exercise.name} />
        <GhostButton label="Open YouTube reference" onPress={() => void openRef()} />
      </SectionCard>

      {trendPoints.length > 0 ? (
        <SectionCard title="Weight trend" subtitle="Last 5 sessions for this lift." accent={palette.gold}>
          <LineChart
            data={{
              labels: trendPoints.map((p) => formatShortDate(p.date)),
              datasets: [{ data: trendPoints.map((p) => p.weight) }]
            }}
            width={chartWidth}
            height={220}
            withDots
            withInnerLines={false}
            withOuterLines={false}
            bezier
            fromZero
            yAxisSuffix=" kg"
            style={styles.chart}
            chartConfig={{
              backgroundGradientFrom: palette.panel,
              backgroundGradientTo: palette.panel,
              decimalPlaces: 0,
              color: (o = 1) => `rgba(34, 211, 238, ${o})`,
              labelColor: () => palette.textMuted,
              propsForBackgroundLines: { stroke: palette.line, strokeWidth: 1 },
              propsForDots: { r: "3" }
            }}
          />
        </SectionCard>
      ) : null}

      <SessionLoggerCard
        exerciseName={exercise.name}
        draftSets={draftSets}
        onChangeSet={changeDraftSet}
        recommendedRestSeconds={recommendedRest}
        timers={timers}
        onAddSet={addSet}
        notes={notes}
        onNotesChange={setNotes}
        onSave={() => void saveWorkout()}
      />
    </ScrollView>
  );
};

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: palette.background },
    content: { paddingHorizontal: spacing.lg, paddingBottom: 120, gap: spacing.lg },
    header: { paddingTop: spacing.sm, gap: 6 },
    eyebrow: { color: palette.textMuted, fontSize: 12, fontWeight: "800", textTransform: "uppercase", letterSpacing: 2 },
    title: { color: palette.text, fontSize: 28, fontWeight: "800" },
    sub: { color: palette.textMuted, fontSize: 14, lineHeight: 22 },
    note: { color: palette.textMuted, fontSize: 15, lineHeight: 24 },
    statRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
    grid: { flexDirection: "row", gap: spacing.sm },
    copy: { color: palette.textMuted, lineHeight: 20 },
    warningCopy: { color: palette.red },
    adviceValue: { color: palette.text, fontSize: 16, fontWeight: "700" },
    sectionLabel: { color: palette.textMuted, fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 2 },
    recentWrap: { gap: spacing.xs },
    recentRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
    recentVal: { color: palette.text, fontWeight: "600" },
    recentMeta: { color: palette.textMuted },
    chart: { borderRadius: radius.lg, overflow: "hidden" }
  });
