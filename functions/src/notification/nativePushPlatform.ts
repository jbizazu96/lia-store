/*
 * Native apps need a visible title and body in the push itself. Browsers must
 * not get one, because the service worker shows the message from its data.
 *
 * "ios" and "android" are the Expo app. "capacitor" is the old app; remove it
 * together with Capacitor.
 */
const NATIVE_PUSH_PLATFORMS = new Set(["ios", "android", "capacitor"]);

export function isNativePushPlatform(platform: unknown): boolean {
  return typeof platform === "string" && NATIVE_PUSH_PLATFORMS.has(platform);
}
