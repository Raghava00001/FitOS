// "Overview" mode: identity card, plan and goal, achievements.
import React from "react";
import { Text, View } from "react-native";
import { GhostButton, KeyStat, MiniStat, PrimaryButton, SectionCard } from "../../components/ui";
import { getMonthlySummary, getWeeklySummary } from "../../engine/habits";
import { useApp } from "../../store/AppContext";
import { useProfileStyles } from "./styles";

type Props = {
  note: string;
  onEdit: () => void;
  onOpenHistory: () => void;
};

export const OverviewPanel = ({ note, onEdit, onOpenHistory }: Props) => {
  const { state, metrics, dietPlan, supplementPlan, savedPlans, rank } = useApp();
  const styles = useProfileStyles();
  const profile = state.profile;
  if (!profile || !metrics) return null;

  const weekly = getWeeklySummary(state.workoutLogs);
  const monthly = getMonthlySummary(state.workoutLogs);
  const activePlan = savedPlans.find((plan) => plan.id === state.activePlanId) ?? savedPlans[0];
  const badges = [
    rank,
    weekly.sessions >= 3 ? "Consistent Week" : "Building Week",
    state.completedChallengeIds.length > 0 ? "Streak Saver" : "Challenge Ready",
    metrics.readinessScore >= 70 ? "Green Zone" : "Recovery Aware"
  ];

  return (
    <>
      <SectionCard title="You" subtitle={`${profile.email || "No email set"} - goal: ${profile.primaryGoal}`}>
        <Text style={styles.name}>{profile.name}</Text>
        <View style={styles.metricRow}>
          <KeyStat label="Rank" value={rank} note={`${weekly.sessions} sessions this week`} highlight />
          <KeyStat label="BMI" value={`${metrics.bmi}`} note={metrics.bmiLabel} />
          <KeyStat
            label="Readiness"
            value={`${metrics.readinessScore}`}
            note={metrics.readinessScore < 40 ? "Recovery first" : "Ready to train"}
            highlight={metrics.readinessScore >= 70}
          />
        </View>
        <View style={styles.overviewGrid}>
          <View style={styles.overviewCard}>
            <Text style={styles.overviewLabel}>Active plan</Text>
            <Text style={styles.overviewValue}>{activePlan?.name ?? "Choose a split"}</Text>
            <Text style={styles.copy}>{activePlan?.focus ?? "Pick a split from the Exercise tab."}</Text>
          </View>
          <View style={styles.overviewCard}>
            <Text style={styles.overviewLabel}>Fuel style</Text>
            <Text style={styles.overviewValue}>{dietPlan?.style ?? profile.foodPreference}</Text>
            <Text style={styles.copy}>
              {supplementPlan.length > 0 ? `${supplementPlan.length} support items recommended` : "No supplement plan yet"}
            </Text>
          </View>
          <View style={styles.overviewCard}>
            <Text style={styles.overviewLabel}>Current block</Text>
            <Text style={styles.overviewValue}>{weekly.sessions} sessions</Text>
            <Text style={styles.copy}>{monthly.volume} kg moved this month</Text>
          </View>
        </View>
        <View style={styles.noteCard}>
          <Text style={styles.noteLabel}>Latest update</Text>
          <Text style={styles.noteText}>{note}</Text>
        </View>
        <View style={styles.actionRow}>
          <View style={styles.actionItem}>
            <PrimaryButton label="Edit profile" onPress={onEdit} />
          </View>
          <View style={styles.actionItem}>
            <GhostButton label="Workout history" onPress={onOpenHistory} />
          </View>
        </View>
      </SectionCard>

      <SectionCard title="Plan and goal" subtitle="Your current goal and split.">
        {activePlan ? (
          <View style={styles.panel}>
            <Text style={styles.cardTitle}>{activePlan.name}</Text>
            <Text style={styles.copy}>{activePlan.focus}</Text>
            <Text style={styles.copy}>{activePlan.days.join(" - ")}</Text>
          </View>
        ) : (
          <Text style={styles.copy}>Choose a split from the Exercise tab to pin it here.</Text>
        )}
        <View style={styles.metricRow}>
          <MiniStat label="Goal now" value={profile.primaryGoal} />
          <MiniStat label="Food style" value={dietPlan?.style ?? "--"} />
          <MiniStat label="Reminders" value={profile.reminderMode === "off" ? "Off" : "On"} />
        </View>
      </SectionCard>

      <SectionCard title="Achievements" subtitle="Badges you've earned so far.">
        <View style={styles.badgeWrap}>
          {badges.map((badge) => (
            <View key={badge} style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ))}
        </View>
      </SectionCard>
    </>
  );
};
