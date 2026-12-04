import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { CRASH_LOG_KEY } from "../engine/crashLog";
import { BackupPanel } from "../screens/profile/BackupPanel";
import { buildBackup } from "../store/backup";
import { normalizeHydratedState } from "../store/persistence";
import { renderWithApp, savedState, testProfile } from "./helpers";

test("restoring a backup replaces the data and keeps a safety copy of the old data", async () => {
  await renderWithApp(<BackupPanel />, { profile: { ...testProfile, name: "Before" } });
  await screen.findByText("Export backup");

  const backup = buildBackup(normalizeHydratedState({ profile: { ...testProfile, name: "From backup" } }));
  await fireEvent.changeText(screen.getByPlaceholderText('Starts with {"app":"fitos"'), backup);
  await fireEvent.press(screen.getByText("Check backup"));
  expect(screen.getByText("Ready to restore")).toBeTruthy();
  await fireEvent.press(screen.getByText("Restore"));

  expect(await screen.findByText(/Backup restored/)).toBeTruthy();
  await waitFor(async () => expect((await savedState()).profile.name).toBe("From backup"));
  const keys = await AsyncStorage.getAllKeys();
  const safetyKey = keys.find((key) => key.startsWith("fitos-state-before-restore-"));
  expect(safetyKey).toBeTruthy();
  expect(JSON.parse((await AsyncStorage.getItem(safetyKey!))!).profile.name).toBe("Before");
});

test("a pasted non-backup is refused with a reason", async () => {
  await renderWithApp(<BackupPanel />, { profile: testProfile });
  await screen.findByText("Export backup");
  await fireEvent.changeText(screen.getByPlaceholderText('Starts with {"app":"fitos"'), "hello");
  await fireEvent.press(screen.getByText("Check backup"));
  expect(screen.getByText(/text is incomplete or changed/)).toBeTruthy();
});

test("a crashing screen shows recovery, logs the crash, and Try again recovers", async () => {
  await AsyncStorage.clear();
  let shouldThrow = true;
  const Flaky = () => {
    if (shouldThrow) throw new Error("Boom in a panel");
    return <Text>Recovered screen</Text>;
  };
  const silence = jest.spyOn(console, "error").mockImplementation(() => undefined);

  await render(
    <ErrorBoundary>
      <Flaky />
    </ErrorBoundary>
  );
  expect(screen.getByText("Something went wrong")).toBeTruthy();
  expect(screen.getByText("Boom in a panel")).toBeTruthy();
  await waitFor(async () => expect(await AsyncStorage.getItem(CRASH_LOG_KEY)).toContain("Boom in a panel"));

  shouldThrow = false;
  await fireEvent.press(screen.getByText("Try again"));
  expect(screen.getByText("Recovered screen")).toBeTruthy();
  silence.mockRestore();
});
