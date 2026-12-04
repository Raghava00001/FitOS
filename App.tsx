import "expo-dev-client";
import React, { useMemo } from "react";
import { StatusBar, StyleSheet, Text, View } from "react-native";
import { NavigationContainer, DefaultTheme, DarkTheme, type Theme } from "@react-navigation/native";
// The react-native SafeAreaView is iOS-only; Android (edge-to-edge since SDK 54) needs this one.
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ErrorBoundary, installGlobalErrorLogger } from "./src/components/ErrorBoundary";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { TabNavigator } from "./src/navigation/TabNavigator";
import { AppProvider, useApp } from "./src/store/AppContext";
import { spacing } from "./src/theme";

installGlobalErrorLogger();

// Navigation theme built from the app palette so transitions and backgrounds match the Luxe theme.
const buildNavTheme = (themeMode: "dark" | "light", palette: ReturnType<typeof useApp>["palette"]): Theme => {
  const base = themeMode === "dark" ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: palette.background,
      card: palette.panel,
      border: palette.line,
      text: palette.text,
      primary: palette.orange,
    },
  };
};

// Dashboard (post-onboarding)
const Dashboard = () => {
  const { themeMode, palette } = useApp();
  const navTheme = useMemo(() => buildNavTheme(themeMode, palette), [themeMode, palette]);

  return (
    <NavigationContainer theme={navTheme}>
      <TabNavigator />
    </NavigationContainer>
  );
};

// Root
const Root = () => {
  const { state, palette, themeMode } = useApp();
  const styles = useMemo(() => createStyles(palette), [palette]);

  // Bottom inset is left to the tab bar so it can sit above the gesture bar.
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar barStyle={themeMode === "dark" ? "light-content" : "dark-content"} />
      {!state.hydrated ? (
        <View style={styles.loadingWrap}>
          <Text style={styles.brand}>FitOS</Text>
          <Text style={styles.loadingCopy}>Loading your coach brain...</Text>
        </View>
      ) : !state.profile ? (
        <OnboardingScreen />
      ) : (
        <Dashboard />
      )}
    </SafeAreaView>
  );
};

// App entry
export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AppProvider>
          <Root />
        </AppProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const createStyles = (palette: ReturnType<typeof useApp>["palette"]) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: palette.background,
    },
    loadingWrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
    },
    brand: {
      color: palette.orange,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 2,
    },
    loadingCopy: {
      color: palette.textMuted,
    },
  });
