// "Today" mode: quick set logging, daily streak and coach guardrails.
import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GhostButton, LabeledInput, MiniStat, PrimaryButton, SectionCard } from "../../components/ui";
import { localDateKey } from "../../engine/dates";
import { buildJumpCheck, formatShortDate, formatTarget } from "../../engine/fitness";
import { readNumber } from "../../engine/profileInput";
import type { ExerciseMemoryEntry } from "../../hooks/useExerciseMemory";
import { RirPicker } from "../../components/RirPicker";
import { useApp } from "../../store/AppContext";
import type { ProgressionAdvice } from "../../types";
import { getDailyStreakView } from "./helpers";
import { useExerciseStyles } from "./styles";

type SetSummary = { weight: number; reps: number } | null;

type QuickLogProps = {
  memoryHydrated: boolean;
  daysLogged: number;
  bestSet: SetSummary;
  lastSet: SetSummary;
  recentSets: Array<ExerciseMemoryEntry & { key: string }>;
  weight: string;
  reps: string;
  onWeightChange: (value: string) => void;
  onRepsChange: (value: string) => void;
  rir: number | undefined;
  onRirChange: (value: number | undefined) => void;
  justLogged: boolean;
  onLog: () => void;
};

type Props = {
  exerciseName: string;
  onOpenExercise: () => void;
  quickLog: QuickLogProps;
  advice: ProgressionAdvice | null;
  onNote: (note: string) => void;
  onOpenReadiness: () => void;
};

export const TodayPanel = ({ exerciseName, onOpenExercise, quickLog, advice, onNote, onOpenReadiness }: Props) => (
  <>
    <CoreLoopCard {...quickLog} exerciseName={exerciseName} onOpenExercise={onOpenExercise} />
    <DailyStreakCard onNote={onNote} onOpenReadiness={onOpenReadiness} />
    <CoachGuardrailsCard advice={advice} />
    <GhostButton label="Open readiness breakdown" onPress={onOpenReadiness} />
  </>
);

const CoreLoopCard = ({
  memoryHydrated,
  daysLogged,
  bestSet,
  lastSet,
  recentSets,
  weight,
  reps,
  onWeightChange,
  onRepsChange,
  rir,
  onRirChange,
  justLogged,
  onLog,
  exerciseName,
  onOpenExercise
}: QuickLogProps & { exerciseName: string; onOpenExercise: () => void }) => {
  const { palette } = useApp();
  const styles = useExerciseStyles();
  return (
    <SectionCard
      title={`Core loop - ${exerciseName}`}
      subtitle="Log today's set. Next time, FitOS starts you from it."
      accent={palette.teal}
    >
      <View style={styles.metricRow}>
        <MiniStat label="Days logged" value={memoryHydrated ? `${daysLogged}` : "..."} />
        <MiniStat label="PR" value={bestSet ? `${bestSet.weight} kg` : "Not yet"} detail={bestSet ? `x ${bestSet.reps} reps` : undefined} />
        <MiniStat label="Last set" value={lastSet ? `${lastSet.weight} kg` : "None"} detail={lastSet ? `x ${lastSet.reps} reps` : undefined} />
      </View>
      <View style={styles.quickGrid}>
        <LabeledInput label="Weight (kg)" value={weight} onChangeText={onWeightChange} keyboardType="numeric" />
        <LabeledInput label="Reps" value={reps} onChangeText={onRepsChange} keyboardType="numeric" />
      </View>
      <RirPicker value={rir} onChange={onRirChange} />
      <PrimaryButton
        label={justLogged ? "Set logged!" : "Log this set"}
        onPress={onLog}
        tone={justLogged ? palette.lime : palette.orange}
      />
      {recentSets.length > 0 ? (
        <View style={styles.recentWrap}>
          <Text style={styles.memoryLabel}>Recent memory</Text>
          {recentSets.map((entry) => (
            <View key={entry.key} style={styles.recentRow}>
              <Text style={styles.recentValue}>{entry.weight} kg x {entry.reps}</Text>
              <Text style={styles.recentMeta}>{formatShortDate(entry.date)}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.copy}>Once you log a set here, FitOS will start showing the real last set and PR for this exercise.</Text>
      )}
      <GhostButton label={`Open ${exerciseName} detail`} onPress={onOpenExercise} />
    </SectionCard>
  );
};

const DailyStreakCard = ({ onNote, onOpenReadiness }: { onNote: (note: string) => void; onOpenReadiness: () => void }) => {
  const { state, palette, todayCheckIn } = useApp();
  const styles = useExerciseStyles();
  const streak = getDailyStreakView(state.dailyStreak, localDateKey());

  return (
    <SectionCard title="Daily streak" subtitle={streak.copy} accent={palette.orange}>
      <View style={styles.streakRow}>
        <View style={styles.streakGlyphWrap}>
          <View style={[styles.streakIconWrap, streak.missed ? styles.streakIconWrapBroken : null]}>
            <Ionicons
              name={streak.missed ? "flame-outline" : "flame"}
              size={26}
              color={streak.missed ? palette.textMuted : palette.orange}
            />
          </View>
          <View>
            <Text style={styles.streakLabel}>Daily streak</Text>
            <Text style={styles.streakValue}>{state.dailyStreak.current}</Text>
            <Text style={styles.streakHeadline}>{streak.headline}</Text>
          </View>
        </View>
        <View style={[styles.streakPill, streak.missed ? styles.streakPillBroken : null]}>
          <Text style={styles.streakPillLabel}>{streak.pillLabel}</Text>
        </View>
      </View>
      {/* The morning check-in (or a saved workout) is what counts a day toward the streak. */}
      <PrimaryButton
        label={todayCheckIn ? streak.buttonLabel : "Check in for today"}
        onPress={() => {
          if (todayCheckIn) {
            onNote(streak.checkInNote);
            return;
          }
          onOpenReadiness();
        }}
      />
    </SectionCard>
  );
};

const CoachGuardrailsCard = ({ advice }: { advice: ProgressionAdvice | null }) => {
  const { palette } = useApp();
  const styles = useExerciseStyles();
  const [currentJump, setCurrentJump] = useState("80");
  const [targetJump, setTargetJump] = useState("100");

  const jumpCheck = useMemo(() => {
    const current = readNumber(currentJump);
    const target = readNumber(targetJump);
    if (!(current > 0) || !(target > current) || target > 1000) return null;
    return buildJumpCheck(current, target);
  }, [currentJump, targetJump]);

  return (
    <SectionCard
      title="Coach guardrails"
      subtitle="Suggested load for today, plus a safe path to a heavier target."
      accent={palette.red}
    >
      {advice ? (
        <View style={styles.coachPanel}>
          <Text style={styles.dashboardValue}>{formatTarget(advice)}</Text>
          <Text style={styles.copy}>{advice.summary}</Text>
          {advice.reasoning.slice(0, 2).map((item) => (
            <Text key={item} style={styles.copy}>- {item}</Text>
          ))}
          {advice.warnings.slice(0, 2).map((item) => (
            <Text key={item} style={[styles.copy, styles.warningCopy]}>- {item}</Text>
          ))}
        </View>
      ) : null}
      <View style={styles.grid}>
        <LabeledInput label="Current (kg)" value={currentJump} onChangeText={setCurrentJump} keyboardType="numeric" />
        <LabeledInput label="Target (kg)" value={targetJump} onChangeText={setTargetJump} keyboardType="numeric" />
      </View>
      {jumpCheck ? (
        <View style={styles.jumpCard}>
          <Text style={styles.jumpHeadline}>{jumpCheck.summary}</Text>
          <Text style={styles.copy}>Risk: {jumpCheck.risk}</Text>
        </View>
      ) : (
        <Text style={styles.copy}>Enter a heavier target than your current load to get a staged progression path.</Text>
      )}
    </SectionCard>
  );
};
