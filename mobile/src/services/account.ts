import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "@react-native-firebase/auth";
import {auth, callFunction, errorCode, errorMessage} from "@/lib/firebase";
import {dropUnsavedCart, flushCart, type SavedCart} from "@/services/cart";
import type {NotificationPreferences} from "@/services/notifications";
import {deactivatePush} from "@/services/push";

/* An error whose message is safe and useful to show to the customer. */
export class AccountError extends Error {
  constructor(message: string, readonly needsVerification = false) {
    super(message);
  }
}

const NETWORK_MESSAGE = "Check your internet connection and try again.";
const TOO_MANY_MESSAGE = "Too many attempts. Wait a few minutes and try again.";

const PUSH_MESSAGE = "We couldn't turn on notifications. Please try again later.";
/* The iPhone simulator never gets a push address from Apple. */
const PUSH_SIMULATOR_MESSAGE = "The iPhone simulator can't get notifications. Use a real iPhone.";

const AUTH_MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match.",
  "auth/wrong-password": "That email and password don't match.",
  "auth/user-not-found": "That email and password don't match.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account has been disabled. Contact LIA support.",
  "auth/too-many-requests": TOO_MANY_MESSAGE,
  "auth/network-request-failed": NETWORK_MESSAGE,
  "auth/email-already-in-use": "This email is already registered. Sign in, or reset your password.",
  "auth/weak-password": "Choose a stronger password.",
};

/* Server messages in these cases are written for customers. */
const READABLE_SERVER_ERRORS = new Set([
  "functions/invalid-argument",
  "functions/failed-precondition",
  "functions/permission-denied",
  "functions/already-exists",
  "functions/not-found",
  "functions/resource-exhausted",
]);

export function toAccountError(error: unknown, fallback: string): AccountError {
  if (error instanceof AccountError) return error;
  const code = errorCode(error);
  if (code === "functions/unavailable") return new AccountError(NETWORK_MESSAGE);
  if (code === "messaging/unregistered" && __DEV__) return new AccountError(PUSH_SIMULATOR_MESSAGE);
  if (code.startsWith("messaging/")) return new AccountError(PUSH_MESSAGE);
  if (READABLE_SERVER_ERRORS.has(code)) return new AccountError(errorMessage(error, fallback));
  return new AccountError(AUTH_MESSAGES[code] ?? fallback);
}

/*
 * Customers must verify their email before using LIA. Apple has already
 * verified the addresses it gives us, so the website skips the check there.
 */
export function isVerified(user: User): boolean {
  return user.emailVerified || user.providerData.some(({providerId}) => providerId === "apple.com");
}

/*
 * Only proves who the person is. AuthContext then asks the server which
 * account they have and refuses anyone who is not a customer.
 */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  try {
    const {user} = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (isVerified(user)) return;
  } catch (error) {
    throw toAccountError(error, "We couldn't sign you in. Please try again.");
  }
  await signOut(auth);
  throw new AccountError("Verify your email first. Open the link we sent you.", true);
}

export interface CustomerProfileInput {
  fullName: string;
  phone: string;
}

/* The caller must have shown both legal documents and had them accepted. */
export async function createCustomerProfile({fullName, phone}: CustomerProfileInput): Promise<void> {
  await callFunction("initializeUserProfile", {
    fullName: fullName.trim(),
    phone,
    accountType: "customer",
    customerTermsAccepted: true,
    customerPrivacyAcknowledged: true,
  });
}

/*
 * Creates the account, its profile and the verification email, then signs
 * out: nobody uses LIA with an unverified email. Returns whether the email
 * was sent, because the account exists either way and it can be sent again.
 */
export async function registerCustomer(
  input: CustomerProfileInput & {email: string; password: string},
): Promise<{emailSent: boolean}> {
  const fallback = "We couldn't create your account. Please try again.";
  let user: User;
  try {
    ({user} = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password));
  } catch (error) {
    throw toAccountError(error, fallback);
  }

  try {
    try {
      await createCustomerProfile(input);
    } catch (error) {
      /* Without a profile the email would be taken but unusable. */
      await deleteUser(user).catch((reason) => {
        console.error("Unable to remove incomplete account", reason);
      });
      throw toAccountError(error, fallback);
    }
    try {
      await callFunction("requestVerificationEmail");
      return {emailSent: true};
    } catch (error) {
      console.error("Unable to send verification email", error);
      return {emailSent: false};
    }
  } finally {
    /* Already signed out when the account was removed above. */
    await signOut(auth).catch(() => undefined);
  }
}

export async function resendVerificationEmail(email: string): Promise<void> {
  try {
    await callFunction("requestVerificationEmailByAddress", {email: email.trim()});
  } catch (error) {
    throw toAccountError(error, "We couldn't send the email. Please try again.");
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  try {
    await callFunction("requestPasswordResetEmail", {email: email.trim()});
  } catch (error) {
    throw toAccountError(error, "We couldn't send the email. Please try again.");
  }
}

export async function acceptPendingTerms(): Promise<void> {
  try {
    await callFunction("acceptCustomerTerms", {accepted: true});
  } catch (error) {
    throw toAccountError(error, "We couldn't save your answer. Please try again.");
  }
}

export interface CustomerAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
  latitude: number;
  longitude: number;
  formattedAddress: string;
}

export interface CustomerProfile {
  displayName: string;
  email: string;
  phone: string;
  profileImageUrl: string;
  profileImageStatus: "processing" | "ready" | "failed" | "idle";
  defaultAddress: CustomerAddress | null;
  /* Chosen by LIA. Without a home zone, only the distance counts. */
  deliveryZones: {
    homeZone: {id: string; name: string} | null;
    orderZones: {id: string; name: string}[];
  };
  notificationPreferences: NotificationPreferences;
}

export type AccountResult =
  | {status: "ready" | "needsTerms"; profile: CustomerProfile; cart: SavedCart; favoriteStoreIds: string[]}
  | {status: "needsProfile" | "failed"}
  | {status: "refused"; message: string};

/* Ask the server what the signed-in person may do in this app. */
export async function loadAccount(): Promise<AccountResult> {
  try {
    const {profile, legal, cart, favoriteStores} = await callFunction<{
      profile: CustomerProfile;
      legal: {accepted: boolean};
      cart: SavedCart;
      favoriteStores: {storeIds: string[]};
    }>("getCustomerStartup");
    return {
      status: legal.accepted ? "ready" : "needsTerms",
      profile,
      cart,
      favoriteStoreIds: favoriteStores.storeIds,
    };
  } catch (error) {
    if (!isRefusal(error)) return {status: "failed"};
  }

  /* Refused: find out why. A first Google or Apple sign-in has no profile. */
  try {
    const {accountType} = await callFunction<{accountType: string}>("getCurrentAccount");
    if (accountType === "customer") return {status: "failed"};
    return {
      status: "refused",
      message:
        "This app is for customers. Stores, drivers and admins can sign in at liamarketplace.com.",
    };
  } catch (error) {
    if (errorCode(error) === "functions/failed-precondition") return {status: "needsProfile"};
    if (!isRefusal(error)) return {status: "failed"};
    return {status: "refused", message: errorMessage(error, "This account can't use the app.")};
  }
}

function isRefusal(error: unknown): boolean {
  const code = errorCode(error);
  return code === "functions/permission-denied" || code === "functions/unauthenticated";
}

/* The server finds the address on the map and uses it for every later order. */
/*
 * False, and nothing saved, when Google can't find the building. Save it again
 * without `askFirst` once the customer says the address is right.
 */
export async function saveDefaultAddress(
  address: Pick<CustomerAddress, "street" | "city" | "state" | "zip">,
  askFirst: boolean,
): Promise<boolean> {
  const {buildingNotFound} = await callFunction<{buildingNotFound?: boolean}>(
    "saveCustomerDefaultAddress", {...address, askFirst},
  );
  return !buildingNotFound;
}

export async function removeDefaultAddress(): Promise<void> {
  await callFunction("deleteCustomerDefaultAddress");
}

export async function updateProfile({fullName, phone}: CustomerProfileInput): Promise<void> {
  await callFunction("updateCustomerProfile", {displayName: fullName.trim(), phone});
}

export async function setFavoriteStore(storeId: string, isFavorite: boolean): Promise<void> {
  await callFunction("setCustomerStoreFavorite", {storeId, isFavorite});
}

const SIGN_OUT_SAVE_MS = 3_000;

export async function signOutCustomer(): Promise<void> {
  /* Keep the last cart change, without holding up sign-out when offline. */
  await Promise.race([
    flushCart(),
    new Promise((resolve) => setTimeout(resolve, SIGN_OUT_SAVE_MS)),
  ]);
  dropUnsavedCart();
  /* Stop this phone receiving the account's notifications before leaving it. */
  await deactivatePush().catch(() => undefined);
  await signOut(auth);
}
