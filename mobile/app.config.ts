import {
  type ConfigPlugin,
  withAndroidManifest,
  withAppBuildGradle,
  withAppDelegate,
} from "expo/config-plugins";
import type {ExpoConfig} from "expo/config";

/*
 * Firebase and expo-notifications both set the Android notification color,
 * which stops the build. Keep ours. Listed first in `plugins` on purpose:
 * Expo runs these edits in reverse, so this one sees the finished file.
 */
const withLiaNotificationColor: ConfigPlugin = (config) =>
  withAndroidManifest(config, (result) => {
    const {manifest} = result.modResults;
    manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    for (const item of manifest.application?.[0]?.["meta-data"] ?? []) {
      if (item.$["android:name"] === "com.google.firebase.messaging.default_notification_color") {
        (item.$ as Record<string, string>)["tools:replace"] = "android:resource";
      }
    }
    return result;
  });

/* Replace text in a generated file, and stop the build if it isn't there. */
function replaceOnce(contents: string, find: string, replacement: string): string {
  if (contents.includes(replacement)) return contents;
  if (!contents.includes(find)) throw new Error(`app.config.ts: "${find}" not found in generated code.`);
  return contents.replace(find, () => replacement);
}

/*
 * Starts Firebase on iPhone. React Native Firebase v26 looks for code that
 * Expo 58 moved to SceneDelegate, finds nothing and skips this silently.
 * App Check has to be there before Firebase starts.
 */
const withFirebaseStart: ConfigPlugin = (config) =>
  withAppDelegate(config, (result) => {
    const start = "    let delegate = ReactNativeDelegate()";
    result.modResults.contents = replaceOnce(
      result.modResults.contents,
      start,
      `    RNFBAppCheckModule.sharedInstance()\n    FirebaseApp.configure()\n${start}`,
    );
    return result;
  });

/*
 * Signs Android development builds with this computer's own key. Expo's
 * default key is public, so it must not be trusted for Google sign-in.
 */
const withOwnDebugKey: ConfigPlugin = (config) =>
  withAppBuildGradle(config, (result) => {
    result.modResults.contents = replaceOnce(
      result.modResults.contents,
      "storeFile file('debug.keystore')",
      "storeFile file(\"${System.getProperty('user.home')}/.android/debug.keystore\")",
    );
    return result;
  });

/* The app's font, in the weights `fontWeight` can ask for. */
const FIGTREE = [
  {weight: 400, file: "400Regular"},
  {weight: 500, file: "500Medium"},
  {weight: 600, file: "600SemiBold"},
  {weight: 700, file: "700Bold"},
  {weight: 800, file: "800ExtraBold"},
].map(({weight, file}) => ({
  weight,
  path: `./node_modules/@expo-google-fonts/figtree/${file}/Figtree_${file}.ttf`,
}));

const config: ExpoConfig = {
  name: "LIA",
  slug: "lia-customer",
  scheme: "lia",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  /* The LIA design is light only, like the website. */
  userInterfaceStyle: "light",
  ios: {
    bundleIdentifier: "com.liamarketplace.customer",
    supportsTablet: false,
    usesAppleSignIn: true,
    googleServicesFile: "./firebase/GoogleService-Info.plist",
    entitlements: {
      "aps-environment": "development",
      /* Lets App Check prove to Firebase that this is the real LIA app. */
      "com.apple.developer.devicecheck.appattest-environment": "production",
    },
    infoPlist: {
      UIBackgroundModes: ["remote-notification"],
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: "com.liamarketplace.customer",
    googleServicesFile: "./firebase/google-services.json",
    permissions: ["android.permission.POST_NOTIFICATIONS"],
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-foreground.png",
      backgroundImage: "./assets/adaptive-background.png",
    },
  },
  plugins: [
    withLiaNotificationColor as unknown as string,
    withFirebaseStart as unknown as string,
    withOwnDebugKey as unknown as string,
    "expo-router",
    "expo-secure-store",
    "expo-image",
    ["expo-font", {
      ios: {fonts: FIGTREE.map(({path}) => path)},
      android: {fonts: [{fontFamily: "Figtree", fontDefinitions: FIGTREE}]},
    }],
    ["expo-splash-screen", {
      image: "./assets/logo.png",
      imageWidth: 180,
      backgroundColor: "#ffffff",
    }],
    /*
     * React Native Firebase stays on v26 and CocoaPods. v27 needs Firebase
     * iOS 13, which conflicts with Google Sign-In. See mobile/README.md.
     */
    ["@react-native-firebase/app", {ios: {disableSPM: true}}],
    "@react-native-firebase/app-check",
    "@react-native-firebase/auth",
    "@react-native-firebase/crashlytics",
    "@react-native-firebase/messaging",
    "expo-apple-authentication",
    ["@react-native-google-signin/google-signin", {
      iosUrlScheme: "com.googleusercontent.apps.262212004282-rjnfbjhnuvl5qc4f1nl925a3t7si604n",
    }],
    ["expo-image-picker", {
      cameraPermission: "LIA uses the camera to add a photo to your profile or a refund request.",
      photosPermission: "LIA uses your photos to add one to your profile or a refund request.",
      microphonePermission: false,
    }],
    /*
     * Used only to give Firebase its Android notification icon. Its native
     * code is left out in package.json, because it competes with Firebase
     * for notification taps.
     */
    ["expo-notifications", {icon: "./assets/notification-icon.png", color: "#ea580c"}],
    "@maplibre/maplibre-react-native",
    ["@stripe/stripe-react-native", {merchantIdentifier: [], enableGooglePay: false}],
    /* Stripe's iOS SDK only installs with dynamic frameworks. */
    ["expo-build-properties", {ios: {useFrameworks: "dynamic"}}],
  ],
  experiments: {typedRoutes: true},
};

export default config;
