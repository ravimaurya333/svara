import { useCallback, useEffect, useState } from "react";
import { BreathingHero } from "../features/home/BreathingHero";
import { MoodCheckInSection } from "../features/home/MoodCheckInSection";
import { CompanionPreview } from "../features/home/CompanionPreview";
import { DailyWisdom } from "../features/home/DailyWisdom";
import { MoodHistorySection } from "../features/home/MoodHistorySection";
import { fetchMoodByDate, fetchMoodHistory } from "../services/api";
import { getLocalDateKey } from "../features/home/dateUtils";
import "./HomePage.css";

export function HomePage() {
  const [todayKey] = useState(() => getLocalDateKey());
  const [todayMood, setTodayMood] = useState(null);
  const [loadingToday, setLoadingToday] = useState(true);
  const [historyEntries, setHistoryEntries] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const loadMoodData = useCallback(async () => {
    setHistoryError("");

    const [todayResult, historyResult] = await Promise.allSettled([
      fetchMoodByDate(todayKey),
      fetchMoodHistory(),
    ]);

    if (todayResult.status === "fulfilled") {
      setTodayMood(todayResult.value.entry?.mood || null);
    } else if (todayResult.reason?.status === 404) {
      setTodayMood(null);
    }
    setLoadingToday(false);

    if (historyResult.status === "fulfilled") {
      setHistoryEntries(historyResult.value.entries || []);
    } else {
      setHistoryError(historyResult.reason?.message || "Unable to load mood history.");
    }
    setLoadingHistory(false);
  }, [todayKey]);

  useEffect(() => {
    let isCancelled = false;

    async function init() {
      if (!isCancelled) {
        await loadMoodData();
      }
    }

    init();
    return () => {
      isCancelled = true;
    };
  }, [loadMoodData]);

  async function handleMoodSaved(savedEntry) {
    setTodayMood(savedEntry.mood);
    try {
      const historyResult = await fetchMoodHistory();
      setHistoryEntries(historyResult.entries || []);
      setHistoryError("");
    } catch (err) {
      setHistoryError(err.message || "Unable to refresh mood history.");
    }
  }

  return (
    <div className="home-page">
      <BreathingHero />

      <div className="home-grid">
        <MoodCheckInSection
          todayKey={todayKey}
          selectedMood={todayMood}
          isLoading={loadingToday}
          onMoodSaved={handleMoodSaved}
        />
        <CompanionPreview />
        <DailyWisdom />
        <MoodHistorySection
          todayKey={todayKey}
          entries={historyEntries}
          isLoading={loadingHistory}
          error={historyError}
        />
      </div>
    </div>
  );
}
