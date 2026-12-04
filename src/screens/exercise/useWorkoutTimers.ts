// Session clock + rest timer for the Train panel.
import { useEffect, useState } from "react";
import { formatDuration } from "./helpers";

type Options = {
  exerciseId: string;
  exerciseName: string;
  /** The exercise's default rest, applied when the exercise changes. */
  exerciseRestSeconds: number;
  /** Rest from the first draft set; the timer follows it while idle. */
  recommendedRestSeconds: number;
  onNote: (note: string) => void;
};

export const useWorkoutTimers = ({
  exerciseId,
  exerciseName,
  exerciseRestSeconds,
  recommendedRestSeconds,
  onNote
}: Options) => {
  const [sessionElapsedSeconds, setSessionElapsedSeconds] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [restRunning, setRestRunning] = useState(false);
  const [restTargetSeconds, setRestTargetSeconds] = useState(exerciseRestSeconds);
  const [restRemainingSeconds, setRestRemainingSeconds] = useState(exerciseRestSeconds);

  useEffect(() => {
    setRestRunning(false);
    setRestTargetSeconds(exerciseRestSeconds);
    setRestRemainingSeconds(exerciseRestSeconds);
  }, [exerciseId, exerciseRestSeconds]);

  useEffect(() => {
    if (restRunning) return;
    setRestTargetSeconds(recommendedRestSeconds);
    setRestRemainingSeconds(recommendedRestSeconds);
  }, [recommendedRestSeconds, restRunning]);

  useEffect(() => {
    if (!sessionActive) return;
    const interval = setInterval(() => setSessionElapsedSeconds((current) => current + 1), 1000);
    return () => clearInterval(interval);
  }, [sessionActive]);

  useEffect(() => {
    if (!restRunning) return;
    if (restRemainingSeconds <= 0) {
      setRestRunning(false);
      onNote(`Rest complete. ${exerciseName} is ready for the next set.`);
      return;
    }
    const timeout = setTimeout(() => setRestRemainingSeconds((current) => Math.max(current - 1, 0)), 1000);
    return () => clearTimeout(timeout);
    // onNote is intentionally left out: a new callback identity must not restart the tick.
  }, [restRunning, restRemainingSeconds, exerciseName]);

  const startSession = () => setSessionActive(true);

  const toggleSession = () => {
    setSessionActive((active) => !active);
    onNote(sessionActive ? "Session clock paused." : "Session clock started.");
  };

  const resetSession = () => {
    setSessionActive(false);
    setSessionElapsedSeconds(0);
    onNote("Session clock reset.");
  };

  const startRest = (seconds = recommendedRestSeconds, announce = true) => {
    const nextSeconds = Math.max(15, Math.round(seconds));
    setSessionActive(true);
    setRestTargetSeconds(nextSeconds);
    setRestRemainingSeconds(nextSeconds);
    setRestRunning(true);
    if (announce) onNote(`Rest timer started for ${nextSeconds}s.`);
  };

  const addRest = (seconds = 30) => {
    setSessionActive(true);
    setRestRunning(true);
    setRestRemainingSeconds((current) => current + seconds);
    setRestTargetSeconds((current) => current + seconds);
    onNote(`Added ${seconds}s to the rest timer.`);
  };

  const skipRest = () => {
    setRestRunning(false);
    setRestRemainingSeconds(0);
    onNote("Rest skipped. Go again when your form feels sharp.");
  };

  /** Clears both clocks after a workout is saved. Returns the finished session length, if any. */
  const finishSession = () => {
    const completed = sessionElapsedSeconds > 0 ? formatDuration(sessionElapsedSeconds) : "";
    setSessionActive(false);
    setSessionElapsedSeconds(0);
    setRestRunning(false);
    setRestTargetSeconds(recommendedRestSeconds);
    setRestRemainingSeconds(recommendedRestSeconds);
    return completed;
  };

  return {
    sessionActive,
    sessionLabel: formatDuration(sessionElapsedSeconds),
    restRunning,
    restTargetSeconds,
    restRemainingSeconds,
    restStatusLabel: restRunning ? "Running" : restRemainingSeconds === 0 ? "Ready" : "Paused",
    startSession,
    toggleSession,
    resetSession,
    startRest,
    addRest,
    skipRest,
    finishSession
  };
};

export type WorkoutTimers = ReturnType<typeof useWorkoutTimers>;
