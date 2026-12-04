// Edit-profile sheet. Owns its form state; scrolls and avoids the keyboard on small phones.
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from "react-native";
import { GhostButton, LabeledInput, OptionChip, PrimaryButton } from "../../components/ui";
import { useApp } from "../../store/AppContext";
import type { BiologicalSex, FitnessGoal } from "../../types";
import { GOAL_OPTIONS, parseProfileEdit } from "./helpers";
import { useProfileStyles } from "./styles";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
};

export const EditProfileModal = ({ visible, onClose, onSaved }: Props) => {
  const { state, updateProfile } = useApp();
  const styles = useProfileStyles();
  const profile = state.profile;
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [sleepHours, setSleepHours] = useState("");
  const [workHours, setWorkHours] = useState("");
  const [age, setAge] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [sex, setSex] = useState<BiologicalSex | "unsaid">("unsaid");
  const [goal, setGoal] = useState<FitnessGoal>("lean body");
  const [remindersOn, setRemindersOn] = useState(true);
  const [error, setError] = useState("");

  // Refill the form from the saved profile each time the sheet opens.
  useEffect(() => {
    if (!visible || !profile) return;
    setWeight(`${profile.weightKg}`);
    setHeight(`${profile.heightCm}`);
    setSleepHours(`${profile.sleepHours}`);
    setWorkHours(`${profile.workHoursPerDay}`);
    setAge(profile.ageYears ? `${profile.ageYears}` : "");
    setBodyFat(profile.bodyFatMeasured === false ? "" : `${profile.bodyFatPct}`);
    setSex(profile.sex ?? "unsaid");
    setGoal(GOAL_OPTIONS.some((option) => option.value === profile.primaryGoal) ? profile.primaryGoal : "lean body");
    setRemindersOn(profile.reminderMode !== "off");
    setError("");
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const result = parseProfileEdit({ weight, height, sleepHours, workHours, goal, remindersOn, age, bodyFat, sex });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    updateProfile(result.value);
    onSaved();
  };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit profile</Text>
            <Text style={styles.copy}>These drive your readiness, stress score and plan suggestions.</Text>
            <View style={styles.modalGrid}>
              <LabeledInput label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="numeric" />
              <LabeledInput label="Height (cm)" value={height} onChangeText={setHeight} keyboardType="numeric" />
            </View>
            <View style={styles.modalGrid}>
              <LabeledInput label="Sleep hours" value={sleepHours} onChangeText={setSleepHours} keyboardType="numeric" />
              <LabeledInput label="Work hours / day" value={workHours} onChangeText={setWorkHours} keyboardType="numeric" />
            </View>
            <View style={styles.modalGrid}>
              <LabeledInput label="Age" value={age} onChangeText={setAge} keyboardType="numeric" />
              <LabeledInput
                label="Body fat % (measured)"
                value={bodyFat}
                onChangeText={setBodyFat}
                keyboardType="numeric"
                placeholder="Leave blank if unknown"
              />
            </View>
            <View style={styles.goalGroup}>
              <Text style={styles.goalLabel}>Sex (for the calorie equation)</Text>
              <View style={styles.chips}>
                <OptionChip label="Male" selected={sex === "male"} onPress={() => setSex("male")} />
                <OptionChip label="Female" selected={sex === "female"} onPress={() => setSex("female")} />
                <OptionChip label="Prefer not to say" selected={sex === "unsaid"} onPress={() => setSex("unsaid")} />
              </View>
            </View>
            <View style={styles.goalGroup}>
              <Text style={styles.goalLabel}>Goal</Text>
              <View style={styles.chips}>
                {GOAL_OPTIONS.map((option) => (
                  <OptionChip
                    key={option.value}
                    label={option.label}
                    selected={goal === option.value}
                    onPress={() => setGoal(option.value)}
                  />
                ))}
              </View>
            </View>
            <View style={styles.goalGroup}>
              <Text style={styles.goalLabel}>Habit reminders</Text>
              <View style={styles.chips}>
                <OptionChip label="On" selected={remindersOn} onPress={() => setRemindersOn(true)} />
                <OptionChip label="Off" selected={!remindersOn} onPress={() => setRemindersOn(false)} />
              </View>
            </View>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <View style={styles.actionRow}>
              <View style={styles.actionItem}>
                <PrimaryButton label="Save profile" onPress={save} />
              </View>
              <View style={styles.actionItem}>
                <GhostButton label="Cancel" onPress={onClose} />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};
