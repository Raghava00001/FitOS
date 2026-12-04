// "Plan" mode: split planner, muscle-based exercise ideas and recent timeline.
import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { GhostButton, MiniStat, OptionChip, PrimaryButton, SectionCard } from "../../components/ui";
import { formatShortDate } from "../../engine/fitness";
import { getExercisesByMuscle } from "../../engine/habits";
import { useApp } from "../../store/AppContext";
import type { MuscleGroup, WorkoutLog } from "../../types";
import { MUSCLES } from "./helpers";
import { useExerciseStyles } from "./styles";

type Props = { onNote: (note: string) => void };

export const PlanPanel = ({ onNote }: Props) => (
  <>
    <SplitPlannerCard onNote={onNote} />
    <MuscleGeneratorCard onNote={onNote} />
    <RecentTimelineCard />
  </>
);

const SplitPlannerCard = ({ onNote }: Props) => {
  const { state, palette, savedPlans, choosePlan } = useApp();
  const styles = useExerciseStyles();
  const activePlan = useMemo(
    () => savedPlans.find((plan) => plan.id === state.activePlanId) ?? savedPlans[0],
    [savedPlans, state.activePlanId]
  );

  return (
    <SectionCard
      title="Split planner"
      subtitle="Your active split first, with alternatives only when you want to change direction."
      accent={palette.gold}
    >
      {activePlan ? (
        <View style={styles.activePlanCard}>
          <Text style={styles.dashboardLabel}>Active now</Text>
          <Text style={styles.planTitle}>{activePlan.name}</Text>
          <Text style={styles.copy}>{activePlan.focus}</Text>
          <Text style={styles.copy}>{activePlan.days.join(" - ")}</Text>
        </View>
      ) : null}
      {savedPlans.map((plan) => {
        const active = state.activePlanId === plan.id;
        return (
          <View key={plan.id} style={[styles.planCard, active ? styles.planActive : null]}>
            <Text style={styles.planTitle}>{plan.name}</Text>
            <Text style={styles.copy}>{plan.focus}</Text>
            <Text style={styles.copy}>{plan.days.join(" - ")}</Text>
            <Text style={styles.exerciseText}>{plan.rationale}</Text>
            {active ? (
              <GhostButton label="Active plan" onPress={() => onNote(`${plan.name} is already your active split.`)} />
            ) : (
              <PrimaryButton
                label="Choose plan"
                onPress={() => {
                  choosePlan(plan.id);
                  onNote(`${plan.name} is now your active split.`);
                }}
              />
            )}
          </View>
        );
      })}
    </SectionCard>
  );
};

const MuscleGeneratorCard = ({ onNote }: Props) => {
  const { palette } = useApp();
  const styles = useExerciseStyles();
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>("back");
  const muscleExercises = getExercisesByMuscle(selectedMuscle);

  return (
    <SectionCard
      title="Muscle generator"
      subtitle="Pick a body part and keep the list short and actionable."
      accent={palette.blue}
    >
      <View style={styles.chips}>
        {MUSCLES.map((muscle) => (
          <OptionChip
            key={muscle}
            label={muscle}
            selected={selectedMuscle === muscle}
            onPress={() => {
              setSelectedMuscle(muscle);
              onNote(`Showing ${muscle} exercise ideas for quick programming.`);
            }}
          />
        ))}
      </View>
      {muscleExercises.map((item) => (
        <View key={item.id} style={styles.generatorCard}>
          <Text style={styles.planTitle}>{item.name}</Text>
          <Text style={styles.exerciseText}>{item.movementPattern} - {item.defaultRepRange}</Text>
          <Text style={styles.copy}>{item.instructions[0]}</Text>
        </View>
      ))}
    </SectionCard>
  );
};

/** Heaviest weight in a log, or null when the log has no sets (avoids "-Infinity kg"). */
const topSetWeight = (log: WorkoutLog) =>
  log.sets.length > 0 ? Math.max(...log.sets.map((set) => set.weightKg)) : null;

const RecentTimelineCard = () => {
  const { state, palette } = useApp();
  const styles = useExerciseStyles();
  const recentTimeline = state.workoutLogs.slice(0, 5);

  return (
    <SectionCard
      title="Recent timeline"
      subtitle="Only the last few sessions, so the dashboard stays readable."
      accent={palette.teal}
    >
      {recentTimeline.length === 0 ? (
        <Text style={styles.copy}>Your timeline will populate after the first saved workout.</Text>
      ) : (
        recentTimeline.map((log) => {
          const topWeight = topSetWeight(log);
          return (
            <View key={log.id} style={styles.timelineRow}>
              <View style={styles.timelineDate}>
                <Text style={styles.timelineDateText}>{formatShortDate(log.date)}</Text>
              </View>
              <View style={styles.timelineBody}>
                <Text style={styles.planTitle}>{log.exerciseName}</Text>
                <View style={styles.metricRow}>
                  <MiniStat label="Sets" value={`${log.sets.length}`} />
                  <MiniStat label="Top Set" value={topWeight === null ? "--" : `${topWeight} kg`} />
                  <MiniStat label="Rest" value={`${log.sets[0]?.restSeconds ?? 0}s`} />
                </View>
              </View>
            </View>
          );
        })
      )}
    </SectionCard>
  );
};
