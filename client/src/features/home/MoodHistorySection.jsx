import { useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { fetchMoodByDate } from "../../services/api";
import { formatDateKeyLabel } from "./dateUtils";

export function MoodHistorySection({ todayKey, entries, isLoading, error }) {
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [dateLoading, setDateLoading] = useState(false);
  const [dateMessage, setDateMessage] = useState("");

  useEffect(() => {
    let isCancelled = false;

    async function loadSelectedDate() {
      if (!selectedDate) return;

      const cached = entries.find((item) => item.dateKey === selectedDate);
      if (cached) {
        setSelectedEntry(cached);
        setDateMessage("");
        return;
      }

      setDateLoading(true);
      setDateMessage("");
      try {
        const data = await fetchMoodByDate(selectedDate);
        if (!isCancelled) {
          setSelectedEntry(data.entry);
        }
      } catch (err) {
        if (!isCancelled) {
          setSelectedEntry(null);
          if (err.status === 404) {
            setDateMessage("No check-in recorded for this date.");
          } else {
            setDateMessage(err.message || "Unable to load mood for this date.");
          }
        }
      } finally {
        if (!isCancelled) {
          setDateLoading(false);
        }
      }
    }

    loadSelectedDate();
    return () => {
      isCancelled = true;
    };
  }, [selectedDate, entries]);

  return (
    <Card className="dashboard-card dashboard-card--full animate-fade-up">
      <div className="dashboard-card__header">
        <div className="dashboard-card__title-group">
          <span className="dashboard-card__icon" aria-hidden="true">
            <Calendar size={18} strokeWidth={1.75} />
          </span>
          <h2 className="dashboard-card__title">Mood History</h2>
        </div>

        <div className="mood-history__controls">
          <label htmlFor="mood-history-date" className="sr-only">
            Inspect mood for date
          </label>
          <input
            id="mood-history-date"
            type="date"
            className="mood-date-input"
            max={todayKey}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <Badge tone={entries.length > 0 ? "sage" : "neutral"}>
            {isLoading ? "Loading..." : `${entries.length} ${entries.length === 1 ? "day" : "days"}`}
          </Badge>
        </div>
      </div>

      {error && (
        <p className="mood-feedback mood-feedback--error" role="alert">
          {error}
        </p>
      )}

      {selectedDate && (
        <div className="mood-date-detail" aria-live="polite">
          <span className="mood-date-detail__label">
            {formatDateKeyLabel(selectedDate)}:
          </span>
          {dateLoading ? (
            <span className="mood-date-detail__muted">Checking...</span>
          ) : selectedEntry ? (
            <Badge tone="lavender">{selectedEntry.mood}</Badge>
          ) : (
            <span className="mood-date-detail__muted">
              {dateMessage || "No check-in recorded for this date."}
            </span>
          )}
        </div>
      )}

      {!isLoading && entries.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">No check-ins recorded yet</p>
          <p className="empty-state__body">
            Select a mood above to record today&apos;s check-in. Your daily history will appear here.
          </p>
        </div>
      ) : (
        <ul className="mood-history-list" aria-label="Recent mood check-ins">
          {entries.map((entry) => {
            const isCurrent = entry.dateKey === selectedDate;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  className={`mood-history-item ${
                    isCurrent ? "mood-history-item--active" : ""
                  }`}
                  onClick={() => setSelectedDate(entry.dateKey)}
                >
                  <span className="mood-history-item__date">
                    {formatDateKeyLabel(entry.dateKey)}
                  </span>
                  <Badge tone="neutral">{entry.mood}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
