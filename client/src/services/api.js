import { auth } from "./firebase";
import { createSseParser } from "../features/companion/sseParser";

function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === "string" && configured.trim() !== "") {
    return configured.trim().replace(/\/+$/, "");
  }

  if (import.meta.env.DEV) {
    return "http://localhost:5000/api";
  }

  throw new Error(
    "Missing VITE_API_BASE_URL environment variable. Configure it in your production deployment settings."
  );
}

const API_BASE_URL = resolveApiBaseUrl();

async function buildAuthHeaders(extraHeaders = {}, hasJsonBody = false) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    const error = new Error("Your session has expired. Please sign in again.");
    error.status = 401;
    throw error;
  }

  const token = await currentUser.getIdToken();
  const headers = new Headers(extraHeaders);
  headers.set("Authorization", `Bearer ${token}`);

  if (hasJsonBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return headers;
}

export async function checkApiHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error("Unable to connect to SVARA API");
  }

  return response.json();
}

export async function authenticatedFetch(path, options = {}) {
  const headers = await buildAuthHeaders(options.headers, Boolean(options.body));

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    const error = new Error("Authentication failed or session expired.");
    error.status = 401;
    throw error;
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.message || "API request failed.");
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export async function fetchCurrentUser() {
  return authenticatedFetch("/auth/me");
}

export async function fetchUserProfile() {
  return authenticatedFetch("/users/me");
}

export async function updateUserProfile(displayName) {
  return authenticatedFetch("/users/me", {
    method: "PUT",
    body: JSON.stringify({ displayName }),
  });
}

export async function deleteUserProfile() {
  return authenticatedFetch("/users/me", {
    method: "DELETE",
  });
}

export async function saveMood(mood, dateKey) {
  return authenticatedFetch("/moods", {
    method: "POST",
    body: JSON.stringify({ mood, dateKey }),
  });
}

export async function fetchMoodHistory(options = {}) {
  const params = new URLSearchParams();
  if (options.startDate) params.set("startDate", options.startDate);
  if (options.endDate) params.set("endDate", options.endDate);

  const query = params.toString();
  return authenticatedFetch(query ? `/moods?${query}` : "/moods");
}

export async function fetchMoodByDate(dateKey) {
  return authenticatedFetch(`/moods/${encodeURIComponent(dateKey)}`);
}

export async function fetchTodaysQuote() {
  const response = await fetch(`${API_BASE_URL}/quotes/today`);

  if (!response.ok) {
    throw new Error("Unable to load today's wisdom.");
  }

  return response.json();
}

export async function fetchFavoriteQuotes() {
  return authenticatedFetch("/quotes/favorites");
}

export async function addFavoriteQuote(quoteId) {
  return authenticatedFetch(`/quotes/${encodeURIComponent(quoteId)}/favorite`, {
    method: "POST",
  });
}

export async function removeFavoriteQuote(quoteId) {
  return authenticatedFetch(`/quotes/${encodeURIComponent(quoteId)}/favorite`, {
    method: "DELETE",
  });
}

export async function streamCompanionChat({
  message,
  mode,
  language,
  history,
  signal,
  onChunk,
  onDone,
}) {
  const headers = await buildAuthHeaders({ Accept: "text/event-stream" }, true);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({ message, mode, language, history }),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
    const networkError = new Error(
      "Unable to reach SVARA right now. Please check your connection and try again."
    );
    networkError.code = "NETWORK_ERROR";
    throw networkError;
  }

  if (response.status === 401) {
    const error = new Error("Your session has expired. Please sign in again to continue.");
    error.status = 401;
    throw error;
  }

  if (response.status === 429) {
    const error = new Error(
      "You've sent quite a few messages in a row. Please pause for a moment and try again."
    );
    error.status = 429;
    throw error;
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(
      payload?.message || "Something went wrong while connecting to your companion."
    );
    error.status = response.status;
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  if (!response.body || !contentType.includes("text/event-stream")) {
    throw new Error("Received an unexpected response format. Please try again.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let receivedDone = false;
  let streamError = null;

  const parser = createSseParser((event) => {
    if (!event || typeof event !== "object") return;

    if (event.type === "chunk" && typeof event.text === "string") {
      onChunk?.(event.text);
      return;
    }

    if (event.type === "done") {
      receivedDone = true;
      onDone?.();
      return;
    }

    if (event.type === "error") {
      streamError = new Error(
        event.message || "The companion ran into an issue. Please try again."
      );
    }
  });

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true }));
      if (streamError) {
        await reader.cancel().catch(() => {});
        throw streamError;
      }
    }

    parser.push(decoder.decode());
    parser.flush();

    if (streamError) {
      throw streamError;
    }

    if (!receivedDone) {
      throw new Error("The response was interrupted before finishing. Please try again.");
    }
  } finally {
    reader.releaseLock();
  }
}
