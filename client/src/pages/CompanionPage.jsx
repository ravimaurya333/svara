import { useEffect, useRef, useState } from "react";
import { RotateCcw, Send, Sparkles } from "lucide-react";
import { Card } from "../components/ui/Card";
import { streamCompanionChat } from "../services/api";
import "./CompanionPage.css";

const MAX_HISTORY_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 2000;

const CONVERSATION_STARTERS = [
  "I just want someone to listen.",
  "I'm feeling overwhelmed.",
  "I want some guidance.",
  "I want to clear my mind.",
];

const MODE_OPTIONS = [
  { id: "listen", label: "Listen" },
  { id: "guidance", label: "Guidance" },
];

const LANGUAGE_OPTIONS = [
  { id: "auto", label: "Automatic" },
  { id: "en", label: "English" },
  { id: "hi", label: "Hindi" },
];

function createMessageId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CompanionPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("listen");
  const [language, setLanguage] = useState("auto");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorState, setErrorState] = useState(null); // { message, retryTarget }

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, isStreaming]);

  function abortActiveRequest() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }

  function handleNewConversation() {
    abortActiveRequest();
    setMessages([]);
    setInput("");
    setErrorState(null);
    setIsStreaming(false);
    textareaRef.current?.focus();
  }

  async function runChatRequest({ promptText, priorHistory, assistantId, retryUserMessageId }) {
    abortActiveRequest();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsStreaming(true);
    setErrorState(null);

    try {
      await streamCompanionChat({
        message: promptText,
        mode,
        language,
        history: priorHistory.slice(-MAX_HISTORY_MESSAGES),
        signal: controller.signal,
        onChunk: (chunkText) => {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantId
                ? { ...item, content: item.content + chunkText }
                : item
            )
          );
        },
        onDone: () => {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantId ? { ...item, streaming: false } : item
            )
          );
        },
      });
    } catch (error) {
      if (error?.name === "AbortError") {
        return;
      }

      setMessages((prev) =>
        prev.filter((item) => !(item.id === assistantId && item.content.length === 0))
      );

      setErrorState({
        message:
          error?.message || "Something went wrong while reaching your companion. Please try again.",
        retryTarget: {
          promptText,
          priorHistory,
          retryUserMessageId,
        },
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    }
  }

  async function handleSendMessage(rawText) {
    if (isStreaming) return;

    const trimmed = String(rawText).trim();
    if (!trimmed) return;

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setErrorState({
        message: `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.`,
        retryTarget: null,
      });
      return;
    }

    const priorHistory = messages
      .filter((item) => !item.streaming && item.content.trim().length > 0)
      .slice(-MAX_HISTORY_MESSAGES)
      .map(({ role, content }) => ({ role, content }));

    const userMsg = {
      id: createMessageId("user"),
      role: "user",
      content: trimmed,
    };

    const assistantMsg = {
      id: createMessageId("assistant"),
      role: "assistant",
      content: "",
      streaming: true,
    };

    setInput("");
    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    await runChatRequest({
      promptText: trimmed,
      priorHistory,
      assistantId: assistantMsg.id,
      retryUserMessageId: userMsg.id,
    });
  }

  async function handleRetry() {
    if (isStreaming || !errorState?.retryTarget) return;

    const { promptText, priorHistory, retryUserMessageId } = errorState.retryTarget;
    const assistantMsg = {
      id: createMessageId("assistant"),
      role: "assistant",
      content: "",
      streaming: true,
    };

    setMessages((prev) => [...prev, assistantMsg]);

    await runChatRequest({
      promptText,
      priorHistory,
      assistantId: assistantMsg.id,
      retryUserMessageId,
    });
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    handleSendMessage(input);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage(input);
    }
  }

  const hasMessages = messages.length > 0;

  return (
    <div className={`companion-page companion-page--${mode}`}>
      <Card className="companion-toolbar">
        <div className="companion-toolbar__left">
          <div className="companion-mode-group" role="group" aria-label="Conversation mode">
            {MODE_OPTIONS.map((option) => {
              const isSelected = mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`companion-mode-btn companion-mode-btn--${option.id} ${
                    isSelected ? "companion-mode-btn--active" : ""
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => setMode(option.id)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="companion-lang-wrap">
            <label htmlFor="companion-language" className="sr-only">
              Response language
            </label>
            <select
              id="companion-language"
              className="companion-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          className="btn-secondary companion-new-btn"
          onClick={handleNewConversation}
          disabled={!hasMessages && !isStreaming && !errorState}
        >
          <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>New Conversation</span>
        </button>
      </Card>

      <Card className="companion-shell animate-fade-up">
        {!hasMessages ? (
          <div className="companion-welcome">
            <span className="companion-welcome__icon" aria-hidden="true">
              <Sparkles size={26} strokeWidth={1.6} />
            </span>
            <h1 className="companion-welcome__title">
              It&apos;s okay to pause. I&apos;m here to listen.
            </h1>
            <p className="companion-welcome__subtitle">
              Share what&apos;s on your mind. We can take it one step at a time.
            </p>

            <div className="companion-starters" role="group" aria-label="Conversation starters">
              {CONVERSATION_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  className="companion-starter-btn"
                  onClick={() => handleSendMessage(starter)}
                  disabled={isStreaming}
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="companion-messages" role="log" aria-live="polite" aria-label="Chat messages">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const isWaiting = !isUser && msg.streaming && msg.content.length === 0;

              return (
                <div
                  key={msg.id}
                  className={`chat-row ${isUser ? "chat-row--user" : "chat-row--assistant"}`}
                >
                  <div
                    className={`chat-bubble ${
                      isUser ? "chat-bubble--user" : "chat-bubble--assistant"
                    }`}
                  >
                    {isWaiting ? (
                      <div className="typing-indicator" aria-label="Companion is responding">
                        <span className="typing-indicator__dot" />
                        <span className="typing-indicator__dot" />
                        <span className="typing-indicator__dot" />
                      </div>
                    ) : (
                      <p className="chat-bubble__text">{msg.content}</p>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}

        {errorState && (
          <div className="companion-error" role="alert">
            <p className="companion-error__text">{errorState.message}</p>
            {errorState.retryTarget && (
              <button
                type="button"
                className="btn-secondary companion-error__retry"
                onClick={handleRetry}
                disabled={isStreaming}
              >
                <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        <form className="companion-composer" onSubmit={handleFormSubmit}>
          <label htmlFor="companion-input" className="sr-only">
            Message your companion
          </label>
          <textarea
            ref={textareaRef}
            id="companion-input"
            className="companion-input"
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={
              mode === "listen"
                ? "Share what's on your mind..."
                : "Tell me what you'd like guidance with..."
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
          />
          <button
            type="submit"
            className="companion-send-btn"
            disabled={isStreaming || input.trim().length === 0}
            aria-label="Send message"
          >
            <Send size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </form>
      </Card>
    </div>
  );
}
