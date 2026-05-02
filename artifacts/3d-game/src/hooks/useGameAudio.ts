import { useEffect, useRef, useState, useCallback } from "react";
import { audioManager } from "@/lib/audioManager";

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
  const [muted, setMuted] = useState(false);
  const prevBoost = useRef(false);
  const prevCountdown = useRef(-1);
  const prevFinished = useRef(false);
  const engineStarted = useRef(false);

  // Toggle mute
  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      audioManager.setMuted(next);
      return next;
    });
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
    const screeching = isRacing && ((isTurning && speedKmh > 60) || (isOffTrack && speedKmh > 40));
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

  // Finish fanfare
  useEffect(() => {
    if (isFinished && !prevFinished.current) {
      prevFinished.current = true;
      audioManager.setTireScreech(false);
      audioManager.setBoost(false);
      audioManager.stopEngine();
      engineStarted.current = false;
      setTimeout(() => audioManager.playFinish(), 300);
    }
  }, [isFinished]);

  return { muted, toggleMute };
}
