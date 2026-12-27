import { GoogleGenAI } from "@google/genai";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

let geminiClient = null;
let cachedApiKey = null;

/**
 * Returns the configured Gemini model ID from process.env.GEMINI_MODEL.
 */
export function getGeminiModel() {
  const model = process.env.GEMINI_MODEL?.trim();
  return model || DEFAULT_GEMINI_MODEL;
}

/**
 * Lazily initializes and reuses a single GoogleGenAI client instance.
 * Does not make any network requests during server startup.
 */
export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    const error = new Error(
      "Missing GEMINI_API_KEY environment variable. Add it to server/.env before calling Gemini."
    );
    error.code = "GEMINI_MISSING_API_KEY";
    error.statusCode = 500;
    throw error;
  }

  if (geminiClient && cachedApiKey === apiKey) {
    return geminiClient;
  }

  geminiClient = new GoogleGenAI({ apiKey });
  cachedApiKey = apiKey;
  return geminiClient;
}
