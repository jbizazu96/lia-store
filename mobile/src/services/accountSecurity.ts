import {
  EmailAuthProvider,
  getIdToken,
  OAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  revokeToken,
  updatePassword,
  type AuthProvider,
  type User,
} from "@react-native-firebase/auth";
import {Platform} from "react-native";
import {auth, callFunction, errorCode} from "@/lib/firebase";
import {AccountError, signOutCustomer} from "@/services/account";
import {getAppleCredential, getGoogleCredential, isAppleCancelled} from "@/services/socialSignIn";

export type SignInMethod = "password" | "apple" | "google";

/* How the customer proves who they are. A password wins if they have one. */
export function signInMethod(user: User | null): SignInMethod {
  const providers = user?.providerData.map(({providerId}) => providerId) ?? [];
  if (providers.includes("apple.com") && !providers.includes("password")) return "apple";
  if (providers.includes("google.com") && !providers.includes("password")) return "google";
  return "password";
}

function currentUser(): User {
  if (!auth.currentUser) throw new AccountError("Sign in again first.");
  return auth.currentUser;
}

async function confirmPassword(user: User, password: string): Promise<void> {
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? "", password));
  } catch (error) {
    if (["auth/invalid-credential", "auth/wrong-password"].includes(errorCode(error))) {
      throw new AccountError("That password isn't right.");
    }
    throw error;
  }
}

export async function changePassword(current: string, next: string): Promise<void> {
  const user = currentUser();
  await confirmPassword(user, current);
  await updatePassword(user, next);
}

/*
 * Asks LIA to delete the account, after the customer proves it is theirs.
 * The account locks at once; an admin reviews the request. Returns false
 * when the customer closes Google's or Apple's window.
 */
export async function requestAccountDeletion(password: string): Promise<boolean> {
  const user = currentUser();
  const method = signInMethod(user);
  let appleCode = "";
  try {
    if (method === "password") {
      await confirmPassword(user, password);
    } else if (method === "google") {
      const credential = await getGoogleCredential();
      if (!credential) return false;
      await reauthenticateWithCredential(user, credential);
    } else if (Platform.OS === "ios") {
      const {credential, authorizationCode} = await getAppleCredential();
      await reauthenticateWithCredential(user, credential);
      appleCode = authorizationCode;
    } else {
      /* The library's own types disagree here; this is its documented usage. */
      await reauthenticateWithPopup(user, new OAuthProvider("apple.com") as unknown as AuthProvider);
    }
  } catch (error) {
    if (isAppleCancelled(error)) return false;
    if (errorCode(error) === "auth/user-mismatch") {
      throw new AccountError("Choose the same account you use for LIA.");
    }
    throw error;
  }

  /* The server only accepts a sign-in from the last few minutes. */
  await getIdToken(user, true);
  await callFunction("requestAccountDeletion", {
    ownerType: "customer",
    reasonCode: "no_longer_needed",
    reasonDetails: null,
  });
  /* Apple requires this when an account goes. The request itself stands either way. */
  if (appleCode) {
    await revokeToken(auth, appleCode).catch((error) => {
      console.warn("Unable to end Apple's access", error);
    });
  }
  await signOutCustomer();
  return true;
}
