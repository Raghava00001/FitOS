// Full set table + rest timer + notes, shared by the exercise detail screen.
import React from "react";
import { Text, View } from "react-native";
import { GhostButton, LabeledInput, MiniStat, PrimaryButton, SectionCard } from "../../components/ui";
import { useApp } from "../../store/AppContext";
import { DraftSet, formatDuration } from "./helpers";
import { useExerciseStyles } from "./styles";
import type { WorkoutTimers } from "./useWorkoutTimers";

export type SessionLoggerProps = {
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
  { field: "restSeconds", label: "rest" },
  { field: "rir", label: "left" }
];

export const SessionLoggerCard = ({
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
      subtitle={"Log weight, reps and rest for each set. \"Left\" is how many more clean reps you had (optional); it keeps load jumps safe."}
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
