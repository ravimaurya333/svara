import mongoose from "mongoose";

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

// Cache the connection across serverless invocations (e.g., Vercel)
const globalCache = globalThis.__svaraMongoose || {
  conn: null,
  promise: null,
};
globalThis.__svaraMongoose = globalCache;

/**
 * Connect to MongoDB Atlas using MONGODB_URI.
 * Reuses an active or in-flight connection when available.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.trim() === "") {
    throw new Error(
      "Missing MONGODB_URI environment variable. Add it to server/.env before starting the server."
    );
  }

  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri.trim(), {
        serverSelectionTimeoutMS: 10000,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((error) => {
        globalCache.promise = null;
        throw error;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

/**
 * Return a safe, non-sensitive summary of the current Mongoose connection state.
 */
export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  const status = READY_STATE_LABELS[readyState] || "unknown";

  return {
    connected: readyState === 1,
    status,
  };
}
