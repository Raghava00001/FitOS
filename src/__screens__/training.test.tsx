import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { SetLogger } from "../components/SetLogger";
import { CheckInCard } from "../screens/readiness/CheckInCard";
import { renderWithApp, savedState, testProfile } from "./helpers";

test("a quick-logged set is saved as a workout, so it counts toward sessions and volume", async () => {
  await renderWithApp(<SetLogger exerciseName="Bench Press" />, { profile: testProfile });
  // The logger fills its fields once saved data has loaded; type only after that.
  await waitFor(() => expect(screen.queryByText("Loading set memory...")).toBeNull());

  await fireEvent.changeText(screen.getByPlaceholderText("0"), "60");
  await fireEvent.changeText(screen.getByPlaceholderText("8"), "8");
  await fireEvent.press(screen.getByLabelText("2 reps left in reserve"));
  await fireEvent.press(screen.getByText("Log this set"));
  expect(await screen.findByText("Set logged!")).toBeTruthy();

  await waitFor(async () => {
    const saved = await savedState();
    expect(saved.workoutLogs).toHaveLength(1);
    expect(saved.workoutLogs[0]).toMatchObject({ exerciseId: "bench-press", exerciseName: "Bench Press" });
    expect(saved.workoutLogs[0].sets[0]).toMatchObject({ weightKg: 60, reps: 8, rir: 2 });
  });
  // The logger reads its memory back from the same log (and the multiply sign renders correctly).
  expect(await screen.findByText("Last session: 60 kg × 8 reps")).toBeTruthy();
});

test("the morning check-in is saved for today and counts toward the streak", async () => {
  await renderWithApp(<CheckInCard />, { profile: testProfile });
  await screen.findByText("How do you feel today?");

  await fireEvent.changeText(screen.getByDisplayValue("7"), "5.5");
  await fireEvent.press(screen.getByText("Very sore"));
  await fireEvent.press(screen.getByText("Low"));
  await fireEvent.press(screen.getByText("Save check-in"));

  expect(await screen.findByText(/Slept 5.5h/)).toBeTruthy();
  await waitFor(async () => {
    const saved = await savedState();
    expect(saved.checkIns).toHaveLength(1);
    expect(saved.checkIns[0]).toMatchObject({ sleepHours: 5.5, soreness: 5, energy: 2 });
    expect(saved.dailyStreak.current).toBe(1);
  });
});

test("the check-in refuses an impossible sleep value", async () => {
  await renderWithApp(<CheckInCard />, { profile: testProfile });
  await screen.findByText("How do you feel today?");
  await fireEvent.changeText(screen.getByDisplayValue("7"), "30");
  await fireEvent.press(screen.getByText("Save check-in"));
  expect(screen.getByText("Enter sleep between 1 and 16 hours.")).toBeTruthy();
});
