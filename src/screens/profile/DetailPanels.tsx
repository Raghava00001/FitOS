// "Body", "Fuel" and "Reports" modes: short read-only panels.
import React, { useState } from "react";
import { Share, Text, View } from "react-native";
import { BodyAnalysisSheet } from "../../components/BodyAnalysisSheet";
import { MiniStat, PrimaryButton, SectionCard } from "../../components/ui";
import { getMonthlySummary, getWeeklySummary } from "../../engine/habits";
import { useApp } from "../../store/AppContext";
import { useProfileStyles } from "./styles";

export const BodyPanel = () => {
  const { state, metrics } = useApp();
  const styles = useProfileStyles();
  const profile = state.profile;
  if (!profile || !metrics) return null;
  const weekly = getWeeklySummary(state.workoutLogs);
  const monthly = getMonthlySummary(state.workoutLogs);

  return (
    <>
      <SectionCard title="BMI and body analysis" subtitle="Your BMI and body-composition summary.">
        <BodyAnalysisSheet profile={profile} metrics={metrics} />
      </SectionCard>

      <SectionCard title="Medical notes" subtitle="Injuries FitOS works around when suggesting loads.">
        <View style={styles.panel}>
          <Text style={styles.copy}>{profile.medicalNotes || "No medical notes saved."}</Text>
        </View>
        <View style={styles.metricRow}>
          <MiniStat label="Weekly sessions" value={`${weekly.sessions}`} />
          <MiniStat label="Weekly volume" value={`${weekly.volume} kg`} />
          <MiniStat label="Monthly volume" value={`${monthly.volume} kg`} />
        </View>
      </SectionCard>
    </>
  );
};

export const FuelPanel = () => {
  const { state, dietPlan, supplementPlan } = useApp();
  const styles = useProfileStyles();
  const profile = state.profile;
  if (!profile) return null;

  return (
    <SectionCard title="Diet, groceries and supplements" subtitle="Estimated calories and macros, a shopping list, and evidence-backed supplements.">
      {dietPlan ? (
        <>
          <View style={styles.metricRow}>
            <MiniStat label="Calories" value={`${dietPlan.calories}`} />
            <MiniStat label="Protein" value={`${dietPlan.protein} g`} />
          </View>
          <View style={styles.metricRow}>
            <MiniStat label="Carbs" value={`${dietPlan.carbs} g`} />
            <MiniStat label="Fat" value={`${dietPlan.fats} g`} />
          </View>
          <View style={styles.panel}>
            <Text style={styles.cardTitle}>How these numbers are worked out</Text>
            <Text style={styles.copy}>
              Resting {dietPlan.bmr} kcal, maintenance {dietPlan.maintenanceCalories} kcal, target {dietPlan.calories} kcal.
            </Text>
            {dietPlan.basis.map((line) => (
              <Text key={line} style={styles.copy}>
                - {line}
              </Text>
            ))}
          </View>
          <View style={styles.groceryWrap}>
            {dietPlan.groceryList.map((item) => (
              <View key={item} style={styles.groceryChip}>
                <Text style={styles.groceryText}>{item}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
      <View style={styles.panel}>
        <Text style={styles.cardTitle}>Supplement tracker</Text>
        <Text style={styles.copy}>
          {profile.supplementNames.length > 0
            ? `Logged stack: ${profile.supplementNames.join(" - ")}`
            : supplementPlan.join(" - ") || "No supplement recommendation yet."}
        </Text>
        {profile.supplementNames.length > 0 && supplementPlan.length > 0 ? (
          <Text style={styles.copy}>Recommended support: {supplementPlan.join(" - ")}</Text>
        ) : null}
      </View>
    </SectionCard>
  );
};

export const ReportsPanel = () => {
  const { state, metrics, rank } = useApp();
  const styles = useProfileStyles();
  const [shareError, setShareError] = useState("");
  const profile = state.profile;
  if (!profile || !metrics) return null;
  const weekly = getWeeklySummary(state.workoutLogs);
  const monthly = getMonthlySummary(state.workoutLogs);

  const shareProgress = async () => {
    const message = [
      "FitOS Progress Card",
      `${profile.name} - ${profile.primaryGoal}`,
      `Rank: ${rank}`,
      `Readiness: ${metrics.readinessScore}/100`,
      `BMI: ${metrics.bmi} (${metrics.bmiLabel})`,
      `Current streak: ${state.dailyStreak.current} days`,
      `This week: ${weekly.sessions} sessions, ${weekly.volume} kg lifted`
    ].join("\n");

    setShareError("");
    try {
      await Share.share({ title: "FitOS Progress Card", message });
    } catch {
      setShareError("The share sheet could not be opened right now.");
    }
  };

  return (
    <SectionCard title="Reports and share card" subtitle="A summary card you can share or screenshot.">
      <View style={styles.metricRow}>
        <MiniStat label="Weekly sessions" value={`${weekly.sessions}`} />
        <MiniStat label="Monthly volume" value={`${monthly.volume} kg`} />
        <MiniStat label="Consistency" value={`${metrics.consistencyRank}`} />
      </View>
      <View style={styles.shareCard}>
        <Text style={styles.shareBrand}>FitOS Progress Card</Text>
        <Text style={styles.shareName}>{profile.name}</Text>
        <Text style={styles.shareStats}>
          Rank {rank} - {weekly.sessions} sessions this week - {metrics.consistencyRank} consistency
        </Text>
        <Text style={styles.shareStats}>Current goal: {profile.primaryGoal}</Text>
        <Text style={styles.shareStats}>Streak: {state.dailyStreak.current} days</Text>
      </View>
      <PrimaryButton label="Share progress card" onPress={() => void shareProgress()} />
      {shareError ? <Text style={styles.errorText}>{shareError}</Text> : null}
    </SectionCard>
  );
};
