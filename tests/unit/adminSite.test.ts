import {NextRequest} from "next/server";
import {describe, expect, it} from "vitest";
import {proxy} from "@/proxy";

function open(address: string) {
  const {host} = new URL(address);
  const {headers} = proxy(new NextRequest(address, {headers: {host}}));
  const shown = headers.get("x-middleware-rewrite");
  return {goesTo: headers.get("location"), shows: shown ? new URL(shown).pathname + new URL(shown).search : null};
}

const ADMIN = "https://admin.liamarketplace.com";
const SITE = "https://www.liamarketplace.com";

describe("the admin site", () => {
  it.each([
    ["/", "/admin"],
    ["/orders", "/admin/orders"],
    ["/finance?view=refunds", "/admin/finance?view=refunds"],
    ["/login", "/admin-login"],
    ["/manifest.webmanifest", "/admin/manifest.webmanifest"],
    ["/cart", "/admin/cart"], /* a customer page: not found here */
    ["/administrators", "/admin/administrators"],
  ])("shows %s", (path, page) => {
    expect(open(ADMIN + path)).toEqual({goesTo: null, shows: page});
  });

  it("removes /admin from older links", () => {
    expect(open(`${ADMIN}/admin/orders/1?a=b`).goesTo).toBe(`${ADMIN}/orders/1?a=b`);
    expect(open(`${ADMIN}/admin`).goesTo).toBe(`${ADMIN}/`);
    expect(open(`${ADMIN}/home`).goesTo).toBe(`${ADMIN}/`);
  });
});

describe("public pages opened from the admin", () => {
  it("shows legal pages on the website, and the admin's own legal documents here", () => {
    expect(open(`${ADMIN}/legal/privacy`).goesTo).toBe(`${SITE}/legal/privacy`);
    expect(open("http://admin.localhost:3000/legal/privacy").goesTo).toBe("http://localhost:3000/legal/privacy");
    expect(open(`${ADMIN}/legal-documents`)).toEqual({goesTo: null, shows: "/admin/legal-documents"});
  });
});

describe("the website", () => {
  it("sends admin links to the admin site", () => {
    expect(open(`${SITE}/admin`).goesTo).toBe(`${ADMIN}/`);
    expect(open(`${SITE}/admin/refund-claims?claim=9`).goesTo).toBe(`${ADMIN}/refund-claims?claim=9`);
    expect(open(`${SITE}/admin-login`).goesTo).toBe(`${ADMIN}/login`);
    expect(open("http://localhost:3000/admin/orders").goesTo).toBe("http://admin.localhost:3000/orders");
  });

  it("never leaves LIA", () => {
    expect(open(`${SITE}/admin//example.com`).goesTo).toBe(`${ADMIN}/example.com`);
    expect(open(`${ADMIN}/admin//example.com`).goesTo).toBe(`${ADMIN}/example.com`);
  });

  it("leaves every other page alone", () => {
    for (const path of ["/", "/orders", "/login", "/store/dashboard", "/administrators"]) {
      expect(open(SITE + path)).toEqual({goesTo: null, shows: null});
    }
  });
});
