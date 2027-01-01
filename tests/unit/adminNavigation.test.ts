import {describe, expect, it} from "vitest";
import {ADMIN_MENU, adminPlace, isAdminGroup, visibleAdminMenu, type AdminPage} from "@/config/adminNavigation";
import {mayOpen, requiredAdminPermission} from "@/services/admin/adminAccessRoutes";
import {findAdminPages} from "@/utils/adminSearch";

const pages = ADMIN_MENU.flatMap((entry): AdminPage[] => isAdminGroup(entry) ? entry.pages : [entry]);
const names = (allowed: AdminPage["permission"][]) => visibleAdminMenu((permission) => allowed.includes(permission)).map(({name}) => name);

describe("the admin menu", () => {
  it("asks for the same permission as the page itself", () => {
    for (const {href, permission} of pages) expect([href, requiredAdminPermission(href)]).toEqual([href, permission]);
  });

  it("shows only what someone may open, and no group around a single page", () => {
    expect(names(["orders", "finance"])).toEqual(["Orders", "Money"]);
    expect(names(["orders", "reports"])).toEqual(["Orders", "Reports"]);
    expect(names([])).toEqual([]);
    expect(names(pages.map(({permission}) => permission))).toHaveLength(9);
  });

  it("opens Requests to anyone who may answer one kind, but only that kind's requests", () => {
    const refunds = {isMaster: false, can: (permission: string) => permission === "refunds"};
    const opens = (pathname: string, access = refunds) => mayOpen(requiredAdminPermission(pathname), access);
    expect(["/requests", "/requests/refund/r1", "/refund-claims"].map((pathname) => opens(pathname))).toEqual([true, true, true]);
    expect(["/requests/support/q1", "/requests/deletion/d1", "/support", "/deletion-requests/d1", "/users"].map((pathname) => opens(pathname))).toEqual([false, false, false, false, false]);
    expect(opens("/requests", {isMaster: false, can: (permission) => permission === "orders"})).toBe(false);
    expect(opens("/notifications", {isMaster: false, can: () => false})).toBe(true);
  });

  it("knows where a page belongs", () => {
    expect(adminPlace("/")).toMatchObject({page: {name: "Home"}, group: null});
    expect(adminPlace("/orders/abc")).toMatchObject({page: {name: "Orders"}, group: null});
    expect(adminPlace("/requests/support/q1")).toMatchObject({page: {name: "Requests"}, group: null});
    expect(adminPlace("/lia-finance")).toMatchObject({page: {name: "LIA revenue"}, group: "Money"});
    expect(adminPlace("/settings/audit-logs")).toMatchObject({page: {name: "Platform settings"}, group: "Settings"});
    expect(adminPlace("/notifications")?.page.name).toBe("Notifications");
    expect(adminPlace("/nothing")).toBeNull();
  });

  it("finds pages by the start of their words, names first", () => {
    const searchable = [...pages.map((page) => ({...page, note: page.href === "/reports" ? "Payouts over time" : ""}))];
    expect(findAdminPages(searchable, "pay").map(({name}) => name)).toEqual(["Payouts & refunds", "Reports"]);
    expect(findAdminPages(searchable, "zones deliv").map(({name}) => name)).toEqual(["Delivery zones"]);
    expect(findAdminPages(searchable, "ayouts")).toEqual([]);
    expect(findAdminPages(searchable, "")).toHaveLength(8);
  });
});
