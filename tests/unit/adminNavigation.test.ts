import {describe, expect, it} from "vitest";
import {ADMIN_MENU, adminPlace, isAdminGroup, visibleAdminMenu, type AdminPage} from "@/config/adminNavigation";
import {requiredAdminPermission} from "@/services/admin/adminAccessRoutes";
import {findAdminPages} from "@/utils/adminSearch";

const pages = ADMIN_MENU.flatMap((entry): AdminPage[] => isAdminGroup(entry) ? entry.pages : [entry]);
const names = (allowed: AdminPage["permission"][]) => visibleAdminMenu((permission) => allowed.includes(permission)).map(({name}) => name);

describe("the admin menu", () => {
  it("asks for the same permission as the page itself", () => {
    for (const {href, permission} of pages) expect([href, requiredAdminPermission(href)]).toEqual([href, permission]);
  });

  it("shows only what someone may open, and no group around a single page", () => {
    expect(names(["orders", "support"])).toEqual(["Orders", "Support"]);
    expect(names(["refunds", "support"])).toEqual(["Requests"]);
    expect(names([])).toEqual([]);
    expect(names(pages.map(({permission}) => permission))).toHaveLength(9);
  });

  it("knows where a page belongs", () => {
    expect(adminPlace("/")).toMatchObject({page: {name: "Home"}, group: null});
    expect(adminPlace("/orders/abc")).toMatchObject({page: {name: "Orders"}, group: null});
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
