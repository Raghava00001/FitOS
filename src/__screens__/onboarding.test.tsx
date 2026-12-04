import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { OnboardingScreen } from "../screens/OnboardingScreen";
import { renderWithApp, savedState } from "./helpers";

const next = () => fireEvent.press(screen.getByText("Next"));

test("onboarding blocks missing answers and saves exactly what was typed", async () => {
  await renderWithApp(<OnboardingScreen />);

  await fireEvent.changeText(screen.getByPlaceholderText("Your name"), "Ravi");
  await next();

  // Step 2: empty weight is refused with a reason.
  await next();
  expect(screen.getByText("Enter a body weight between 25 and 350 kg.")).toBeTruthy();
  await fireEvent.changeText(screen.getByPlaceholderText("e.g. 72"), "72,5");
  await fireEvent.changeText(screen.getByPlaceholderText("e.g. 173"), "173");
  await fireEvent.changeText(screen.getByPlaceholderText("e.g. 24"), "24");
  await fireEvent.press(screen.getByText("Male"));
  await next();

  // Step 3: body fat left blank (optional).
  await next();

  // Step 4: zero work hours is allowed.
  await fireEvent.changeText(screen.getByDisplayValue("8"), "0");
  await next();

  await next(); // Step 5: lifestyle defaults
  await next(); // Step 6: no injuries
  await fireEvent.press(screen.getByText("Launch FitOS"));

  await waitFor(async () => {
    const saved = await savedState();
    expect(saved?.profile).toMatchObject({
      name: "Ravi",
      weightKg: 72.5,
      heightCm: 173,
      ageYears: 24,
      sex: "male",
      bodyFatPct: 20,
      bodyFatMeasured: false,
      workHoursPerDay: 0
    });
  });
});
