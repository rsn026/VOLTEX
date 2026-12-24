import { useEffect, useRef, useState, useCallback } from "react";
import { audioManager } from "@/lib/audioManager";
import { loadSettings, subscribeSettings, updateSettings } from "@/lib/settings";

interface AudioGameState {
  isRacing: boolean;
  speedKmh: number;
  maxSpeedKmh: number;
  boostActive: boolean;
  isTurning: boolean;
  isOffTrack: boolean;
  countdown: number;
  isCountingDown: boolean;
  isFinished: boolean;
}

export function useGameAudio({
  isRacing,
  speedKmh,
  maxSpeedKmh,
  boostActive,
  isTurning,
  isOffTrack,
  countdown,
  isCountingDown,
  isFinished,
}: AudioGameState) {
  const [muted, setMuted] = useState(() => loadSettings().muted);
  const prevBoost = useRef(false);
  const prevCountdown = useRef(-1);
  const prevFinished = useRef(false);
  const engineStarted = useRef(false);
  const finishTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Apply persisted mute on mount and stay in sync with settings changes
  // (e.g. toggled from the settings page).
  useEffect(() => {
    audioManager.setMuted(loadSettings().muted);
    return subscribeSettings((s) => {
      audioManager.setMuted(s.muted);
      setMuted(s.muted);
    });
  }, []);

  // Toggle mute (persists to settings; subscriber above mirrors local state)
  const toggleMute = useCallback(() => {
    const next = !loadSettings().muted;
    updateSettings({ muted: next });
  }, []);

  // Start / stop engine based on racing state
  useEffect(() => {
    if (isRacing && !engineStarted.current) {
      audioManager.startEngine();
      engineStarted.current = true;
    }
    if (!isRacing && engineStarted.current) {
      audioManager.stopEngine();
      engineStarted.current = false;
    }
    return () => {
      if (engineStarted.current) {
        audioManager.stopEngine();
        engineStarted.current = false;
      }
    };
  }, [isRacing]);

  // Update engine pitch every render when racing
  useEffect(() => {
    if (isRacing) {
      audioManager.updateEngine(speedKmh, maxSpeedKmh, boostActive);
    }
  });

  // Boost whine on/off
  useEffect(() => {
    if (boostActive !== prevBoost.current) {
      audioManager.setBoost(boostActive);
      prevBoost.current = boostActive;
    }
  }, [boostActive]);

  // Tire screech: turning fast or off-track
  useEffect(() => {
    const screeching = isRacing && ((isTurning && speedKmh > 170) || (isOffTrack && speedKmh > 40));
    audioManager.setTireScreech(screeching);
  }, [isRacing, isTurning, speedKmh, isOffTrack]);

  // Countdown beeps
  useEffect(() => {
    if (!isCountingDown) return;
    if (countdown !== prevCountdown.current && countdown >= 0) {
      prevCountdown.current = countdown;
      if (countdown === 0) {
        audioManager.playCountdownBeep(true);
      } else {
        audioManager.playCountdownBeep(false);
      }
    }
  }, [countdown, isCountingDown]);

  // Finish fanfare — also resets when isFinished returns to false (race restart)
  useEffect(() => {
    if (isFinished && !prevFinished.current) {
      prevFinished.current = true;
      audioManager.setTireScreech(false);
      audioManager.setBoost(false);
      audioManager.stopEngine();
      engineStarted.current = false;
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
      finishTimeoutRef.current = setTimeout(() => {
        audioManager.playFinish();
        finishTimeoutRef.current = null;
      }, 300);
    } else if (!isFinished && prevFinished.current) {
      // Reset so fanfare plays again after restart, and cancel any pending fanfare
      prevFinished.current = false;
      if (finishTimeoutRef.current) {
        clearTimeout(finishTimeoutRef.current);
        finishTimeoutRef.current = null;
      }
    }
    return () => {
      if (finishTimeoutRef.current) {
        clearTimeout(finishTimeoutRef.current);
        finishTimeoutRef.current = null;
      }
    };
  }, [isFinished]);

  // Reset countdown tracker when leaving the countdown phase, so the next
  // race's countdown beeps fire properly even if numbers repeat.
  useEffect(() => {
    if (!isCountingDown) {
      prevCountdown.current = -1;
    }
  }, [isCountingDown]);

  return { muted, toggleMute };
}
