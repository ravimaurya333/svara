import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const REQUIRED_FIREBASE_ENV = {
  apiKey: "VITE_FIREBASE_API_KEY",
  authDomain: "VITE_FIREBASE_AUTH_DOMAIN",
  projectId: "VITE_FIREBASE_PROJECT_ID",
  storageBucket: "VITE_FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "VITE_FIREBASE_MESSAGING_SENDER_ID",
  appId: "VITE_FIREBASE_APP_ID",
};

function getFirebaseConfig() {
  const missing = [];
  const config = {};

  for (const [key, envName] of Object.entries(REQUIRED_FIREBASE_ENV)) {
    const value = import.meta.env[envName];
    if (typeof value !== "string" || value.trim() === "") {
      missing.push(envName);
    } else {
      config[key] = value.trim();
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required Firebase environment variable(s): ${missing.join(", ")}. ` +
        "Copy client/.env.example to client/.env and populate these values from your Firebase project settings."
    );
  }

  return config;
}

const app = getApps().length > 0 ? getApp() : initializeApp(getFirebaseConfig());
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { app, auth, googleProvider };
