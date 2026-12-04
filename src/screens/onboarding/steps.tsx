// The seven onboarding steps. Each renders its own fields; navigation lives in OnboardingScreen.
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GhostButton, LabeledInput, OptionChip } from "../../components/ui";
import { useApp } from "../../store/AppContext";
import type { MedicalFlagArea } from "../../types";
import {
  ACTIVITY_LEVELS,
  DEFAULT_BODY_FAT_PCT,
  FOOD_PREFS,
  GOALS,
  INJURY_AREAS,
  OnboardingForm,
  RECOVERY_LEVELS,
  REMINDER_MODES,
  SPORTS,
  STRESS_LEVELS,
  SUPPLEMENT_OPTIONS,
  TRAINING_DAYS_OPTIONS
} from "./form";
import { useOnboardingStyles } from "./styles";

const SEX_OPTIONS = ["male", "female", "unsaid"] as const;
const SEX_LABELS: Record<(typeof SEX_OPTIONS)[number], string> = {
  male: "Male",
  female: "Female",
  unsaid: "Prefer not to say"
};

export type StepProps = {
  form: OnboardingForm;
  update: <K extends keyof OnboardingForm>(key: K, value: OnboardingForm[K]) => void;
};

/** A labelled row of single-choice chips. */
const ChoiceGroup = <T extends string | number>({
  label,
  options,
  value,
  onChange,
  format = (option) => `${option}`
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format?: (option: T) => string;
}) => {
  const styles = useOnboardingStyles();
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <OptionChip key={`${option}`} label={format(option)} selected={value === option} onPress={() => onChange(option)} />
        ))}
      </View>
    </>
  );
};

export const NameGoalStep = ({ form, update }: StepProps) => (
  <>
    <LabeledInput label="Name" value={form.name} onChangeText={(value) => update("name", value)} placeholder="Your name" />
    <ChoiceGroup label="Primary goal" options={GOALS} value={form.goal} onChange={(value) => update("goal", value)} />
    {form.goal === "sports-based fitness" ? (
      <ChoiceGroup
        label="Primary sport"
        options={SPORTS}
        value={form.primarySport}
        onChange={(value) => update("primarySport", value)}
      />
    ) : null}
  </>
);

export const BodySizeStep = ({ form, update }: StepProps) => {
  const styles = useOnboardingStyles();
  return (
    <>
      <View style={styles.grid}>
        <LabeledInput
          label="Weight (kg)"
          value={form.weightKg}
          onChangeText={(value) => update("weightKg", value)}
          keyboardType="numeric"
          placeholder="e.g. 72"
        />
        <LabeledInput
          label="Height (cm)"
          value={form.heightCm}
          onChangeText={(value) => update("heightCm", value)}
          keyboardType="numeric"
          placeholder="e.g. 173"
        />
      </View>
      <View style={styles.grid}>
        <LabeledInput
          label="Age (years)"
          value={form.ageYears}
          onChangeText={(value) => update("ageYears", value)}
          keyboardType="numeric"
          placeholder="e.g. 24"
        />
        <View style={styles.gridSpacer} />
      </View>
      <ChoiceGroup
        label="Sex (for the calorie equation)"
        options={SEX_OPTIONS}
        value={form.sex}
        onChange={(value) => update("sex", value)}
        format={(option) => SEX_LABELS[option]}
      />
    </>
  );
};

export const BodyFatStep = ({ form, update }: StepProps) => {
  const styles = useOnboardingStyles();
  return (
    <>
      <LabeledInput
        label="Body fat % (optional)"
        value={form.bodyFatPct}
        onChangeText={(value) => update("bodyFatPct", value)}
        keyboardType="numeric"
        placeholder="Not sure? Leave it blank"
      />
      <Text style={styles.hint}>
        Only enter a measured value (a DEXA scan, a calibrated scale or skinfold test). Leave it blank and FitOS
        estimates your calories from your age, height and weight instead; body-fat labels then show as an
        assumed {DEFAULT_BODY_FAT_PCT}%.
      </Text>
    </>
  );
};

export const SleepWorkStep = ({ form, update }: StepProps) => {
  const styles = useOnboardingStyles();
  return (
    <>
      <View style={styles.grid}>
        <LabeledInput
          label="Sleep hours"
          value={form.sleepHours}
          onChangeText={(value) => update("sleepHours", value)}
          keyboardType="numeric"
        />
        <LabeledInput
          label="Work hours / day"
          value={form.workHoursPerDay}
          onChangeText={(value) => update("workHoursPerDay", value)}
          keyboardType="numeric"
        />
      </View>
      <View style={styles.grid}>
        <LabeledInput
          label="Work days / week"
          value={form.workDaysPerWeek}
          onChangeText={(value) => update("workDaysPerWeek", value)}
          keyboardType="numeric"
        />
      </View>
      <Text style={styles.hint}>Not working or studying full time? Enter 0.</Text>
      <ChoiceGroup
        label="Sleep quality"
        options={[1, 2, 3, 4, 5] as const}
        value={form.sleepQuality}
        onChange={(value) => update("sleepQuality", value)}
        format={(q) => (q === 1 ? "1 Poor" : q === 5 ? "5 Great" : `${q}`)}
      />
    </>
  );
};

export const LifestyleStep = ({ form, update }: StepProps) => (
  <>
    <ChoiceGroup
      label="Lifestyle stress"
      options={STRESS_LEVELS}
      value={form.lifestyleStress}
      onChange={(value) => update("lifestyleStress", value)}
    />
    <ChoiceGroup
      label="Daily activity level"
      options={ACTIVITY_LEVELS}
      value={form.activityLevel}
      onChange={(value) => update("activityLevel", value)}
    />
    <ChoiceGroup
      label="Recovery consistency"
      options={RECOVERY_LEVELS}
      value={form.recoveryConsistency}
      onChange={(value) => update("recoveryConsistency", value)}
    />
  </>
);

export const MedicalStep = ({ form, update }: StepProps) => {
  const { palette } = useApp();
  const styles = useOnboardingStyles();
  const [area, setArea] = useState<MedicalFlagArea>("knee");
  const [note, setNote] = useState("");

  const addInjury = () => {
    update("injuries", [...form.injuries, { area, note: note.trim() }]);
    setNote("");
  };

  return (
    <>
      <ChoiceGroup label="Injury area" options={INJURY_AREAS} value={area} onChange={setArea} />
      <LabeledInput label="Injury note (optional)" value={note} onChangeText={setNote} placeholder="e.g. ACL rehab, avoid heavy squats" />
      <GhostButton label={`Add ${area} injury`} onPress={addInjury} />

      {form.injuries.length > 0 ? (
        <View style={styles.injuryList}>
          {form.injuries.map((injury, index) => (
            <View key={`${injury.area}-${index}`} style={styles.injuryRow}>
              <View style={styles.injuryMeta}>
                <Text style={styles.injuryArea}>{injury.area}</Text>
                {injury.note ? <Text style={styles.injuryNote}>{injury.note}</Text> : null}
              </View>
              <Pressable
                onPress={() => update("injuries", form.injuries.filter((_, i) => i !== index))}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${injury.area} injury`}
                hitSlop={8}
              >
                <Ionicons name="close-circle-outline" size={22} color={palette.textMuted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.hint}>No injuries flagged. Tap Next if everything is fine.</Text>
      )}

      <LabeledInput
        label="General medical notes"
        value={form.medicalNotes}
        onChangeText={(value) => update("medicalNotes", value)}
        placeholder="e.g. asthma, blood pressure meds"
        multiline
      />
    </>
  );
};

export const DietScheduleStep = ({ form, update }: StepProps) => {
  const styles = useOnboardingStyles();
  const toggleSupplement = (item: string) =>
    update(
      "selectedSupplements",
      form.selectedSupplements.includes(item)
        ? form.selectedSupplements.filter((entry) => entry !== item)
        : [...form.selectedSupplements, item]
    );

  return (
    <>
      <Text style={styles.label}>Already following a diet?</Text>
      <View style={styles.inlineChips}>
        <OptionChip label="Yes" selected={form.followsDiet} onPress={() => update("followsDiet", true)} />
        <OptionChip label="No, make me one" selected={!form.followsDiet} onPress={() => update("followsDiet", false)} />
      </View>

      <ChoiceGroup
        label="Food preference"
        options={FOOD_PREFS}
        value={form.foodPreference}
        onChange={(value) => update("foodPreference", value)}
      />

      <Text style={styles.label}>Already taking supplements?</Text>
      <View style={styles.inlineChips}>
        <OptionChip label="Yes" selected={form.takesSupplements} onPress={() => update("takesSupplements", true)} />
        <OptionChip
          label="No, recommend later"
          selected={!form.takesSupplements}
          onPress={() => {
            update("takesSupplements", false);
            update("selectedSupplements", []);
            update("customSupplement", "");
          }}
        />
      </View>

      {form.takesSupplements ? (
        <>
          <View style={styles.chips}>
            {SUPPLEMENT_OPTIONS.map((item) => (
              <OptionChip
                key={item}
                label={item}
                selected={form.selectedSupplements.includes(item)}
                onPress={() => toggleSupplement(item)}
              />
            ))}
          </View>
          <LabeledInput
            label="Other supplement"
            value={form.customSupplement}
            onChangeText={(value) => update("customSupplement", value)}
            placeholder="Optional"
          />
        </>
      ) : (
        <Text style={styles.hint}>FitOS will suggest a simple stack from your goal, BMI and recovery.</Text>
      )}

      <ChoiceGroup
        label="Training days per week"
        options={TRAINING_DAYS_OPTIONS}
        value={form.trainingDaysPerWeek}
        onChange={(value) => update("trainingDaysPerWeek", value)}
        format={(days) => `${days} days`}
      />

      <Text style={styles.label}>Habit reminders</Text>
      <View style={styles.chips}>
        {REMINDER_MODES.map((mode) => (
          <OptionChip
            key={mode.id}
            label={mode.label}
            selected={form.reminderMode === mode.id}
            onPress={() => update("reminderMode", mode.id)}
          />
        ))}
      </View>
    </>
  );
};

export const STEP_COMPONENTS = [
  NameGoalStep,
  BodySizeStep,
  BodyFatStep,
  SleepWorkStep,
  LifestyleStep,
  MedicalStep,
  DietScheduleStep
];
