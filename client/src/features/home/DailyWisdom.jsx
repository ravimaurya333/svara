import { useEffect, useState } from "react";
import { Heart, Sun } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { useAuth } from "../../context/useAuth";
import {
  addFavoriteQuote,
  fetchFavoriteQuotes,
  fetchTodaysQuote,
  removeFavoriteQuote,
} from "../../services/api";

export function DailyWisdom() {
  const { user } = useAuth();
  const [quote, setQuote] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFavorited, setIsFavorited] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");

  useEffect(() => {
    let isCancelled = false;

    async function loadWisdom() {
      setIsLoading(true);
      setError("");

      try {
        const data = await fetchTodaysQuote();
        if (!isCancelled) {
          setQuote(data.quote || null);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err.message || "Unable to load today's wisdom.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadWisdom();
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function loadFavoriteStatus() {
      if (!user || !quote?.id) {
        setIsFavorited(false);
        return;
      }

      try {
        const data = await fetchFavoriteQuotes();
        if (!isCancelled) {
          const matched = (data.favorites || []).some(
            (item) => item.quoteId === quote.id
          );
          setIsFavorited(matched);
        }
      } catch {
        // Non-blocking: favorite status defaults to false if unavailable.
      }
    }

    loadFavoriteStatus();
    return () => {
      isCancelled = true;
    };
  }, [user, quote?.id]);

  async function handleToggleFavorite() {
    if (!quote?.id || isToggling) return;

    if (!user) {
      setFavoriteError("Sign in to save favorite quotes.");
      return;
    }

    setIsToggling(true);
    setFavoriteError("");

    try {
      if (isFavorited) {
        await removeFavoriteQuote(quote.id);
        setIsFavorited(false);
      } else {
        await addFavoriteQuote(quote.id);
        setIsFavorited(true);
      }
    } catch (err) {
      setFavoriteError(err.message || "Could not update favorite.");
    } finally {
      setIsToggling(false);
    }
  }

  return (
    <Card variant="sage" className="dashboard-card animate-fade-up">
      <div className="dashboard-card__header">
        <div className="dashboard-card__title-group">
          <span className="dashboard-card__icon dashboard-card__icon--surface" aria-hidden="true">
            <Sun size={18} strokeWidth={1.75} />
          </span>
          <h2 className="dashboard-card__title">Daily Wisdom</h2>
        </div>

        {quote && (
          <button
            type="button"
            className={`wisdom-favorite-btn ${
              isFavorited ? "wisdom-favorite-btn--active" : ""
            }`}
            onClick={handleToggleFavorite}
            disabled={isToggling}
            aria-pressed={isFavorited}
            aria-label={isFavorited ? "Remove quote from favorites" : "Save quote to favorites"}
            title={user ? (isFavorited ? "Saved" : "Save quote") : "Sign in to save favorites"}
          >
            <Heart
              size={16}
              strokeWidth={1.75}
              fill={isFavorited ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>{isFavorited ? "Saved" : "Save"}</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="dashboard-card__description">Loading today&apos;s reflection...</p>
      ) : error ? (
        <p className="mood-feedback mood-feedback--error" role="alert">
          {error}
        </p>
      ) : quote ? (
        <>
          <blockquote className="wisdom-quote">“{quote.text}”</blockquote>
          <p className="wisdom-author">— {quote.author}</p>
          <p className="wisdom-explanation">{quote.explanation}</p>
          <div className="wisdom-reflection">
            <span className="wisdom-reflection__label">Reflection</span>
            <p className="wisdom-reflection__question">{quote.reflectionQuestion}</p>
          </div>
          {favoriteError && (
            <p className="mood-feedback mood-feedback--error" role="alert">
              {favoriteError}
            </p>
          )}
        </>
      ) : null}
    </Card>
  );
}
