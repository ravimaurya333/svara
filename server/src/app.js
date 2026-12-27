import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDB, getDatabaseStatus } from "./config/db.js";
import { createCorsOptions } from "./config/cors.js";
import { ensureDatabase } from "./middleware/ensureDatabase.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import moodRoutes from "./routes/moodRoutes.js";
import quoteRoutes from "./routes/quoteRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

const app = express();

// Security headers (API-only backend: omit restrictive CSP)
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

// Middleware
app.use(cors(createCorsOptions()));
app.use(express.json({ limit: "100kb" }));

// Health check API (reports real database status; attempts cached connect on serverless cold start)
app.get("/api/health", async (req, res) => {
  try {
    if (!getDatabaseStatus().connected) {
      await connectDB();
    }
  } catch {
    // Reported safely below via getDatabaseStatus() without exposing internals
  }

  const database = getDatabaseStatus();
  const statusCode = database.connected ? 200 : 503;

  return res.status(statusCode).json({
    success: database.connected,
    message: database.connected
      ? "SVARA API is running!"
      : "SVARA API is running, but the database is not connected.",
    database,
  });
});

// Authentication routes (no MongoDB required)
app.use("/api/auth", authRoutes);

// Database-backed routes
app.use("/api/users", ensureDatabase, userRoutes);
app.use("/api/moods", ensureDatabase, moodRoutes);
app.use(
  "/api/quotes",
  (req, res, next) => (req.path === "/today" ? next() : ensureDatabase(req, res, next)),
  quoteRoutes
);

// AI Companion chat route (SSE streaming; no MongoDB required)
app.use("/api/chat", chatRoutes);

// JSON 404 handler
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

// Centralized Express 5 error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && err?.status === 400)) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body.",
    });
  }

  if (err?.type === "entity.too.large" || err?.status === 413) {
    return res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
  }

  console.error("Unhandled server error:", err?.code || err?.name || "INTERNAL_ERROR");
  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

export default app;
