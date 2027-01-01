import {beforeEach, describe, expect, it, vi} from "vitest";

const {callFunction, authApi, social, signOutCustomer, platform, auth} = vi.hoisted(() => ({
  callFunction: vi.fn(),
  authApi: {
    EmailAuthProvider: {credential: (email: string, password: string) => ({email, password})},
    OAuthProvider: class {},
    getIdToken: vi.fn(),
    reauthenticateWithCredential: vi.fn(),
    reauthenticateWithPopup: vi.fn(),
    revokeToken: vi.fn(),
    updatePassword: vi.fn(),
  },
  social: {getAppleCredential: vi.fn(), getGoogleCredential: vi.fn()},
  signOutCustomer: vi.fn(),
  platform: {OS: "ios"},
  auth: {currentUser: null as unknown},
}));

vi.mock("react-native", () => ({Platform: platform}));
vi.mock("@react-native-firebase/auth", () => authApi);
vi.mock("@react-native-firebase/firestore", () => ({}));
vi.mock("@/lib/firebase", () => ({
  auth, callFunction, db: {}, errorCode: (error: {code?: string}) => error?.code ?? "",
}));
vi.mock("@/services/account", () => ({AccountError: class extends Error {}, signOutCustomer}));
vi.mock("@/services/socialSignIn", () => ({
  ...social, isAppleCancelled: (error: {code?: string}) => error?.code === "ERR_REQUEST_CANCELED",
}));

import {changePassword, requestAccountDeletion, signInMethod} from "@/services/accountSecurity";
import {changeAllNotifications} from "@/services/notifications";
import {linkTarget} from "@/utils/links";
import {initials, MAX_DISPLAY_NAME, profileError} from "@/utils/profileForm";

const failure = (code: string) => Object.assign(new Error(code), {code});
const signedInWith = (...providers: string[]) => {
  auth.currentUser = {email: "ana@example.com", providerData: providers.map((providerId) => ({providerId}))};
};

beforeEach(() => {
  vi.resetAllMocks();
  authApi.revokeToken.mockResolvedValue(undefined);
  platform.OS = "ios";
  signedInWith("password");
});

describe("deleting an account", () => {
  it("asks only after the password is proven, then signs out", async () => {
    expect(await requestAccountDeletion("secret")).toBe(true);
    expect(authApi.reauthenticateWithCredential)
      .toHaveBeenCalledWith(auth.currentUser, {email: "ana@example.com", password: "secret"});
    expect(authApi.getIdToken).toHaveBeenCalledWith(auth.currentUser, true);
    expect(callFunction).toHaveBeenCalledWith("requestAccountDeletion", expect.objectContaining({ownerType: "customer"}));
    expect(signOutCustomer).toHaveBeenCalled();
  });

  it("sends nothing when the password is wrong", async () => {
    authApi.reauthenticateWithCredential.mockRejectedValue(failure("auth/invalid-credential"));
    await expect(requestAccountDeletion("nope")).rejects.toThrow("isn't right");
    expect(callFunction).not.toHaveBeenCalled();
    expect(signOutCustomer).not.toHaveBeenCalled();
  });

  it("sends nothing when Google's or Apple's window is closed", async () => {
    signedInWith("google.com");
    social.getGoogleCredential.mockResolvedValue(null);
    expect(await requestAccountDeletion("")).toBe(false);
    signedInWith("apple.com");
    social.getAppleCredential.mockRejectedValue(failure("ERR_REQUEST_CANCELED"));
    expect(await requestAccountDeletion("")).toBe(false);
    expect(callFunction).not.toHaveBeenCalled();
  });

  it("ends Apple's access after the request, and finishes even if that fails", async () => {
    signedInWith("apple.com");
    social.getAppleCredential.mockResolvedValue({credential: {}, authorizationCode: "code"});
    authApi.revokeToken.mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(await requestAccountDeletion("")).toBe(true);
    expect(authApi.revokeToken).toHaveBeenCalledWith(auth, "code");
    expect(signOutCustomer).toHaveBeenCalled();
  });

  it("stays signed in when the server refuses", async () => {
    callFunction.mockRejectedValue(failure("functions/failed-precondition"));
    await expect(requestAccountDeletion("secret")).rejects.toThrow();
    expect(signOutCustomer).not.toHaveBeenCalled();
  });
});

describe("password and details", () => {
  it("changes the password only when the current one is right", async () => {
    await changePassword("old", "new");
    expect(authApi.updatePassword).toHaveBeenCalledWith(auth.currentUser, "new");
    authApi.updatePassword.mockClear();
    authApi.reauthenticateWithCredential.mockRejectedValue(failure("auth/wrong-password"));
    await expect(changePassword("bad", "new")).rejects.toThrow("isn't right");
    expect(authApi.updatePassword).not.toHaveBeenCalled();
  });

  it("uses the password when an account has several ways to sign in", () => {
    signedInWith("google.com", "password");
    expect(signInMethod(auth.currentUser as never)).toBe("password");
    signedInWith("apple.com");
    expect(signInMethod(auth.currentUser as never)).toBe("apple");
  });

  it("keeps names within what the server accepts", () => {
    expect(profileError("a".repeat(81), "3195550100", MAX_DISPLAY_NAME)).toContain("80");
    expect(profileError("a".repeat(81), "3195550100")).toBe("");
  });
});

describe("notifications", () => {
  it("opens customer pages only", () => {
    expect(linkTarget("/orders/abc")).toBe("/orders/abc");
    expect(linkTarget("lia://orders/abc?x=1")).toBe("/orders/abc");
    expect(linkTarget("/home")).toBe("/");
    expect(linkTarget("/contact-support?chat=q1")).toBe("/support-chat/q1");
    expect(linkTarget("lia://contact-support?chat=q1")).toBe("/support-chat/q1");
    expect(linkTarget("/contact-support?chat=a/b")).toBe("/contact-support");
    expect(linkTarget("/store/s1", "order-1")).toBe("/orders/order-1");
    expect(linkTarget("", "a/b")).toBeNull();
    for (const link of ["https://evil.com/orders/a", "//evil.com", "/admin", "/store/store-orders/1", "toString", 5]) {
      expect(linkTarget(link)).toBeNull();
    }
  });

  it("repeats until the server has gone through all of them", async () => {
    callFunction.mockResolvedValueOnce({hasMore: true}).mockResolvedValueOnce({hasMore: false});
    await changeAllNotifications("mark-read");
    expect(callFunction).toHaveBeenCalledTimes(2);
  });
});

it("makes initials from the first two names", () => {
  expect(["Ana Maria Mbuyi", "  élodie ", ""].map(initials)).toEqual(["AM", "É", ""]);
});
