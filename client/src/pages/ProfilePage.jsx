import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, LogOut, Pencil, X } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { fetchUserProfile, updateUserProfile } from "../services/api";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import "./ProfilePage.css";

const MAX_DISPLAY_NAME_LENGTH = 80;

function getInitials(name, email) {
  const source = (name || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const emailName = (email || "").split("@")[0];
  return (emailName.slice(0, 2) || "SV").toUpperCase();
}

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getProviderLabel(firebaseUser) {
  const providerId = firebaseUser?.providerData?.[0]?.providerId;
  if (providerId === "google.com") return "Google";
  if (providerId === "password") return "Email & Password";
  return "Firebase Auth";
}

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      setLoadError("");

      try {
        const data = await fetchUserProfile();
        if (!isCancelled) {
          setProfile(data.user || null);
        }
      } catch (err) {
        if (!isCancelled) {
          setLoadError(err.message || "Unable to load your profile details right now.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      isCancelled = true;
    };
  }, []);

  const displayName = profile?.displayName || user?.displayName || "SVARA Member";
  const email = profile?.email || user?.email || "Not available";
  const photoURL = !avatarFailed ? profile?.photoURL || user?.photoURL : null;
  const initials = getInitials(profile?.displayName || user?.displayName, email);

  function handleStartEdit() {
    setDraftName(profile?.displayName || user?.displayName || "");
    setValidationError("");
    setFeedback({ type: "", text: "" });
    setIsEditing(true);
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setDraftName("");
    setValidationError("");
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    if (isSaving) return;

    const trimmed = draftName.trim();
    if (trimmed.length === 0) {
      setValidationError("Display name cannot be empty.");
      return;
    }

    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      setValidationError(`Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`);
      return;
    }

    setValidationError("");
    setFeedback({ type: "", text: "" });
    setIsSaving(true);

    try {
      const data = await updateUserProfile(trimmed);
      setProfile(data.user || null);
      setIsEditing(false);
      setFeedback({ type: "success", text: "Your display name has been updated." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Unable to update your display name. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="profile-page">
      <Card className="profile-card animate-fade-up">
        <div className="profile-header">
          {photoURL ? (
            <img
              src={photoURL}
              alt={`${displayName}'s avatar`}
              className="profile-avatar"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <div className="profile-avatar profile-avatar--fallback" aria-hidden="true">
              {initials}
            </div>
          )}

          <div className="profile-identity">
            <div className="profile-name-row">
              <h1 className="profile-name">{isLoading ? "Loading profile..." : displayName}</h1>
              <Badge tone="sage">Signed in</Badge>
            </div>
            <p className="profile-email">{email}</p>
          </div>
        </div>

        {loadError && (
          <p className="profile-feedback profile-feedback--error" role="alert">
            {loadError}
          </p>
        )}

        {feedback.text && (
          <p
            className={`profile-feedback ${
              feedback.type === "error"
                ? "profile-feedback--error"
                : "profile-feedback--success"
            }`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.text}
          </p>
        )}

        {isEditing ? (
          <form className="profile-edit-form" onSubmit={handleSaveEdit} noValidate>
            <label htmlFor="profile-display-name" className="profile-edit-form__label">
              Display name
            </label>
            <input
              id="profile-display-name"
              type="text"
              className="profile-edit-form__input"
              value={draftName}
              onChange={(e) => {
                setDraftName(e.target.value);
                if (validationError) setValidationError("");
              }}
              maxLength={MAX_DISPLAY_NAME_LENGTH}
              placeholder="Enter your display name"
              disabled={isSaving}
              autoFocus
            />
            <div className="profile-edit-form__meta">
              <span className="profile-edit-form__error" role="alert">
                {validationError}
              </span>
              <span>
                {draftName.trim().length}/{MAX_DISPLAY_NAME_LENGTH}
              </span>
            </div>

            <div className="profile-edit-form__actions">
              <button type="submit" className="btn-primary" disabled={isSaving}>
                <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{isSaving ? "Saving..." : "Save"}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCancelEdit}
                disabled={isSaving}
              >
                <X size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          </form>
        ) : null}

        <dl className="profile-details">
          <div className="profile-detail">
            <dt className="profile-detail__label">Sign-in method</dt>
            <dd className="profile-detail__value">{getProviderLabel(user)}</dd>
          </div>

          <div className="profile-detail">
            <dt className="profile-detail__label">Email status</dt>
            <dd className="profile-detail__value">
              {user?.emailVerified ? "Verified" : "Unverified"}
            </dd>
          </div>

          <div className="profile-detail">
            <dt className="profile-detail__label">Member since</dt>
            <dd className="profile-detail__value">{formatDate(profile?.createdAt)}</dd>
          </div>

          <div className="profile-detail">
            <dt className="profile-detail__label">Last updated</dt>
            <dd className="profile-detail__value">{formatDate(profile?.updatedAt)}</dd>
          </div>
        </dl>

        <div className="profile-actions">
          <div className="profile-actions__left">
            <Link to="/" className="btn-secondary">
              <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>

            {!isEditing && (
              <button
                type="button"
                className="btn-primary"
                onClick={handleStartEdit}
                disabled={isLoading || Boolean(loadError)}
              >
                <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </Card>
    </div>
  );
}
