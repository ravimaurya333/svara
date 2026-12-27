import { getGeminiClient, getGeminiModel } from "../config/gemini.js";

/**
 * Safe error class for Gemini integration failures.
 * Never exposes raw provider error payloads or API keys to end users.
 */
export class GeminiServiceError extends Error {
  constructor(message, { code = "GEMINI_PROVIDER_ERROR", statusCode = 502 } = {}) {
    super(message);
    this.name = "GeminiServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Maps internal/provider errors into safe, consistent GeminiServiceError instances.
 */
export function normalizeGeminiError(error) {
  if (error instanceof GeminiServiceError) {
    return error;
  }

  if (error?.code === "GEMINI_MISSING_API_KEY") {
    return new GeminiServiceError(
      "AI service is not configured. Missing GEMINI_API_KEY.",
      { code: "GEMINI_MISSING_API_KEY", statusCode: 500 }
    );
  }

  const status = error?.status ?? error?.statusCode ?? error?.response?.status;
  const rawMessage = String(error?.message || "").toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes("api key not valid") ||
    rawMessage.includes("api_key_invalid") ||
    rawMessage.includes("permission denied")
  ) {
    return new GeminiServiceError(
      "AI service authentication failed. Please verify server credentials.",
      { code: "GEMINI_INVALID_API_KEY", statusCode: 502 }
    );
  }

  if (
    status === 404 ||
    rawMessage.includes("model not found") ||
    rawMessage.includes("not supported for generatecontent")
  ) {
    return new GeminiServiceError(
      "The configured AI model is currently unavailable.",
      { code: "GEMINI_MODEL_UNAVAILABLE", statusCode: 503 }
    );
  }

  if (
    status === 429 ||
    rawMessage.includes("rate limit") ||
    rawMessage.includes("quota") ||
    rawMessage.includes("resource_exhausted")
  ) {
    return new GeminiServiceError(
      "The AI companion is temporarily busy. Please try again shortly.",
      { code: "GEMINI_RATE_LIMIT", statusCode: 429 }
    );
  }

  if (
    error?.code === "ENOTFOUND" ||
    error?.code === "ECONNREFUSED" ||
    error?.code === "ECONNRESET" ||
    error?.code === "ETIMEDOUT" ||
    rawMessage.includes("fetch failed") ||
    rawMessage.includes("network")
  ) {
    return new GeminiServiceError(
      "Unable to reach the AI service right now. Please try again.",
      { code: "GEMINI_NETWORK_ERROR", statusCode: 503 }
    );
  }

  return new GeminiServiceError(
    "The AI service encountered an unexpected issue. Please try again.",
    { code: "GEMINI_PROVIDER_ERROR", statusCode: 502 }
  );
}

/**
 * Streams a Gemini response as an async iterable without collecting the full text.
 * Independent of Express request/response objects.
 */
export async function streamGeminiResponse({
  contents,
  systemInstruction,
  signal,
} = {}) {
  try {
    const client = getGeminiClient();
    const model = getGeminiModel();

    const config = {};
    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }
    if (signal) {
      config.abortSignal = signal;
    }

    const params = {
      model,
      contents,
    };

    if (Object.keys(config).length > 0) {
      params.config = config;
    }

    const providerStream = await client.models.generateContentStream(params);

    async function* safeStream() {
      try {
        for await (const chunk of providerStream) {
          if (signal?.aborted) {
            return;
          }
          yield chunk;
        }
      } catch (error) {
        if (signal?.aborted) {
          return;
        }
        throw normalizeGeminiError(error);
      }
    }

    return safeStream();
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}
