// First-run setup: seven short steps (see ./onboarding), validated as the user goes.
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { GhostButton, PrimaryButton, SectionCard } from "../components/ui";
import { useApp } from "../store/AppContext";
import { buildProfile, firstInvalidStep, INITIAL_FORM, OnboardingForm, STEPS, TOTAL_STEPS, validateStep } from "./onboarding/form";
import { STEP_COMPONENTS } from "./onboarding/steps";
import { useOnboardingStyles } from "./onboarding/styles";

export const OnboardingScreen = () => {
  const { completeOnboarding } = useApp();
  const styles = useOnboardingStyles();
  const scrollRef = useRef<ScrollView>(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<OnboardingForm>(INITIAL_FORM);
  const [error, setError] = useState("");

  const update = <K extends keyof OnboardingForm>(key: K, value: OnboardingForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const goTo = (next: number) => {
    setStep(next);
    setError("");
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const next = () => {
    const problem = validateStep(step, form);
    if (problem) {
      setError(problem);
      return;
    }
    if (step < TOTAL_STEPS - 1) {
      goTo(step + 1);
      return;
    }
    const invalidStep = firstInvalidStep(form);
    if (invalidStep !== null) {
      goTo(invalidStep);
      setError(validateStep(invalidStep, form) ?? "");
      return;
    }
    completeOnboarding(buildProfile(form));
  };

  const StepContent = STEP_COMPONENTS[step];
  const isLast = step === TOTAL_STEPS - 1;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView ref={scrollRef} style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <Text style={styles.brand}>FitOS</Text>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>
                Step {step + 1} / {TOTAL_STEPS}
              </Text>
            </View>
          </View>
          {/* Full intro on the first step only; later steps keep just the progress, so the form sits higher. */}
          {step === 0 ? (
            <>
              <Text style={styles.headline}>Set up your coach in {TOTAL_STEPS} quick steps.</Text>
              <Text style={styles.subhead}>Your answers shape your readiness score, stress profile and daily coaching.</Text>
            </>
          ) : null}
          <View style={styles.dotRow} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: TOTAL_STEPS, now: step + 1 }}>
            {STEPS.map((_, index) => (
              <View key={index} style={[styles.dot, index <= step ? styles.dotActive : null]} />
            ))}
          </View>
        </View>

        <SectionCard title={STEPS[step].title} subtitle={STEPS[step].subtitle}>
          <StepContent form={form} update={update} />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.row}>
            {step > 0 ? (
              <View style={styles.actionItem}>
                <GhostButton label="Back" onPress={() => goTo(step - 1)} />
              </View>
            ) : null}
            <View style={styles.actionItem}>
              <PrimaryButton label={isLast ? "Launch FitOS" : "Next"} onPress={next} />
            </View>
          </View>
        </SectionCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
