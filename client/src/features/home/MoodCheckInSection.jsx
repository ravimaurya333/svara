import { useState } from "react";
import { Heart } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { saveMood } from "../../services/api";

const MOOD_OPTIONS = ["Calm", "Grounded", "Reflective", "Tired", "Overwhelmed"];

export function MoodCheckInSection({
  todayKey,
  selectedMood,
  isLoading,
  onMoodSaved,
}) {
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function handleSelectMood(mood) {
    if (isSaving || isLoading) return;

    setIsSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      const data = await saveMood(mood, todayKey);
      setFeedback({ type: "success", text: `Saved "${data.entry.mood}" for today.` });
      if (onMoodSaved) {
        await onMoodSaved(data.entry);
      }
    } catch (error) {
      setFeedback({
        type: "error",
        text: error.message || "Could not save your mood. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="dashboard-card animate-fade-up">
      <div className="dashboard-card__header">
        <div className="dashboard-card__title-group">
          <span className="dashboard-card__icon" aria-hidden="true">
            <Heart size={18} strokeWidth={1.75} />
          </span>
          <h2 className="dashboard-card__title">Mood Check-in</h2>
        </div>
        <Badge tone={selectedMood ? "sage" : "neutral"}>
          {isLoading ? "Loading..." : selectedMood || "Today"}
        </Badge>
      </div>

      <p className="dashboard-card__description">
        Notice how you feel right now without judgment.
      </p>

      <div className="mood-chips" role="group" aria-label="Select today's mood">
        {MOOD_OPTIONS.map((mood) => {
          const isSelected = selectedMood === mood;
          return (
            <button
              key={mood}
              type="button"
              className={`mood-chip mood-chip--interactive ${
                isSelected ? "mood-chip--active" : ""
              }`}
              aria-pressed={isSelected}
              disabled={isSaving || isLoading}
              onClick={() => handleSelectMood(mood)}
            >
              {mood}
            </button>
          );
        })}
      </div>

      {feedback.text ? (
        <p
          className={`mood-feedback ${
            feedback.type === "error" ? "mood-feedback--error" : "mood-feedback--success"
          }`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.text}
        </p>
      ) : (
        <p className="dashboard-card__footnote">
          {isSaving
            ? "Saving your check-in..."
            : selectedMood
              ? "Select another mood anytime to update today's check-in."
              : "Tap a mood to record how you feel today."}
        </p>
      )}
    </Card>
  );
}
