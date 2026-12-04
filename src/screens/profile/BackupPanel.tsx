// "Backup" mode: export all data as text (share sheet, or shown for copying) and restore by pasting.
import React, { useMemo, useState } from "react";
import { ScrollView, Share, Text, View } from "react-native";
import { GhostButton, LabeledInput, MiniStat, PrimaryButton, SectionCard } from "../../components/ui";
import { buildBackup, parseBackup, ParsedBackup, summarizeState } from "../../store/backup";
import { useApp } from "../../store/AppContext";
import { useProfileStyles } from "./styles";

const formatDate = (iso: string) => (iso ? new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "unknown date");

export const BackupPanel = () => {
  const { state, palette, restoreBackup } = useApp();
  const styles = useProfileStyles();
  const summary = useMemo(() => summarizeState(state), [state]);
  const [backupText, setBackupText] = useState("");
  const [exportNote, setExportNote] = useState("");
  const [pasted, setPasted] = useState("");
  const [checked, setChecked] = useState<ParsedBackup | null>(null);
  const [restoreNote, setRestoreNote] = useState("");

  const exportBackup = async () => {
    const text = buildBackup(state);
    setBackupText(text);
    try {
      await Share.share({ title: "FitOS backup", message: text });
      setExportNote("Save the shared text somewhere safe, such as your notes, email or Drive.");
    } catch {
      setExportNote("Sharing isn't available here. Copy the backup text below instead.");
    }
  };

  const restore = async () => {
    if (!checked?.ok) return;
    const ok = await restoreBackup(checked.state);
    if (!ok) {
      setRestoreNote("Restore stopped: FitOS couldn't keep a copy of your current data first. Nothing was changed.");
      return;
    }
    setChecked(null);
    setPasted("");
    setRestoreNote("Backup restored. Your previous data was kept as a safety copy on this phone.");
  };

  return (
    <>
      <SectionCard title="Back up your data" subtitle="Everything is stored only on this phone. Export a copy now and then.">
        <View style={styles.metricRow}>
          <MiniStat label="Workouts" value={`${summary.workouts}`} />
          <MiniStat label="Sets" value={`${summary.sets}`} />
          <MiniStat label="Foods" value={`${summary.foods}`} />
        </View>
        <PrimaryButton label="Export backup" onPress={() => void exportBackup()} />
        {exportNote ? <Text style={styles.copy}>{exportNote}</Text> : null}
        {backupText ? (
          <View style={styles.panel}>
            <Text style={styles.overviewLabel}>Backup text</Text>
            <ScrollView style={styles.backupText} nestedScrollEnabled>
              <Text selectable style={styles.backupTextContent}>
                {backupText}
              </Text>
            </ScrollView>
          </View>
        ) : null}
      </SectionCard>

      <SectionCard title="Restore from a backup" subtitle="Paste the full backup text, check it, then restore.">
        <LabeledInput
          label="Backup text"
          value={pasted}
          onChangeText={(value) => {
            setPasted(value);
            setChecked(null);
            setRestoreNote("");
          }}
          placeholder='Starts with {"app":"fitos"'
          multiline
        />
        {!checked ? (
          <GhostButton label="Check backup" onPress={() => setChecked(parseBackup(pasted))} />
        ) : null}
        {checked && !checked.ok ? <Text style={styles.errorText}>{checked.error}</Text> : null}
        {checked?.ok ? (
          <View style={styles.noteCard}>
            <Text style={styles.noteLabel}>Ready to restore</Text>
            <Text style={styles.noteText}>
              Backup from {formatDate(checked.summary.exportedAt)}: {checked.summary.workouts} workouts,{" "}
              {checked.summary.sets} sets, {checked.summary.foods} foods, {checked.summary.habits} habits.
            </Text>
            <Text style={styles.copy}>
              This replaces all FitOS data on this phone. Your current data is kept as a safety copy first.
            </Text>
            <View style={styles.actionRow}>
              <View style={styles.actionItem}>
                <PrimaryButton label="Restore" onPress={() => void restore()} tone={palette.red} />
              </View>
              <View style={styles.actionItem}>
                <GhostButton label="Cancel" onPress={() => setChecked(null)} />
              </View>
            </View>
          </View>
        ) : null}
        {restoreNote ? <Text style={styles.copy}>{restoreNote}</Text> : null}
      </SectionCard>
    </>
  );
};
