import fs from "node:fs";
import path from "node:path";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function loadServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim() !== "") {
    try {
      return JSON.parse(rawJson);
    } catch {
      throw new Error("Invalid FIREBASE_SERVICE_ACCOUNT_JSON environment variable.");
    }
  }

  const configuredPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!configuredPath || configuredPath.trim() === "") {
    throw new Error(
      "Missing FIREBASE_SERVICE_ACCOUNT_PATH environment variable. Set it in server/.env."
    );
  }

  const resolvedPath = path.resolve(process.cwd(), configuredPath.trim());
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(
      `Firebase service account file not found at ${configuredPath}. Place it in server/credentials/.`
    );
  }

  try {
    const fileContent = fs.readFileSync(resolvedPath, "utf8");
    return JSON.parse(fileContent);
  } catch {
    throw new Error("Unable to parse Firebase service account JSON file.");
  }
}

export function getFirebaseAdmin() {
  if (getApps().length > 0) {
    return getApp();
  }

  const serviceAccount = loadServiceAccount();
  return initializeApp({
    credential: cert(serviceAccount),
  });
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseAdmin());
}
