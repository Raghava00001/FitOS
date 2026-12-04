// Morning check-in: last night's sleep, soreness and energy. Shown at the top of Readiness.
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { GhostButton, LabeledInput, OptionChip, PrimaryButton, SectionCard } from "../../components/ui";
import { ENERGY_LABELS, SORENESS_LABELS } from "../../engine/checkIn";
import { parseProfileNumber } from "../../engine/profileInput";
import { useApp } from "../../store/AppContext";
import { useReadinessStyles } from "./styles";

type Scale = 1 | 2 | 3 | 4 | 5;
const SCALE: Scale[] = [1, 2, 3, 4, 5];

const ScaleChips = ({
  label,
  value,
  onChange,
  format
}: {
  label: string;
  value: Scale;
  onChange: (value: Scale) => void;
  format: (value: Scale) => string;
}) => {
  const styles = useReadinessStyles();
  return (
    <View style={styles.checkInGroup}>
      <Text style={styles.checkInLabel}>{label}</Text>
      <View style={styles.checkInChips}>
        {SCALE.map((option) => (
          <OptionChip key={option} label={format(option)} selected={value === option} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
};

export const CheckInCard = () => {
  const { state, todayCheckIn, saveCheckIn, palette } = useApp();
  const styles = useReadinessStyles();
  const profile = state.profile;
  const [editing, setEditing] = useState(!todayCheckIn);
  const [sleepHours, setSleepHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState<Scale>(3);
  const [soreness, setSoreness] = useState<Scale>(2);
  const [energy, setEnergy] = useState<Scale>(3);
  const [error, setError] = useState("");

  // Start from today's answers, or from the profile's usual sleep.
  useEffect(() => {
    if (!editing) return;
    setSleepHours(`${todayCheckIn?.sleepHours ?? profile?.sleepHours ?? 7}`);
    setSleepQuality(todayCheckIn?.sleepQuality ?? profile?.sleepQuality ?? 3);
    setSoreness(todayCheckIn?.soreness ?? 2);
    setEnergy(todayCheckIn?.energy ?? 3);
    setError("");
  }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps

  if (todayCheckIn && !editing) {
    return (
      <SectionCard title="Today's check-in" subtitle="Your score uses these answers today." accent={palette.teal}>
        <View style={styles.checkInSummary}>
          <Text style={styles.checkInSummaryText}>
            Slept {todayCheckIn.sleepHours}h (quality {todayCheckIn.sleepQuality}/5) - soreness{" "}
            {SORENESS_LABELS[todayCheckIn.soreness].toLowerCase()} - energy {ENERGY_LABELS[todayCheckIn.energy].toLowerCase()}
          </Text>
        </View>
        <GhostButton label="Edit check-in" onPress={() => setEditing(true)} />
      </SectionCard>
    );
  }

  const save = () => {
    const sleep = parseProfileNumber("sleepHours", sleepHours);
    if (!sleep.ok) {
      setError(sleep.error);
      return;
    }
    saveCheckIn({ sleepHours: sleep.value, sleepQuality, soreness, energy });
    setEditing(false);
  };

  return (
    <SectionCard
      title="How do you feel today?"
      subtitle="A 10-second check-in makes today's score about today, not your usual week."
      accent={palette.teal}
    >
      <LabeledInput
        label="Hours slept last night"
        value={sleepHours}
        onChangeText={(value) => {
          setSleepHours(value);
          setError("");
        }}
        keyboardType="numeric"
      />
      <ScaleChips label="Sleep quality" value={sleepQuality} onChange={setSleepQuality} format={(q) => `${q}`} />
      <ScaleChips label="Muscle soreness" value={soreness} onChange={setSoreness} format={(q) => SORENESS_LABELS[q]} />
      <ScaleChips label="Energy" value={energy} onChange={setEnergy} format={(q) => ENERGY_LABELS[q]} />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <View style={styles.checkInActions}>
        <View style={styles.checkInAction}>
          <PrimaryButton label={todayCheckIn ? "Update check-in" : "Save check-in"} onPress={save} />
        </View>
        {todayCheckIn ? (
          <View style={styles.checkInAction}>
            <GhostButton label="Cancel" onPress={() => setEditing(false)} />
          </View>
        ) : null}
      </View>
    </SectionCard>
  );
};
