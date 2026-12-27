/**
 * Incremental Server-Sent Events (SSE) parser for fetch ReadableStream chunks.
 * Handles partial chunks split across reads, multiple events in one read,
 * LF/CRLF delimiters, and a final buffered event on flush().
 */
export function createSseParser(onEvent) {
  let buffer = "";

  function emitBlock(rawBlock) {
    const lines = rawBlock.split(/\r?\n/);
    const dataLines = [];

    for (const line of lines) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) return;

    const payloadText = dataLines.join("\n").trim();
    if (!payloadText) return;

    try {
      const parsed = JSON.parse(payloadText);
      onEvent(parsed);
    } catch {
      onEvent({ type: "error", message: "Received an invalid response from the server." });
    }
  }

  return {
    push(chunk) {
      if (!chunk) return;
      buffer += chunk;

      let match;
      while ((match = /\r?\n\r?\n/.exec(buffer)) !== null) {
        const block = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        emitBlock(block);
      }
    },

    flush() {
      const remaining = buffer.trim();
      buffer = "";
      if (remaining) {
        emitBlock(remaining);
      }
    },
  };
}
