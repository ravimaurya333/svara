import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  Wind,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import {
  EXHALE_SECONDS,
  INHALE_SECONDS,
  formatCountdown,
  getBreathingSnapshot,
  validateCustomMinutes,
} from "../features/breathe/breathingTimer";
import "./BreathePage.css";

const PRESET_DURATIONS = [1, 3, 5];

const SOUND_OPTIONS = [
  { id: "silence", label: "Silence" },
  { id: "rain", label: "Soft rain" },
  { id: "ocean", label: "Ocean waves" },
  { id: "instrumental", label: "Peaceful instrumental" },
];

export function BreathePage() {
  const [durationMode, setDurationMode] = useState("preset");
  const [presetMinutes, setPresetMinutes] = useState(3);
  const [customMinutesInput, setCustomMinutesInput] = useState("2");
  const [selectedSound, setSelectedSound] = useState("silence");

  const [status, setStatus] = useState("idle"); // idle | running | paused | completed
  const [elapsedMs, setElapsedMs] = useState(0);

  const accumulatedElapsedRef = useRef(0);
  const segmentStartRef = useRef(null);
  const rafRef = useRef(null);

  const customValidation =
    durationMode === "custom"
      ? validateCustomMinutes(customMinutesInput)
      : { valid: true, minutes: presetMinutes, error: "" };

  const activeMinutes = customValidation.valid ? customValidation.minutes : presetMinutes;
  const totalDurationMs = activeMinutes * 60 * 1000;
  const isLocked = status === "running" || status === "paused";

  const snapshot = getBreathingSnapshot(elapsedMs, totalDurationMs);

  useEffect(() => {
    if (status !== "running") {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return undefined;
    }

    function tick() {
      const now = Date.now();
      const nextElapsed = accumulatedElapsedRef.current + (now - segmentStartRef.current);

      if (nextElapsed >= totalDurationMs) {
        accumulatedElapsedRef.current = totalDurationMs;
        setElapsedMs(totalDurationMs);
        setStatus("completed");
        rafRef.current = null;
        return;
      }

      setElapsedMs(nextElapsed);
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [status, totalDurationMs]);

  function handleSelectPreset(minutes) {
    if (isLocked) return;
    setDurationMode("preset");
    setPresetMinutes(minutes);
    if (status === "completed") {
      accumulatedElapsedRef.current = 0;
      setElapsedMs(0);
      setStatus("idle");
    }
  }

  function handleSelectCustomMode() {
    if (isLocked) return;
    setDurationMode("custom");
    if (status === "completed") {
      accumulatedElapsedRef.current = 0;
      setElapsedMs(0);
      setStatus("idle");
    }
  }

  function handleStart() {
    if (!customValidation.valid) return;
    accumulatedElapsedRef.current = 0;
    segmentStartRef.current = Date.now();
    setElapsedMs(0);
    setStatus("running");
  }

  function handlePause() {
    if (status !== "running") return;
    const now = Date.now();
    accumulatedElapsedRef.current += now - segmentStartRef.current;
    setElapsedMs(accumulatedElapsedRef.current);
    setStatus("paused");
  }

  function handleResume() {
    if (status !== "paused") return;
    segmentStartRef.current = Date.now();
    setStatus("running");
  }

  function handleStop() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    accumulatedElapsedRef.current = 0;
    segmentStartRef.current = null;
    setElapsedMs(0);
    setStatus("idle");
  }

  const displayPhaseLabel =
    status === "idle"
      ? "Ready when you are"
      : status === "paused"
        ? `${snapshot.label} (Paused)`
        : snapshot.label;

  return (
    <div className="breathe-page">
      <div className="breathe-top">
        <Link to="/" className="btn-secondary">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <Badge tone="sage">
          {INHALE_SECONDS}s in · {EXHALE_SECONDS}s out
        </Badge>
      </div>

      <div className="breathe-layout">
        <Card className="breathe-stage breathe-layout__stage animate-fade-up">
          <div className="breathe-stage__header">
            <h1 className="breathe-stage__title">Breathing &amp; Relaxation</h1>
            <p className="breathe-stage__reminder">
              Follow the rhythm comfortably. You can breathe naturally or stop whenever you need.
            </p>
          </div>

          {status === "completed" ? (
            <div className="breathe-complete" role="status" aria-live="polite">
              <span className="breathe-complete__icon" aria-hidden="true">
                <CheckCircle2 size={40} strokeWidth={1.5} />
              </span>
              <h2 className="breathe-complete__title">Session complete</h2>
              <p className="breathe-complete__body">
                You took {activeMinutes} {activeMinutes === 1 ? "minute" : "minutes"} to pause and
                reconnect with your breath.
              </p>
              <div className="breathe-complete__actions">
                <button type="button" className="btn-primary" onClick={handleStart}>
                  <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>Repeat session</span>
                </button>
                <Link to="/" className="btn-secondary">
                  <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>Return home</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="breathe-stage__body">
              <div className="breathe-visual">
                <div
                  className={`breathe-orb ${
                    status === "running" ? `breathe-orb--${snapshot.phase}` : ""
                  }`}
                  style={{ "--orb-scale": status === "idle" ? 1 : snapshot.orbScale }}
                >
                  <div className="breathe-orb__inner">
                    <Wind size={32} strokeWidth={1.5} aria-hidden="true" />
                    <span className="breathe-orb__countdown" aria-live="off">
                      {status === "idle"
                        ? `${INHALE_SECONDS}s / ${EXHALE_SECONDS}s`
                        : `${snapshot.phaseRemainingSeconds}s`}
                    </span>
                  </div>
                </div>

                <div className="breathe-phase" aria-live="polite">
                  <p className="breathe-phase__label">{displayPhaseLabel}</p>
                  <p className="breathe-phase__remaining">
                    Remaining: <strong>{formatCountdown(snapshot.remainingSeconds)}</strong>
                  </p>
                </div>
              </div>

              <div className="breathe-controls">
                {status === "idle" && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleStart}
                    disabled={!customValidation.valid}
                  >
                    <Play size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>Start</span>
                  </button>
                )}

                {status === "running" && (
                  <button type="button" className="btn-primary" onClick={handlePause}>
                    <Pause size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>Pause</span>
                  </button>
                )}

                {status === "paused" && (
                  <button type="button" className="btn-primary" onClick={handleResume}>
                    <Play size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                )}

                {(status === "running" || status === "paused") && (
                  <button type="button" className="btn-secondary" onClick={handleStop}>
                    <Square size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </Card>

        <Card className="breathe-setting-card breathe-layout__duration animate-fade-up">
          <div className="breathe-setting-card__header">
            <h2 className="breathe-setting-card__title">
              <Clock size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>Duration</span>
            </h2>
            {isLocked && <Badge tone="neutral">Locked</Badge>}
          </div>

          <div className="breathe-duration-options" role="group" aria-label="Session duration">
            {PRESET_DURATIONS.map((minutes) => {
              const isSelected = durationMode === "preset" && presetMinutes === minutes;
              return (
                <button
                  key={minutes}
                  type="button"
                  className={`breathe-option-btn ${
                    isSelected ? "breathe-option-btn--active" : ""
                  }`}
                  aria-pressed={isSelected}
                  disabled={isLocked}
                  onClick={() => handleSelectPreset(minutes)}
                >
                  {minutes} min
                </button>
              );
            })}

            <button
              type="button"
              className={`breathe-option-btn ${
                durationMode === "custom" ? "breathe-option-btn--active" : ""
              }`}
              aria-pressed={durationMode === "custom"}
              disabled={isLocked}
              onClick={handleSelectCustomMode}
            >
              Custom
            </button>
          </div>

          {durationMode === "custom" && (
            <div className="breathe-custom">
              <label htmlFor="custom-duration-minutes" className="breathe-custom__label">
                Minutes (1–60)
              </label>
              <input
                id="custom-duration-minutes"
                type="number"
                min={1}
                max={60}
                step={1}
                className="breathe-custom__input"
                value={customMinutesInput}
                disabled={isLocked}
                onChange={(e) => setCustomMinutesInput(e.target.value)}
              />
              {!customValidation.valid && (
                <p className="breathe-custom__error" role="alert">
                  {customValidation.error}
                </p>
              )}
            </div>
          )}

          <p className="breathe-setting-note">
            {isLocked
              ? "Stop the session to change duration."
              : `Selected: ${activeMinutes} ${activeMinutes === 1 ? "minute" : "minutes"}`}
          </p>
        </Card>

        <Card className="breathe-setting-card breathe-layout__audio animate-fade-up">
          <div className="breathe-setting-card__header">
            <h2 className="breathe-setting-card__title">
              <Volume2 size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>Audio Preference</span>
            </h2>
          </div>

          <div className="breathe-sound-options" role="radiogroup" aria-label="Audio preference">
            {SOUND_OPTIONS.map((option) => {
              const isSelected = selectedSound === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`breathe-option-btn ${
                    isSelected ? "breathe-option-btn--active" : ""
                  }`}
                  onClick={() => setSelectedSound(option.id)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <p className="breathe-setting-note">
            {selectedSound === "silence"
              ? "Session runs in calm silence."
              : "Preference noted. Licensed audio files are not bundled in this MVP, so playback remains silent."}
          </p>
        </Card>
      </div>
    </div>
  );
}
