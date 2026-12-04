// Profile tab: hero, mode switcher, and one panel per mode (see ./profile).
import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { OptionChip, ScreenHero, SectionCard } from "../components/ui";
import { useApp } from "../store/AppContext";
import { BackupPanel } from "./profile/BackupPanel";
import { BodyPanel, FuelPanel, ReportsPanel } from "./profile/DetailPanels";
import { EditProfileModal } from "./profile/EditProfileModal";
import { PROFILE_MODES, ProfileMode } from "./profile/helpers";
import { HistoryPanel } from "./profile/HistoryPanel";
import { OverviewPanel } from "./profile/OverviewPanel";
import { useProfileStyles } from "./profile/styles";

export const ProfileScreen = () => {
  const { state, metrics, rank, palette } = useApp();
  const styles = useProfileStyles();
  const [mode, setMode] = useState<ProfileMode>("overview");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [note, setNote] = useState("Update body stats, sleep and work hours here when your routine changes.");

  if (!state.profile || !metrics) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <ScreenHero
          eyebrow="Identity and reports"
          title="Profile"
          subtitle="Finish onboarding to unlock body stats, reports, goals and your training history."
          accent={palette.blue}
          icon="person-circle-outline"
        />
        <SectionCard title="Profile" subtitle="Complete onboarding to unlock the profile view.">
          <Text style={styles.copy}>No profile data yet.</Text>
        </SectionCard>
      </ScrollView>
    );
  }

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <ScreenHero
          eyebrow="Identity and reports"
          title="Profile"
          subtitle="Your stats, body report, diet plan and workout history."
          metric={rank}
          metricLabel="rank"
          accent={palette.blue}
          icon="person-circle-outline"
        />

        <View style={styles.modeRow}>
          {PROFILE_MODES.map((entry) => (
            <OptionChip key={entry.id} label={entry.label} selected={mode === entry.id} onPress={() => setMode(entry.id)} />
          ))}
        </View>

        {mode === "overview" ? (
          <OverviewPanel note={note} onEdit={() => setIsEditOpen(true)} onOpenHistory={() => setMode("history")} />
        ) : null}
        {mode === "body" ? <BodyPanel /> : null}
        {mode === "fuel" ? <FuelPanel /> : null}
        {mode === "reports" ? <ReportsPanel /> : null}
        {mode === "history" ? <HistoryPanel /> : null}
        {mode === "backup" ? <BackupPanel /> : null}
      </ScrollView>

      <EditProfileModal
        visible={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSaved={() => {
          setIsEditOpen(false);
          setNote("Profile saved. Readiness, stress and your diet targets were recalculated.");
        }}
      />
    </>
  );
};
