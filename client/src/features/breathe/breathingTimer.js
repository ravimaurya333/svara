export const INHALE_SECONDS = 4;
export const EXHALE_SECONDS = 6;
export const INHALE_MS = INHALE_SECONDS * 1000;
export const EXHALE_MS = EXHALE_SECONDS * 1000;
export const CYCLE_MS = INHALE_MS + EXHALE_MS;

function easeInOutSine(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

/**
 * Pure timestamp-based breathing state calculation.
 * Computes remaining time, phase, phase countdown, and orb scale from elapsedMs.
 */
export function getBreathingSnapshot(elapsedMs, totalDurationMs) {
  const safeTotalMs = Math.max(0, totalDurationMs);
  const clampedElapsedMs = Math.min(Math.max(0, elapsedMs), safeTotalMs);
  const remainingMs = Math.max(0, safeTotalMs - clampedElapsedMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const isCompleted = safeTotalMs > 0 && clampedElapsedMs >= safeTotalMs;

  if (isCompleted) {
    return {
      elapsedMs: clampedElapsedMs,
      remainingMs: 0,
      remainingSeconds: 0,
      isCompleted: true,
      phase: "complete",
      label: "Session complete",
      phaseRemainingSeconds: 0,
      orbScale: 1,
    };
  }

  const cycleElapsedMs = clampedElapsedMs % CYCLE_MS;

  if (cycleElapsedMs < INHALE_MS) {
    const progress = cycleElapsedMs / INHALE_MS;
    const phaseRemainingSeconds = Math.max(
      1,
      Math.ceil((INHALE_MS - cycleElapsedMs) / 1000)
    );

    return {
      elapsedMs: clampedElapsedMs,
      remainingMs,
      remainingSeconds,
      isCompleted: false,
      phase: "inhale",
      label: "Breathe in",
      phaseRemainingSeconds,
      orbScale: 0.96 + 0.08 * easeInOutSine(progress),
    };
  }

  const exhaleElapsedMs = cycleElapsedMs - INHALE_MS;
  const progress = exhaleElapsedMs / EXHALE_MS;
  const phaseRemainingSeconds = Math.max(
    1,
    Math.ceil((EXHALE_MS - exhaleElapsedMs) / 1000)
  );

  return {
    elapsedMs: clampedElapsedMs,
    remainingMs,
    remainingSeconds,
    isCompleted: false,
    phase: "exhale",
    label: "Breathe out",
    phaseRemainingSeconds,
    orbScale: 1.04 - 0.08 * easeInOutSine(progress),
  };
}

export function formatCountdown(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function validateCustomMinutes(rawValue) {
  const trimmed = String(rawValue).trim();
  if (!trimmed) {
    return { valid: false, error: "Enter a duration between 1 and 60 minutes." };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1 || parsed > 60) {
    return { valid: false, error: "Please enter a whole number between 1 and 60 minutes." };
  }

  return { valid: true, minutes: parsed, error: "" };
}
