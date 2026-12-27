/**
 * Logs database errors safely without leaking raw error messages,
 * cluster hostnames, or user data in production logs.
 */
export function logSafeError(context, error) {
  if (process.env.NODE_ENV === "production") {
    const safeIdentifier = error?.code || error?.name || "DB_ERROR";
    console.error(`${context}:`, safeIdentifier);
    return;
  }

  console.error(`${context}:`, error?.code || error?.name || "DB_ERROR", error?.message || "");
}
