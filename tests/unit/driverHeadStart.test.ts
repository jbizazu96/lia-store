import {beforeEach, expect, it, vi} from "vitest";

const auth = vi.hoisted(() => ({currentUser: {uid: "driver"} as {uid: string} | null, authStateReady: async () => {}}));
const server = vi.hoisted(() => ({asked: [] as string[]}));
vi.mock("@/lib/firebase", () => ({auth, functions: {}, storage: {}}));
vi.mock("firebase/functions", () => ({
  httpsCallable: () => async (data: {action: string}) => {
    server.asked.push(data.action);
    return {data: {}};
  },
}));

import {forgetStoreData} from "@/services/store/storeData";
import {startDriverPage} from "@/services/driver/driverHeadStart";
import {driverWorkspaceClientService as workspace, lastDriverPage} from "@/services/driver/driverWorkspaceClientService";

beforeEach(() => {
  auth.currentUser = {uid: "driver"};
  server.asked = [];
  forgetStoreData();
});

it.each([
  ["/", ["getDriverWorkspaceEntry", "getDriverWorkspaceSummary"]],
  ["/dashboard", ["getDriverWorkspaceSummary", "getDriverWorkspacePayments"]],
  ["/payments", ["getDriverWorkspaceSummary", "getDriverWorkspaceEarnings"]],
  ["/pending-approval", ["getDriverOnboardingDraft"]],
  ["/onboarding/documents", ["getDriverOnboardingDraft"]],
])("asks early for what %s shows", async (pathname, expected) => {
  startDriverPage(pathname);
  await vi.waitFor(() => expect(server.asked).toEqual(expected));
});

it("shares one request between the head start and the page", async () => {
  startDriverPage("/dashboard");
  await workspace.getSummary();
  expect(server.asked).toEqual(["getDriverWorkspaceSummary", "getDriverWorkspacePayments"]);
});

it("shows no older copy after a change or to another account", async () => {
  await workspace.getSummary();
  expect(lastDriverPage.summary()).not.toBeNull();
  await workspace.submitDocumentReplacement({field: "vehicle-insurance", expirationDate: "2027-01-01"});
  expect(lastDriverPage.summary()).toBeNull();

  await workspace.getSummary();
  auth.currentUser = {uid: "someone-else"};
  expect(lastDriverPage.summary()).toBeNull();
});

it("asks nothing when signed out", async () => {
  auth.currentUser = null;
  await expect(workspace.getSummary()).rejects.toMatchObject({status: 401});
  expect(server.asked).toEqual([]);
});
