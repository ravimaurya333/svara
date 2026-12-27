const AUTH_ERROR_MESSAGES = {
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/user-disabled": "This account has been disabled. Please contact support.",
  "auth/user-not-found": "No account found with this email address.",
  "auth/wrong-password": "Incorrect password. Please try again.",
  "auth/invalid-credential": "Invalid email or password. Please check your credentials.",
  "auth/email-already-in-use": "An account with this email already exists.",
  "auth/weak-password": "Password should be at least 6 characters long.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Please check your connection and try again.",
  "auth/popup-closed-by-user": "Google sign-in was cancelled before completing.",
  "auth/popup-blocked": "Pop-up was blocked by your browser. Please allow pop-ups and try again.",
  "auth/cancelled-popup-request": "Sign-in request was cancelled. Please try again.",
};

export function getAuthErrorMessage(error) {
  if (!error) return "An unexpected error occurred.";
  if (error.code && AUTH_ERROR_MESSAGES[error.code]) {
    return AUTH_ERROR_MESSAGES[error.code];
  }
  return error.message || "Authentication failed. Please try again.";
}
