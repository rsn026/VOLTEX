import { useEffect } from "react";
import { audioManager } from "@/lib/audioManager";

interface AudioGameState {
  status: "countdown" | "racing" | "paused" | "finished";
  countdown: number;
  /** Whether the player took first place, read when the race finishes. */
  won: boolean;
}

/**
 * Ties the race phases to sound. What the car is doing is reported by the car
 * itself, frame by frame.
 */
export function useGameAudio({ status, countdown, won }: AudioGameState) {
  const active = status !== "finished";

  // Engine runs from the grid to the flag; leaving the race releases it.
  useEffect(() => {
    if (!active) return;
    audioManager.startRace();
    return () => audioManager.stopRace();
  }, [active]);

  useEffect(() => {
    audioManager.setRacePaused(status === "paused");
    audioManager.setRaceMusic(status === "racing" ? "playing" : status === "paused" ? "paused" : "off");
  }, [status]);

  // Restarting reuses the voices, so settle them back to a parked car.
  useEffect(() => {
    if (status !== "countdown") return;
    audioManager.updateDriving({
      speed: 0, maxSpeed: 1, throttle: false, braking: false, steer: 0, offTrack: false, boost: false,
    });
  }, [status]);

  useEffect(() => {
    if (status === "countdown") audioManager.playCountdownBeep(countdown === 0);
  }, [status, countdown]);

  useEffect(() => {
    if (status !== "finished") return;
    const t = setTimeout(() => audioManager.playFinish(won), 300);
    return () => clearTimeout(t);
    // The result is fixed at the flag; rivals finishing later must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
}
