import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { HabitScreen } from "../screens/HabitScreen";
import { FuelPanel } from "../screens/profile/DetailPanels";
import { HistoryPanel } from "../screens/profile/HistoryPanel";
import { renderWithApp, savedState, testProfile } from "./helpers";

const today = new Date();
today.setHours(10, 0, 0, 0);

test("a mistyped set can be removed from history after a second tap", async () => {
  await renderWithApp(<HistoryPanel />, {
    profile: testProfile,
    workoutLogs: [
      {
        id: "w1",
        exerciseId: "bench-press",
        exerciseName: "Bench Press",
        date: today.toISOString(),
        sets: [
          { setNumber: 1, weightKg: 60, reps: 8, restSeconds: 90, durationSeconds: 40 },
          { setNumber: 2, weightKg: 600, reps: 8, restSeconds: 90, durationSeconds: 40 }
        ]
      }
    ]
  });
  await fireEvent.press(await screen.findByLabelText("Bench Press, 2 sets"));
  await fireEvent.press(screen.getByLabelText("Remove 600 kg x 8"));
  // One tap only arms the button; nothing is deleted yet.
  expect(screen.getByText("Tap again")).toBeTruthy();
  await fireEvent.press(screen.getByLabelText("Confirm removing 600 kg x 8"));

  await waitFor(async () => {
    const saved = await savedState();
    expect(saved.workoutLogs[0].sets).toHaveLength(1);
    expect(saved.workoutLogs[0].sets[0]).toMatchObject({ setNumber: 1, weightKg: 60 });
  });
});

test("habits can be removed, and a duplicate name is refused", async () => {
  const navigation = { goBack: jest.fn(), push: jest.fn() } as never;
  await renderWithApp(<HabitScreen navigation={navigation} route={{ key: "Habits", name: "Habits" } as never} />, {
    profile: testProfile,
    habits: [
      {
        id: "h1",
        name: "Water",
        category: "Water",
        timeSlots: ["09:00"],
        streak: 0,
        lastCompletedDate: null,
        completedSlotsToday: [],
        historyDates: []
      }
    ]
  });
  await fireEvent.changeText(await screen.findByPlaceholderText("e.g. Stretching"), " water ");
  await fireEvent.press(screen.getByText("Add habit"));
  expect(screen.getByText("You already track water.")).toBeTruthy();

  await fireEvent.press(screen.getByLabelText("Remove the Water habit"));
  await fireEvent.press(screen.getByLabelText("Confirm removing the Water habit"));
  await waitFor(async () => expect((await savedState()).habits).toHaveLength(0));
});

test("the Fuel panel shows how calories were worked out, without a stress penalty", async () => {
  await renderWithApp(<FuelPanel />, {
    profile: { ...testProfile, ageYears: 24, sex: "male", bodyFatMeasured: false, lifestyleStress: "high" }
  });
  expect(await screen.findByText("How these numbers are worked out")).toBeTruthy();
  expect(screen.getByText(/Mifflin-St Jeor/)).toBeTruthy();
  expect(screen.queryByText(/stress/i)).toBeNull();
  expect(screen.queryByText(/recovery support/)).toBeNull();
});
