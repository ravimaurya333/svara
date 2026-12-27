const DEFAULT_ALLOWED_ORIGINS = ["http://localhost:5173"];

function normalizeOrigin(origin) {
  return origin.trim().replace(/\/+$/, "");
}

export function getAllowedOrigins() {
  const configured = process.env.ALLOWED_ORIGINS;
  if (!configured || configured.trim() === "") {
    if (process.env.NODE_ENV === "production") {
      return [];
    }
    return DEFAULT_ALLOWED_ORIGINS;
  }

  return configured
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

export function createCorsOptions() {
  return {
    origin(requestOrigin, callback) {
      // Allow non-browser clients (curl, server-to-server, health checks)
      if (!requestOrigin) {
        return callback(null, true);
      }

      const allowedOrigins = getAllowedOrigins();
      const normalizedRequestOrigin = normalizeOrigin(requestOrigin);

      if (allowedOrigins.includes(normalizedRequestOrigin)) {
        return callback(null, true);
      }

      // Reject unknown browser origins by omitting CORS headers
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };
}
