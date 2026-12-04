// Readiness: today's score, the coach call, and the factors behind it (logic in ./readiness/model).
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { GhostButton, PrimaryButton, SectionCard } from "../components/ui";
import { describeReadinessRules, formatBodyFat } from "../engine/fitness";
import type { ExerciseStackParamList } from "../navigation/types";
import { useApp } from "../store/AppContext";
import { buildReadinessFactors, describeInjuries, describeLoadMode, getReadinessZone } from "./readiness/model";
import { CheckInCard } from "./readiness/CheckInCard";
import { FactorBar, ScoreDial, useToneColor } from "./readiness/ScoreParts";
import { useReadinessStyles } from "./readiness/styles";

type Props = NativeStackScreenProps<ExerciseStackParamList, "Readiness">;

export const ReadinessScreen = ({ navigation }: Props) => {
  const { state, metrics, palette, todayCheckIn } = useApp();
  const styles = useReadinessStyles();
  const toneColor = useToneColor();
  const profile = state.profile;

  if (!metrics || !profile) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <GhostButton label="Back" onPress={() => navigation.goBack()} />
        <View style={styles.heroIntro}>
          <Text style={styles.eyebrow}>Coach intelligence</Text>
          <Text style={styles.headline}>Readiness</Text>
          <Text style={styles.copy}>Complete onboarding to unlock the daily readiness breakdown.</Text>
        </View>
      </ScrollView>
    );
  }

  const readiness = metrics.readinessScore;
  const progression = metrics.safeProgressionRangePct;
  const zone = getReadinessZone(readiness, progression);
  const zoneColor = toneColor(zone.tone);
  const factors = buildReadinessFactors(profile, metrics, todayCheckIn);
  const sleepHours = todayCheckIn?.sleepHours ?? profile.sleepHours;
  const sleepQuality = todayCheckIn?.sleepQuality ?? profile.sleepQuality;
  const stress = metrics.stressScore;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <GhostButton label="Back" onPress={() => navigation.goBack()} />

      <View style={styles.heroIntro}>
        <Text style={styles.eyebrow}>Coach intelligence</Text>
        <Text style={styles.headline}>Readiness</Text>
        <Text style={styles.heroCopy}>Today's score, what it means for your session, and why it landed here.</Text>
      </View>

      <CheckInCard />

      <View style={styles.heroCard}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.heroTitleWrap}>
            <Text style={styles.heroLabel}>Today's readiness estimate</Text>
            <Text style={styles.heroTitle}>{zone.title}</Text>
            <Text style={styles.heroSummary}>{zone.summary}</Text>
          </View>
          <View style={[styles.zoneBadge, { backgroundColor: `${zoneColor}18`, borderColor: `${zoneColor}44` }]}>
            <Ionicons name={zone.icon} size={18} color={zoneColor} />
            <Text style={[styles.zoneBadgeText, { color: zoneColor }]}>{zone.shortLabel}</Text>
          </View>
        </View>

        <View style={styles.heroMainRow}>
          <ScoreDial value={readiness} color={zoneColor} />

          <View style={styles.heroCoachCard}>
            <Text style={styles.heroCoachLabel}>Coach call</Text>
            <Text style={styles.heroCoachTitle}>{metrics.trainingLoadSuitability}</Text>
            <Text style={styles.heroCoachCopy}>{describeLoadMode(metrics.trainingLoadSuitability)}</Text>
            <View style={styles.heroCoachMeta}>
              <View style={styles.heroMiniCard}>
                <Text style={styles.heroMiniLabel}>Safe jump</Text>
                <Text style={styles.heroMiniValue}>{progression > 0 ? `${progression}%` : "Hold"}</Text>
              </View>
              <View style={styles.heroMiniCard}>
                <Text style={styles.heroMiniLabel}>Recovery</Text>
                <Text style={styles.heroMiniValue}>{metrics.recoveryPotential}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.signalRow}>
          <View style={styles.signalCard}>
            <Text style={styles.signalLabel}>Sleep</Text>
            <Text style={styles.signalValue}>{sleepHours}h</Text>
            <Text style={styles.signalNote}>{todayCheckIn ? "last night" : "usual"}, quality {sleepQuality}/5</Text>
          </View>
          <View style={styles.signalCard}>
            <Text style={styles.signalLabel}>Life strain</Text>
            <Text style={[styles.signalValue, { color: stress >= 60 ? palette.red : palette.text }]}>{stress}</Text>
            <Text style={styles.signalNote}>{profile.lifestyleStress}</Text>
          </View>
          <View style={styles.signalCard}>
            <Text style={styles.signalLabel}>Weekly sets</Text>
            <Text style={styles.signalValue}>{metrics.totalSetsWeek}</Text>
            <Text style={styles.signalNote}>last 7 days</Text>
          </View>
        </View>
      </View>

      <SectionCard title="Coach plan for today" subtitle="How to train with today's score." accent={zoneColor}>
        <View style={styles.planList}>
          {zone.actionSteps.map((step) => (
            <View key={step} style={styles.planRow}>
              <View style={[styles.planDot, { backgroundColor: zoneColor }]} />
              <Text style={styles.planText}>{step}</Text>
            </View>
          ))}
        </View>
        <View style={styles.cautionCard}>
          <Text style={styles.cautionLabel}>Injuries</Text>
          <Text style={styles.cautionText}>{describeInjuries(profile.injuries)}</Text>
        </View>
      </SectionCard>

      <SectionCard title="Why the score landed here" subtitle="What went into today's readiness score." accent={palette.teal}>
        {factors.map((factor) => (
          <FactorBar key={factor.label} factor={factor} />
        ))}
      </SectionCard>

      <SectionCard
        title="How this is estimated"
        subtitle="A rule of thumb built from what you enter, not a medical measurement."
        accent={palette.textMuted}
      >
        {describeReadinessRules().map((line) => (
          <Text key={line} style={styles.copy}>
            - {line}
          </Text>
        ))}
      </SectionCard>

      <SectionCard title="Body and training" subtitle="Your body stats and this week's volume." accent={palette.blue}>
        <View style={styles.contextGrid}>
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>BMI</Text>
            <Text style={styles.contextValue}>{metrics.bmi.toFixed(1)}</Text>
            <Text style={styles.contextNote}>{metrics.bmiLabel}</Text>
          </View>
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>Body fat</Text>
            <Text style={styles.contextValue}>{formatBodyFat(profile)}</Text>
            <Text style={styles.contextNote}>{metrics.bodyCompositionLabel}</Text>
          </View>
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>Consistency</Text>
            <Text style={styles.contextValue}>{metrics.consistencyRank}</Text>
            <Text style={styles.contextNote}>habit rank</Text>
          </View>
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>Volume</Text>
            <Text style={styles.contextValue}>{metrics.totalWeightLiftedWeek}</Text>
            <Text style={styles.contextNote}>kg this week</Text>
          </View>
        </View>
      </SectionCard>

      <PrimaryButton label="Back to training" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
};
