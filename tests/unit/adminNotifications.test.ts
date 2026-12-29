import {describe, expect, it} from "vitest";
import {adminNotificationPath} from "@/utils/adminNotifications";

const everything = {isMaster: true, can: () => true};
const about = (type: string | null, id: string | null = "a1") => ({deepLink: null, subject: {type, id}});

describe("admin notification links", () => {
  it("uses the saved link first", () => {
    expect(adminNotificationPath({deepLink: "/admin/finance", subject: {type: "order", id: "a1"}}, everything)).toBe("/admin/finance");
  });

  it("finds the page for older notifications without a link", () => {
    expect(adminNotificationPath(about("customer"), everything)).toBe("/admin/customers?customerId=a1");
    expect(adminNotificationPath(about("order"), everything)).toBe("/admin/orders/a1");
    expect(adminNotificationPath(about("payment-transfer"), everything)).toBe("/admin/operations");
  });

  it("has no link for products, unknown subjects or other websites", () => {
    expect(adminNotificationPath(about("product"), everything)).toBeNull();
    expect(adminNotificationPath(about(null, null), everything)).toBeNull();
    expect(adminNotificationPath({...about(null), deepLink: "https://example.com/admin"}, everything)).toBeNull();
  });

  it("has no link to a page the administrator can't open", () => {
    const ordersOnly = {isMaster: false, can: (permission: string) => permission === "orders"};
    expect(adminNotificationPath(about("order"), ordersOnly)).toBe("/admin/orders/a1");
    expect(adminNotificationPath(about("customer"), ordersOnly)).toBeNull();
    expect(adminNotificationPath({...about(null), deepLink: "/admin/users"}, ordersOnly)).toBeNull();
  });
});
