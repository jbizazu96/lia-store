import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import {
  AppleAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type AuthCredential,
  type AuthProvider,
} from "@react-native-firebase/auth";
import * as AppleAuthentication from "expo-apple-authentication";
import {CryptoDigestAlgorithm, digestStringAsync, randomUUID} from "expo-crypto";
import {Platform} from "react-native";
import {auth, errorCode} from "@/lib/firebase";
import {AccountError, isVerified, toAccountError} from "@/services/account";

/* Public IDs from the Firebase project, not secrets. */
GoogleSignin.configure({
  webClientId: "262212004282-8l9n2ffa8363dj7bfl64l5fllrirk4r7.apps.googleusercontent.com",
  iosClientId: "262212004282-rjnfbjhnuvl5qc4f1nl925a3t7si604n.apps.googleusercontent.com",
});

/* Asks which Google account to use. Null when the customer closes the window. */
export async function getGoogleCredential(): Promise<AuthCredential | null> {
  try {
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    if (!response.data.idToken) throw new Error("Google returned no identity token.");
    return GoogleAuthProvider.credential(response.data.idToken);
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) return null;
    if (isErrorWithCode(error) && error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new AccountError("Google sign-in needs an up-to-date Google Play services.");
    }
    throw error;
  } finally {
    /* Forget Google's choice, so the next sign-in asks which account. */
    await GoogleSignin.signOut().catch(() => undefined);
  }
}

/*
 * Both sign-ins only prove who the person is; AuthContext then loads their
 * account. Closing Google's or Apple's window is not an error.
 */
export async function signInWithGoogle(): Promise<void> {
  try {
    const credential = await getGoogleCredential();
    if (!credential) return;
    const {user} = await signInWithCredential(auth, credential);
    if (isVerified(user)) return;
  } catch (error) {
    console.error("Google sign-in failed", error);
    throw socialError(error, "Google");
  }
  await signOut(auth);
  throw new AccountError("Verify your Google email first.");
}

export async function signInWithApple(): Promise<void> {
  try {
    if (Platform.OS === "ios") await signInWithCredential(auth, (await getAppleCredential()).credential);
    else await appleOnAndroid();
  } catch (error) {
    if (isAppleCancelled(error)) return;
    console.error("Apple sign-in failed", error);
    throw socialError(error, "Apple");
  }
}

const APPLE_CANCELLED = new Set([
  "ERR_REQUEST_CANCELED",
  "auth/web-context-canceled",
  "auth/web-context-cancelled",
]);

export function isAppleCancelled(error: unknown): boolean {
  return APPLE_CANCELLED.has(errorCode(error));
}

/* iPhone only. */
export async function getAppleCredential(): Promise<{
  credential: AuthCredential;
  authorizationCode: string;
}> {
  /* Apple signs the hashed value and Firebase checks it against the raw one. */
  const nonce = randomUUID() + randomUUID();
  const {identityToken, authorizationCode, fullName} = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
    ],
    nonce: await digestStringAsync(CryptoDigestAlgorithm.SHA256, nonce),
  });
  if (!identityToken) throw new Error("Apple returned no identity token.");
  return {
    credential: AppleAuthProvider.credential(identityToken, nonce, {
      /* Apple shares the name only the first time someone signs in. */
      givenName: fullName?.givenName ?? undefined,
      familyName: fullName?.familyName ?? undefined,
    }),
    authorizationCode: authorizationCode ?? "",
  };
}

/* Android has no Apple sign-in of its own; Firebase opens Apple's web page. */
async function appleOnAndroid(): Promise<void> {
  const provider = new OAuthProvider("apple.com");
  provider.addScope("email");
  provider.addScope("name");
  /* The library's own types disagree here; this is its documented usage. */
  await signInWithPopup(auth, provider as unknown as AuthProvider);
}

function socialError(error: unknown, name: "Google" | "Apple"): AccountError {
  if (errorCode(error) === "auth/account-exists-with-different-credential") {
    return new AccountError(
      `An account already uses this email. Sign in the way you did before, not with ${name}.`,
    );
  }
  return toAccountError(error, `${name} sign-in didn't work. Please try again.`);
}
