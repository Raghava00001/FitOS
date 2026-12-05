// Catches render errors anywhere in the app and shows a recovery screen instead of a blank one.
// Uses fixed colours because the theme (from AppProvider) may be what crashed.
import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { appendCrash, CRASH_LOG_KEY, describeError, type CrashEntry } from "../engine/crashLog";
import { STORAGE_KEY } from "../store/persistence";

const recordCrash = async (entry: CrashEntry) => {
  try {
    const stored = await AsyncStorage.getItem(CRASH_LOG_KEY);
    await AsyncStorage.setItem(CRASH_LOG_KEY, JSON.stringify(appendCrash(stored, entry)));
  } catch {
    // Logging must never cause a second failure.
  }
};

type ErrorUtilsShape = {
  getGlobalHandler: () => (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler: (handler: (error: unknown, isFatal?: boolean) => void) => void;
};

/** Also records errors thrown outside rendering (timers, promises reaching the global handler). */
let globalLoggerInstalled = false;

export const installGlobalErrorLogger = () => {
  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (!errorUtils || globalLoggerInstalled) return;
  globalLoggerInstalled = true;
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((error, isFatal) => {
    void recordCrash(describeError(error, Boolean(isFatal)));
    previous(error, isFatal);
  });
};

type State = { error: Error | null; savedData: string | null; attempt: number };

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null, savedData: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    void recordCrash(describeError(error, true, info.componentStack ?? undefined));
  }

  private retry = () => this.setState((current) => ({ error: null, savedData: null, attempt: current.attempt + 1 }));

  private showSavedData = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      this.setState({ savedData: raw ?? "No saved data found." });
    } catch {
      this.setState({ savedData: "Saved data could not be read." });
    }
  };

  render() {
    const { error, savedData, attempt } = this.state;
    if (!error) return <React.Fragment key={attempt}>{this.props.children}</React.Fragment>;

    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.brand}>FitOS</Text>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.copy}>
          Your saved workouts, food and habits are safe on this phone. Try again, and if this keeps happening, copy your data
          below before reinstalling.
        </Text>
        <Pressable style={styles.primary} onPress={this.retry} accessibilityRole="button">
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
        <Pressable style={styles.ghost} onPress={() => void this.showSavedData()} accessibilityRole="button">
          <Text style={styles.ghostText}>Show my saved data</Text>
        </Pressable>
        {savedData ? (
          <View style={styles.panel}>
            <Text style={styles.label}>Saved data (select and copy)</Text>
            <ScrollView style={styles.dataBox} nestedScrollEnabled>
              <Text selectable style={styles.mono}>
                {savedData}
              </Text>
            </ScrollView>
          </View>
        ) : null}
        <View style={styles.panel}>
          <Text style={styles.label}>Error details</Text>
          <Text selectable style={styles.mono}>
            {error.message}
          </Text>
        </View>
      </ScrollView>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#121210" },
  content: { padding: 24, paddingTop: 64, gap: 16 },
  brand: { color: "#D19C60", fontWeight: "800", letterSpacing: 2, textTransform: "uppercase" },
  title: { color: "#F4F4EC", fontSize: 28, fontWeight: "800" },
  copy: { color: "#8E8F83", fontSize: 15, lineHeight: 24 },
  primary: { backgroundColor: "#D19C60", borderRadius: 16, paddingVertical: 16, alignItems: "center" },
  primaryText: { color: "#121210", fontWeight: "800", fontSize: 16 },
  ghost: { borderColor: "#3A3A35", borderWidth: 1, borderRadius: 16, paddingVertical: 14, alignItems: "center" },
  ghostText: { color: "#F4F4EC", fontWeight: "700" },
  panel: { backgroundColor: "#1E1E1C", borderRadius: 16, padding: 16, gap: 8 },
  label: { color: "#8E8F83", fontSize: 12, fontWeight: "800", letterSpacing: 1.4, textTransform: "uppercase" },
  dataBox: { maxHeight: 220 },
  mono: { color: "#F4F4EC", fontSize: 12, lineHeight: 18, fontFamily: "monospace" }
});
