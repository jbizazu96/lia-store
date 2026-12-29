import {randomUUID} from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import {PermissionsAndroid, Platform} from "react-native";
import {
  AuthorizationStatus,
  getMessaging,
  getToken,
  hasPermission,
  requestPermission,
} from "@react-native-firebase/messaging";
import {callFunction} from "@/lib/firebase";

const DEVICE_ID_KEY = "lia.notification-device-id";
/* Set when the customer turns notifications off in LIA, not in the phone's settings. */
const TURNED_OFF_KEY = "lia.notifications-off";

/* One ID per installation, so a new push token replaces the old one. */
async function deviceId(): Promise<string> {
  const saved = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (saved) return saved;
  const created = randomUUID();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
  return created;
}

async function askPermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    if (Number(Platform.Version) < 33) return true;
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  return isAllowed(await requestPermission(getMessaging()));
}

function isAllowed(status: number): boolean {
  return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
}

/* Whether this phone gets LIA's notifications. */
export async function isPushOn(): Promise<boolean> {
  return isAllowed(await hasPermission(getMessaging())) &&
    await SecureStore.getItemAsync(TURNED_OFF_KEY) === null;
}

/* Asks for permission if needed. False when the phone doesn't allow it. */
export async function enablePush(): Promise<boolean> {
  if (!await askPermission()) return false;
  try {
    await registerPush();
  } catch (error) {
    /* Allowed by the phone but not connected to LIA, so the switch must stay off. */
    await SecureStore.setItemAsync(TURNED_OFF_KEY, "yes");
    throw error;
  }
  await SecureStore.deleteItemAsync(TURNED_OFF_KEY);
  return true;
}

export async function turnOffPush(): Promise<void> {
  await deactivatePush();
  await SecureStore.setItemAsync(TURNED_OFF_KEY, "yes");
}

/* Connects this phone to the signed-in customer. */
export async function registerPush(): Promise<void> {
  await callFunction("registerNotificationDevice", {
    deviceId: await deviceId(),
    token: await getToken(getMessaging()),
    platform: Platform.OS,
    userAgent: `LIA customer app (${Platform.OS} ${Platform.Version})`,
  });
}

export async function sendTestPush(): Promise<void> {
  await callFunction("sendTestNotification", {deviceId: await deviceId()});
}

export async function deactivatePush(): Promise<void> {
  await callFunction("deactivateNotificationDevice", {deviceId: await deviceId()});
}
