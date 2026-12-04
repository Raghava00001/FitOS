import type { NavigatorScreenParams } from "@react-navigation/native";

// Exercise stack
export type ExerciseStackParamList = {
  ExerciseToday: undefined;
  ExerciseDetail: { exerciseId: string };
  WorkoutSummary: { exerciseName: string; setsCount: number; totalVolume: number };
  Readiness: undefined;
};

// Progress stack
export type ProgressStackParamList = {
  ProgressHome: undefined;
  Habits: undefined;
  RecoveryChallenge: { habitId?: string };
};

// Profile stack
export type ProfileStackParamList = {
  ProfileHome: undefined;
};

// Root tab navigator
export type RootTabParamList = {
  ExerciseTab: NavigatorScreenParams<ExerciseStackParamList>;
  ShortsTab: undefined;
  ProgressTab: NavigatorScreenParams<ProgressStackParamList>;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList>;
};
