// "Train" mode: exercise detail, trend chart and the full session logger.
import React from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { ExerciseDemo } from "../../components/ExerciseDemo";
import { SetLogger } from "../../components/SetLogger";
import { GhostButton, LabeledInput, MiniStat, OptionChip, PrimaryButton, SectionCard } from "../../components/ui";
import { EXERCISES } from "../../data/exercises";
import { formatShortDate } from "../../engine/fitness";
import { useApp } from "../../store/AppContext";
import { spacing } from "../../theme";
import type { ExerciseDefinition, ProgressionAdvice } from "../../types";
import { DraftSet, formatDuration } from "./helpers";
import { useExerciseStyles } from "./styles";
import type { WorkoutTimers } from "./useWorkoutTimers";

type Props = {
  exercise: ExerciseDefinition;
  advice: ProgressionAdvice | null;
  trendPoints: Array<{ date: string; weight: number }>;
  onSelectExercise: (exerciseId: string) => void;
  onOpenReference: () => void;
  session: SessionLoggerProps;
};

export const TrainPanel = ({ exercise, advice, trendPoints, onSelectExercise, onOpenReference, session }: Props) => (
  <>
    <ExerciseDetailCard
      exercise={exercise}
      advice={advice}
      trendPoints={trendPoints}
      onSelectExercise={onSelectExercise}
      onOpenReference={onOpenReference}
    />
    <SessionLoggerCard {...session} />
  </>
);

const ExerciseDetailCard = ({ exercise, advice, trendPoints, onSelectExercise, onOpenReference }: Omit<Props, "session">) => {
  const { palette } = useApp();
  const styles = useExerciseStyles();
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.max(280, screenWidth - spacing.lg * 2 - 8);

  return (
    <SectionCard
      title="Exercise detail"
      subtitle="Choose one exercise, review the cue, then log the full working sets."
      accent={palette.orange}
    >
      <View style={styles.chips}>
        {EXERCISES.map((item) => (
          <OptionChip
            key={item.id}
            label={item.name}
            selected={exercise.id === item.id}
            onPress={() => onSelectExercise(item.id)}
          />
        ))}
      </View>
      <View style={styles.exerciseHeader}>
        <View style={styles.exerciseMeta}>
          <Text style={styles.exerciseTitle}>{exercise.name}</Text>
          <Text style={styles.exerciseText}>
            {exercise.targetMuscle} - {exercise.defaultRepRange} reps - rest {exercise.restSeconds}s
          </Text>
          <Text style={styles.exerciseText}>Pattern: {exercise.movementPattern}</Text>
        </View>
        {advice ? (
          <View style={styles.recommendCard}>
            <Text style={styles.recommendLabel}>Suggested load</Text>
            <Text style={styles.recommendValue}>{advice.recommendedWeightKg} kg</Text>
            <Text style={styles.exerciseText}>{advice.summary}</Text>
          </View>
        ) : null}
      </View>
      <ExerciseDemo name={exercise.name} />
      <View style={styles.instructions}>
        {exercise.instructions.map((step, index) => (
          <Text key={`${exercise.id}-${index}`} style={styles.instructionText}>
            {index + 1}. {step}
          </Text>
        ))}
      </View>
      <SetLogger exerciseName={exercise.name} />
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Weight trend</Text>
        <Text style={styles.chartSubtitle}>Last 5 sessions for this lift.</Text>
        {trendPoints.length > 0 ? (
          <LineChart
            data={{
              labels: trendPoints.map((point) => formatShortDate(point.date)),
              datasets: [{ data: trendPoints.map((point) => point.weight) }]
            }}
            width={chartWidth}
            height={220}
            withDots
            withInnerLines={false}
            withOuterLines={false}
            bezier
            fromZero
            yAxisSuffix=" kg"
            style={styles.chartCanvas}
            chartConfig={{
              backgroundGradientFrom: palette.panel,
              backgroundGradientTo: palette.panel,
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`,
              labelColor: () => palette.textMuted,
              propsForBackgroundLines: { stroke: palette.line, strokeWidth: 1 },
              propsForDots: { r: "3" }
            }}
          />
        ) : (
          <Text style={styles.copy}>Log a few sessions to reveal the trend line.</Text>
        )}
      </View>

      <PrimaryButton label="Open YouTube reference" onPress={onOpenReference} />
    </SectionCard>
  );
};

type SessionLoggerProps = {
  exerciseName: string;
  draftSets: DraftSet[];
  onChangeSet: (index: number, field: keyof DraftSet, value: string) => void;
  recommendedRestSeconds: number;
  timers: WorkoutTimers;
  onAddSet: () => void;
  notes: string;
  onNotesChange: (value: string) => void;
  onSave: () => void;
};

const SET_FIELDS: Array<{ field: keyof DraftSet; label: string }> = [
  { field: "weightKg", label: "kg" },
  { field: "reps", label: "reps" },
  { field: "restSeconds", label: "rest" }
];

const SessionLoggerCard = ({
  exerciseName,
  draftSets,
  onChangeSet,
  recommendedRestSeconds,
  timers,
  onAddSet,
  notes,
  onNotesChange,
  onSave
}: SessionLoggerProps) => {
  const { palette } = useApp();
  const styles = useExerciseStyles();
  const restDone = timers.restRemainingSeconds === 0;

  return (
    <SectionCard
      title="Full session logger"
      subtitle="Track sets, reps, weight, rest, and sync the result back into memory."
      accent={palette.lime}
    >
      <View style={styles.setTable}>
        {draftSets.map((set, index) => (
          <View key={`set-${index}`} style={styles.setRow}>
            <Text style={styles.setLabel}>Set {index + 1}</Text>
            <View style={styles.setInputs}>
              {SET_FIELDS.map(({ field, label }) => (
                <View key={field} style={styles.setField}>
                  <Text style={styles.setFieldLabel}>{label}</Text>
                  <LabeledInput
                    label=""
                    value={set[field]}
                    onChangeText={(value) => onChangeSet(index, field, value)}
                    keyboardType="numeric"
                  />
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
      <View style={styles.timerPanel}>
        <View style={styles.timerHeader}>
          <View style={styles.timerMeta}>
            <Text style={styles.timerLabel}>Rest timer</Text>
            <Text style={styles.copy}>Recommended rest is {recommendedRestSeconds}s for {exerciseName}.</Text>
          </View>
          <Text style={[styles.timerValue, restDone ? styles.timerValueReady : null]}>
            {formatDuration(timers.restRemainingSeconds)}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <MiniStat label="Status" value={timers.restStatusLabel} />
          <MiniStat label="Target rest" value={`${timers.restTargetSeconds}s`} />
          <MiniStat label="Session" value={timers.sessionLabel} />
        </View>
        <View style={styles.actionRow}>
          <View style={styles.actionItem}>
            <PrimaryButton
              label={timers.restRunning ? "Restart rest" : restDone ? "Start next rest" : "Start rest"}
              onPress={() => timers.startRest()}
            />
          </View>
          <View style={styles.actionItem}>
            <GhostButton label="+30 sec" onPress={() => timers.addRest(30)} />
          </View>
        </View>
        <View style={styles.actionRow}>
          <View style={styles.actionItem}>
            <GhostButton label={timers.sessionActive ? "Pause session" : "Start session"} onPress={timers.toggleSession} />
          </View>
          <View style={styles.actionItem}>
            <GhostButton
              label={restDone ? "Reset clock" : "Skip rest"}
              onPress={restDone ? timers.resetSession : timers.skipRest}
            />
          </View>
        </View>
      </View>
      <GhostButton label="Add another set" onPress={onAddSet} />
      <LabeledInput
        label="Session notes"
        value={notes}
        onChangeText={onNotesChange}
        placeholder="RPE, pain, mood, or form notes"
        multiline
      />
      <PrimaryButton label="Save workout memory" onPress={onSave} />
    </SectionCard>
  );
};
