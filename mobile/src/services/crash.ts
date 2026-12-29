import {getCrashlytics, recordError, setUserId} from "@react-native-firebase/crashlytics";

/*
 * Crash reports go to Firebase Crashlytics, from release builds only (see
 * firebase.json). Crashes are caught without any code; this adds the rest.
 */
export function setCrashUser(uid: string): void {
  void setUserId(getCrashlytics(), uid).catch(() => undefined);
}

export function reportError(error: Error): void {
  recordError(getCrashlytics(), error);
}
