import { connectDB } from "../config/db.js";

/**
 * Ensures MongoDB is connected before database-dependent handlers execute.
 * Reuses the cached Mongoose connection from src/config/db.js.
 */
export async function ensureDatabase(req, res, next) {
  try {
    await connectDB();
    return next();
  } catch (error) {
    console.error("Database connection error:", error?.name || "DB_CONNECT_ERROR");
    return res.status(503).json({
      success: false,
      message: "Database service is temporarily unavailable.",
    });
  }
}
