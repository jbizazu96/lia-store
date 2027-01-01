import {beforeEach, expect, it, vi} from "vitest";

const auth = vi.hoisted(() => ({currentUser: {uid: "admin"} as {uid: string} | null}));
const server = vi.hoisted(() => ({asked: [] as string[], woken: [] as string[]}));
vi.mock("@/lib/firebase", () => ({auth, functions: {}, storage: {}}));
vi.mock("firebase/functions", () => ({
  httpsCallable: () => async (data: {action: string}) => {
    server.asked.push(data.action);
    return {data: {number: server.asked.length}};
  },
}));

import {FUNCTION_GROUPS} from "../../shared/config/functionGroups";
import {wakeAdminPages, startAdminPage} from "@/services/admin/adminHeadStart";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import {httpsCallable} from "@/lib/serverFunctions";
import {forgetStoreData, lastStoreData, loadStoreData} from "@/services/store/storeData";

beforeEach(() => {
  /* Long after the test before, so that every function may be woken again. */
  vi.useFakeTimers({now: Date.now() + 60 * 60_000, toFake: ["Date"]});
  vi.stubGlobal("window", {location: {search: ""}});
  vi.stubGlobal("fetch", async (url: string) => {
    server.woken.push(url.split("/").pop() ?? "");
  });
  auth.currentUser = {uid: "admin"};
  server.asked = [];
  server.woken = [];
  forgetStoreData();
});

const ALWAYS = ["getAdminWorkspaceEntry", "getAdminNotifications"];

it.each([
  ["/", ["getAdminWorkspaceOverview", "getAdminWorkspaceOverview"]],
  ["/store-applications", ["getAdminStoreApplications"]],
  ["/store-applications/s1", ["getAdminStoreApplication"]],
  ["/orders/o1", ["getAdminOrder"]],
  ["/finance", ["getAdminFinanceOverview"]],
  ["/requests", ["getAdminRequests"]],
  ["/requests/support/q1", ["getAdminRequests", "getAdminAccountSupportConversation"]],
  ["/requests/refund/r1", ["getAdminRequests", "getAdminRefundClaim"]],
  /* These list nobody until the administrator searches. */
  ["/orders", ["getAdminWorkspaceOverview"]],
  ["/customers", ["getAdminAreaRequests"]],
  ["/customers/c1", ["getAdminCustomer"]],
])("asks early for what %s shows, and nothing else", async (pathname, expected) => {
  startAdminPage(pathname);
  await vi.waitFor(() => expect(server.asked).toEqual([...ALWAYS, ...expected]));
});

it("asks early for the same list as the page", async () => {
  window.location.search = "?status=approved&kind=restaurant";
  startAdminPage("/store-applications");
  await workspace.getStoreApplications("approved", undefined, "restaurant");
  expect(server.asked.filter((name) => name === "getAdminStoreApplications")).toHaveLength(1);
});

it("wakes only the pages an administrator may open, and reads nothing", () => {
  wakeAdminPages({can: (permission) => permission === "support", isMaster: false});
  expect(server.woken).toEqual(["adminSupport"]);
  expect(server.asked).toEqual([]);

  wakeAdminPages({can: () => true, isMaster: true});
  expect(new Set(server.woken).size).toBe(server.woken.length);
  expect(server.woken).toContain("adminTeam");
  expect(server.asked).toEqual([]);
});

it("keeps answers apart, and never shows them to another account", async () => {
  await workspace.getOrders({status: "pending"});
  expect(workspace.getOrders.last({status: "pending"})).not.toBeNull();
  expect(workspace.getOrders.last({status: "delivered"})).toBeNull();
  auth.currentUser = {uid: "someone-else"};
  expect(workspace.getOrders.last({status: "pending"})).toBeNull();
});

it("asks again when the newest answer is needed", async () => {
  await workspace.getOrder("o1");
  await workspace.getOrder("o1");
  expect(server.asked).toHaveLength(1);
  await workspace.getOrder.fresh("o1");
  expect(server.asked).toHaveLength(2);
});

const adminCallables = Object.values(FUNCTION_GROUPS).flat().filter((name) => name.includes("Admin"));

it("forgets older copies after everything an administrator changes, and only then", async () => {
  for (const name of adminCallables) {
    await loadStoreData("page", async () => "old");
    await httpsCallable({} as never, name)();
    const looksUp = /^(get|search)Admin/.test(name);
    expect([name, lastStoreData("page")]).toEqual([name, looksUp ? "old" : null]);
  }
});
