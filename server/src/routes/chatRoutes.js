import { Router } from "express";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";
import { createChatRateLimiter } from "../middleware/chatRateLimit.js";
import { streamGeminiResponse, normalizeGeminiError } from "../services/geminiService.js";
import {
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_LENGTH,
  VALID_LANGUAGES,
  VALID_MODES,
  buildGeminiContents,
  buildSystemInstruction,
} from "../services/chatPromptService.js";
import { checkChatSafety } from "../services/chatSafetyService.js";

const DEFAULT_TIMEOUT_MS = 30_000;

function validateChatRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, message: "Request body must be a JSON object." };
  }

  const { message, mode, language, history = [] } = body;

  if (typeof message !== "string") {
    return { valid: false, message: "message must be a string." };
  }

  const trimmedMessage = message.trim();
  if (trimmedMessage.length === 0) {
    return { valid: false, message: "message cannot be empty." };
  }

  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      valid: false,
      message: `message must not exceed ${MAX_MESSAGE_LENGTH} characters.`,
    };
  }

  if (typeof mode !== "string" || !VALID_MODES.includes(mode)) {
    return {
      valid: false,
      message: `mode must be one of: ${VALID_MODES.join(", ")}.`,
    };
  }

  if (typeof language !== "string" || !VALID_LANGUAGES.includes(language)) {
    return {
      valid: false,
      message: `language must be one of: ${VALID_LANGUAGES.join(", ")}.`,
    };
  }

  if (!Array.isArray(history)) {
    return { valid: false, message: "history must be an array." };
  }

  const validatedHistory = [];
  for (const item of history) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { valid: false, message: "Each history item must be an object." };
    }

    if (item.role !== "user" && item.role !== "assistant") {
      return {
        valid: false,
        message: "History item role must be 'user' or 'assistant'.",
      };
    }

    if (typeof item.content !== "string") {
      return { valid: false, message: "History item content must be a string." };
    }

    const trimmedContent = item.content.trim();
    if (trimmedContent.length === 0 || trimmedContent.length > MAX_MESSAGE_LENGTH) {
      return {
        valid: false,
        message: `History item content must be between 1 and ${MAX_MESSAGE_LENGTH} characters.`,
      };
    }

    validatedHistory.push({
      role: item.role,
      content: trimmedContent,
    });
  }

  const boundedHistory = validatedHistory.slice(-MAX_HISTORY_MESSAGES);

  return {
    valid: true,
    data: {
      message: trimmedMessage,
      mode,
      language,
      history: boundedHistory,
    },
  };
}

function initSseHeaders(res) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }
}

function createSseWriter(res) {
  let finalized = false;

  function canWrite() {
    return !finalized && !res.writableEnded && !res.destroyed;
  }

  function sendChunk(text) {
    if (!canWrite() || !text) return;
    res.write(`data: ${JSON.stringify({ type: "chunk", text })}\n\n`);
  }

  function sendDone() {
    if (!canWrite()) return;
    finalized = true;
    res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
    res.end();
  }

  function sendError(message) {
    if (!canWrite()) return;
    finalized = true;
    res.write(`data: ${JSON.stringify({ type: "error", message })}\n\n`);
    res.end();
  }

  function closeSilently() {
    finalized = true;
    if (!res.writableEnded && !res.destroyed) {
      res.end();
    }
  }

  return {
    sendChunk,
    sendDone,
    sendError,
    closeSilently,
    isFinalized: () => finalized,
  };
}

export function createChatRouter({
  authMiddleware = verifyFirebaseToken,
  rateLimiter = createChatRateLimiter(),
  streamFn = streamGeminiResponse,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const router = Router();

  router.post("/", authMiddleware, rateLimiter, async (req, res) => {
    const validation = validateChatRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { message, mode, language, history } = validation.data;

    // Application-level safety screening (does not rely solely on system prompt)
    const safety = checkChatSafety(message, language);
    if (safety.triggered) {
      initSseHeaders(res);
      const sse = createSseWriter(res);
      sse.sendChunk(safety.responseText);
      sse.sendDone();
      return;
    }

    const systemInstruction = buildSystemInstruction({ mode, language });
    const contents = buildGeminiContents({ history, message });

    const abortController = new AbortController();
    let timedOut = false;
    let clientDisconnected = false;

    const timeoutId = setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, timeoutMs);

    initSseHeaders(res);
    const sse = createSseWriter(res);

    res.on("close", () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        abortController.abort();
      }
      clearTimeout(timeoutId);
    });

    try {
      const stream = await streamFn({
        contents,
        systemInstruction,
        signal: abortController.signal,
      });

      for await (const chunk of stream) {
        if (clientDisconnected || timedOut || sse.isFinalized()) {
          break;
        }
        const text = chunk?.text;
        if (typeof text === "string" && text.length > 0) {
          sse.sendChunk(text);
        }
      }

      clearTimeout(timeoutId);

      if (timedOut) {
        sse.sendError("The response took too long. Please try again.");
        return;
      }

      if (clientDisconnected) {
        sse.closeSilently();
        return;
      }

      sse.sendDone();
    } catch (error) {
      clearTimeout(timeoutId);

      if (clientDisconnected) {
        sse.closeSilently();
        return;
      }

      if (timedOut) {
        sse.sendError("The response took too long. Please try again.");
        return;
      }

      const safeError = normalizeGeminiError(error);
      console.error("POST /api/chat stream error:", safeError.code);
      sse.sendError(safeError.message);
    }
  });

  return router;
}

export default createChatRouter();
