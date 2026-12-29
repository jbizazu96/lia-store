import {getApp} from "@react-native-firebase/app";
import {initializeAppCheck} from "@react-native-firebase/app-check";
import {getAuth} from "@react-native-firebase/auth";
import {getFirestore} from "@react-native-firebase/firestore";
import {getFunctions, httpsCallable} from "@react-native-firebase/functions";

import {functionCall} from "@shared/config/functionGroups";

/*
 * LIA's database is named "default". Firebase's usual one is "(default)",
 * with brackets, and is a different database. Always import `db` from here.
 */
const FIRESTORE_DATABASE_ID = "default";

const app = getApp();

/*
 * App Check proves to Firebase that requests come from the real LIA app.
 * Development builds can't prove that, so they need a debug token from the
 * Firebase console, and do without App Check when there is none.
 */
const debugToken = __DEV__ ? process.env.EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN : undefined;
if (!__DEV__ || debugToken) {
  initializeAppCheck(app, {
    provider: {
      providerOptions: {
        android: {provider: __DEV__ ? "debug" : "playIntegrity", debugToken},
        apple: {provider: __DEV__ ? "debug" : "appAttestWithDeviceCheckFallback", debugToken},
      },
    },
    isTokenAutoRefreshEnabled: true,
  });
}

export const auth = getAuth(app);
export const db = getFirestore(app, FIRESTORE_DATABASE_ID);

const functions = getFunctions(app, "us-central1");

/* Call a LIA Cloud Function by its own name, also when it is published in a group. */
export async function callFunction<Result>(name: string, data: unknown = {}): Promise<Result> {
  const call = functionCall(name, data);
  const result = await httpsCallable<unknown, Result>(functions, call.name)(call.data);
  return result.data;
}

export function errorCode(error: unknown): string {
  const code = (error as {code?: unknown} | null)?.code;
  return typeof code === "string" ? code : "";
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}
