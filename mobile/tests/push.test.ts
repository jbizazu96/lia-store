import {beforeEach, expect, it, vi} from "vitest";

const {callFunction, messaging, saved} = vi.hoisted(() => ({
  callFunction: vi.fn(),
  messaging: {getToken: vi.fn(), hasPermission: vi.fn(), requestPermission: vi.fn()},
  saved: new Map<string, string>(),
}));

vi.mock("react-native", () => ({Platform: {OS: "ios", Version: "27"}, PermissionsAndroid: {}}));
vi.mock("expo-crypto", () => ({randomUUID: () => "one-phone"}));
vi.mock("expo-secure-store", () => ({
  getItemAsync: async (key: string) => saved.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void saved.set(key, value),
  deleteItemAsync: async (key: string) => void saved.delete(key),
}));
vi.mock("@react-native-firebase/messaging", () => ({
  ...messaging,
  AuthorizationStatus: {AUTHORIZED: 1, PROVISIONAL: 2},
  getMessaging: () => ({}),
}));
vi.mock("@react-native-firebase/auth", () => ({}));
vi.mock("@/services/guestCart", () => ({forgetGuestCart: vi.fn()}));
vi.mock("@/lib/firebase", () => ({
  auth: {},
  callFunction,
  errorCode: (error: {code?: string}) => error?.code ?? "",
  errorMessage: (error: Error, fallback: string) => error?.message || fallback,
}));

import {toAccountError} from "@/services/account";
import {enablePush, isPushOn} from "@/services/push";

const failure = (code: string, message = "Library message") => Object.assign(new Error(message), {code});

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  saved.clear();
  messaging.hasPermission.mockResolvedValue(1);
  messaging.requestPermission.mockResolvedValue(1);
});

it("keeps notifications off when the phone can't connect, and on once it can", async () => {
  messaging.getToken.mockRejectedValueOnce(failure("messaging/unregistered")).mockResolvedValue("token");
  await expect(enablePush()).rejects.toMatchObject({code: "messaging/unregistered"});
  expect(await isPushOn()).toBe(false);
  expect(callFunction).not.toHaveBeenCalled();

  expect(await enablePush()).toBe(true);
  expect(await isPushOn()).toBe(true);
});

it("says what is wrong with notifications", () => {
  const message = (code: string, text?: string) => toAccountError(failure(code, text), "Something went wrong.").message;
  vi.stubGlobal("__DEV__", true);
  expect(message("messaging/unregistered")).toContain("simulator");
  vi.stubGlobal("__DEV__", false);
  expect(message("messaging/unregistered")).toBe("We couldn't turn on notifications. Please try again later.");
  expect(message("functions/resource-exhausted", "Wait 30 seconds before sending another test notification."))
    .toBe("Wait 30 seconds before sending another test notification.");
});
