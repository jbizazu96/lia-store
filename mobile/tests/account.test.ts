import {beforeEach, describe, expect, it, vi} from "vitest";

const {callFunction, authApi} = vi.hoisted(() => ({
  callFunction: vi.fn(),
  authApi: {
    createUserWithEmailAndPassword: vi.fn(),
    deleteUser: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
  },
}));

vi.mock("@react-native-firebase/auth", () => authApi);
vi.mock("@/services/push", () => ({deactivatePush: vi.fn()}));
vi.mock("@/services/guestCart", () => ({forgetGuestCart: vi.fn()}));
vi.mock("@/lib/firebase", () => ({
  auth: {},
  callFunction,
  errorCode: (error: {code?: string}) => error?.code ?? "",
  errorMessage: (error: Error, fallback: string) => error?.message || fallback,
}));

import {
  loadAccount,
  registerCustomer,
  signInWithPassword,
  toAccountError,
} from "@/services/account";
import {emailError, profileError} from "@/utils/profileForm";

const failure = (code: string, message = "Server message") => Object.assign(new Error(message), {code});

/* Answers each Cloud Function by name; an Error is thrown. */
function server(answers: Record<string, unknown>) {
  callFunction.mockImplementation(async (name: string) => {
    if (answers[name] instanceof Error) throw answers[name];
    return answers[name] ?? {};
  });
}

const calls = () => callFunction.mock.calls.map(([name]) => name);

beforeEach(() => {
  vi.resetAllMocks();
  authApi.signOut.mockResolvedValue(undefined);
  authApi.deleteUser.mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("mobile account access", () => {
  const profile = {displayName: "Ada"};
  const favoriteStores = {storeIds: ["s1"]};
  const denied = failure("functions/permission-denied");

  it("lets customers in, and asks for new terms first", async () => {
    server({getCustomerStartup: {profile, legal: {accepted: true}, favoriteStores}});
    expect(await loadAccount()).toEqual({status: "ready", profile, favoriteStoreIds: ["s1"]});
    server({getCustomerStartup: {profile, legal: {accepted: false}, favoriteStores}});
    expect(await loadAccount()).toEqual({status: "needsTerms", profile, favoriteStoreIds: ["s1"]});
  });

  it("asks a first Google or Apple sign-in for a profile", async () => {
    server({getCustomerStartup: denied, getCurrentAccount: failure("functions/failed-precondition")});
    expect(await loadAccount()).toEqual({status: "needsProfile"});
  });

  it("refuses stores, drivers and admins", async () => {
    for (const accountType of ["store_owner", "store_staff", "driver", "admin"]) {
      server({getCustomerStartup: denied, getCurrentAccount: {accountType}});
      expect(await loadAccount()).toMatchObject({status: "refused"});
    }
  });

  it("shows the server's reason for a suspended account", async () => {
    server({
      getCustomerStartup: denied,
      getCurrentAccount: failure("functions/permission-denied", "This account is suspended."),
    });
    expect(await loadAccount()).toEqual({status: "refused", message: "This account is suspended."});
  });

  it("does not sign anyone out because of a bad connection", async () => {
    server({getCustomerStartup: failure("functions/unavailable")});
    expect(await loadAccount()).toEqual({status: "failed"});
    server({getCustomerStartup: denied, getCurrentAccount: failure("functions/unavailable")});
    expect(await loadAccount()).toEqual({status: "failed"});
  });
});

describe("mobile password sign-in", () => {
  it("signs out and offers a new link when the email is not verified", async () => {
    authApi.signInWithEmailAndPassword.mockResolvedValue({
      user: {emailVerified: false, providerData: [{providerId: "password"}]},
    });
    await expect(signInWithPassword("a@b.co", "x")).rejects.toMatchObject({needsVerification: true});
    expect(authApi.signOut).toHaveBeenCalledOnce();
  });

  it("does not reveal whether the email or the password was wrong", () => {
    const messages = ["auth/user-not-found", "auth/wrong-password", "auth/invalid-credential"]
      .map((code) => toAccountError(failure(code), "").message);
    expect(new Set(messages).size).toBe(1);
  });

  it("hides internal server errors", () => {
    expect(toAccountError(failure("functions/internal", "stack"), "Try again.").message).toBe("Try again.");
  });
});

describe("mobile registration", () => {
  const user = {uid: "u1"};
  const input = {fullName: " Ada ", email: " a@b.co ", phone: "(207) 555 - 0100", password: "Passw0rd!"};

  beforeEach(() => authApi.createUserWithEmailAndPassword.mockResolvedValue({user}));

  it("creates a customer, sends the email and signs out", async () => {
    server({});
    expect(await registerCustomer(input)).toEqual({emailSent: true});
    expect(callFunction).toHaveBeenCalledWith("initializeUserProfile", {
      fullName: "Ada",
      phone: input.phone,
      accountType: "customer",
      customerTermsAccepted: true,
      customerPrivacyAcknowledged: true,
    });
    expect(calls()).toEqual(["initializeUserProfile", "requestVerificationEmail"]);
    expect(authApi.deleteUser).not.toHaveBeenCalled();
    expect(authApi.signOut).toHaveBeenCalledOnce();
  });

  it("removes the account when its profile could not be created", async () => {
    server({initializeUserProfile: failure("functions/internal")});
    await expect(registerCustomer(input)).rejects.toThrow("couldn't create your account");
    expect(authApi.deleteUser).toHaveBeenCalledWith(user);
    expect(calls()).not.toContain("requestVerificationEmail");
  });

  it("keeps the account when only the email failed", async () => {
    server({requestVerificationEmail: failure("functions/internal")});
    expect(await registerCustomer(input)).toEqual({emailSent: false});
    expect(authApi.deleteUser).not.toHaveBeenCalled();
    expect(authApi.signOut).toHaveBeenCalledOnce();
  });

  it("checks the form before sending it", () => {
    expect(profileError("Ada", "(207) 555 - 0100")).toBe("");
    expect(profileError(" ", "(207) 555 - 0100")).not.toBe("");
    expect(profileError("Ada", "(207) 555")).not.toBe("");
    expect(emailError(" a@b.co ")).toBe("");
    expect(emailError("a@b")).not.toBe("");
  });
});
