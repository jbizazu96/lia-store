import {NextRequest} from "next/server";
import {describe, expect, it} from "vitest";
import {readdirSync} from "node:fs";
import {STORE_WORKSPACE_PAGES, withoutSitePrefix} from "@/config/sites";
import {proxy} from "@/proxy";
import {pageAfterSignIn, signInLink} from "@/services/auth/nextPage";

function open(address: string) {
  const {host} = new URL(address);
  const {headers} = proxy(new NextRequest(address, {headers: {host}}));
  const shown = headers.get("x-middleware-rewrite");
  return {goesTo: headers.get("location"), shows: shown ? new URL(shown).pathname + new URL(shown).search : null};
}

const ADMIN = "https://admin.liamarketplace.com";
const STORE = "https://store.liamarketplace.com";
const DRIVER = "https://driver.liamarketplace.com";
const CUSTOMER = "https://customer.liamarketplace.com";
const SITE = "https://www.liamarketplace.com";

describe("the admin site", () => {
  it.each([
    ["/", "/admin"],
    ["/orders", "/admin/orders"],
    ["/finance?view=refunds", "/admin/finance?view=refunds"],
    ["/store-applications", "/admin/store-applications"],
    ["/legal-documents", "/admin/legal-documents"],
    ["/login", "/admin-login"],
    ["/manifest.webmanifest", "/admin/manifest.webmanifest"],
    ["/cart", "/admin/cart"], /* a customer page: not found here */
  ])("shows %s", (path, page) => {
    expect(open(ADMIN + path)).toEqual({goesTo: null, shows: page});
  });
});

describe("the store site", () => {
  it.each([
    ["/", "/store"],
    ["/dashboard", "/store/dashboard"],
    ["/store-orders/1", "/store/store-orders/1"],
    ["/onboarding/stripe?stripe=return", "/store/onboarding/stripe?stripe=return"],
    ["/login?moved", "/store-login?moved"],
    ["/manifest.webmanifest", "/store/manifest.webmanifest"],
  ])("shows %s", (path, page) => {
    expect(open(STORE + path)).toEqual({goesTo: null, shows: page});
  });

  it("never opens another page as a customer's store page", () => {
    for (const path of ["/cart", "/abc123", "/abc123/info", "/store-login"]) {
      expect(open(STORE + path)).toEqual({goesTo: null, shows: "/not-found"});
    }
  });

  it("has its own page to create an account, also for older links", () => {
    expect(open(`${STORE}/register`)).toEqual({goesTo: null, shows: "/store-register"});
    expect(open(`${SITE}/register?as=store`).goesTo).toBe(`${STORE}/register`);
    expect(open(`${SITE}/store-register`).goesTo).toBe(`${STORE}/register`);
  });

  it("knows every page in the project", () => {
    const pages = [...readdirSync("src/app/store", {withFileTypes: true}), ...readdirSync("src/app/store/(store)", {withFileTypes: true})]
      .filter((entry) => entry.isDirectory() && !/^\(|\./.test(entry.name)).map((entry) => entry.name);
    expect(pages.sort()).toEqual([...STORE_WORKSPACE_PAGES].sort());
  });
});

describe("the driver site", () => {
  it.each([
    ["/", "/driver"],
    ["/payments", "/driver/payments"],
    ["/onboarding/stripe?stripe=return", "/driver/onboarding/stripe?stripe=return"],
    ["/login", "/driver-login"],
    ["/register", "/driver-register"],
    ["/manifest.webmanifest", "/driver/manifest.webmanifest"],
    ["/cart", "/driver/cart"], /* a customer page: not found here */
  ])("shows %s", (path, page) => {
    expect(open(DRIVER + path)).toEqual({goesTo: null, shows: page});
  });

  it("creates accounts there, also for older links", () => {
    expect(open(`${SITE}/register?as=driver`).goesTo).toBe(`${DRIVER}/register`);
    expect(open(`${SITE}/driver-register`).goesTo).toBe(`${DRIVER}/register`);
  });
});

describe("the customer site", () => {
  it("opens on Home", () => {
    expect(open(CUSTOMER + "/").goesTo).toBe(`${CUSTOMER}/home`);
  });

  it("keeps its pages, and the public ones they link to", () => {
    for (const path of ["/home", "/search?q=rice", "/store/abc123", "/product/1", "/cart", "/orders/1", "/checkout/payment-result?orderId=1", "/login?next=%2Fcart", "/register", "/legal/privacy", "/reset-password", "/manifest.webmanifest"]) {
      expect(open(CUSTOMER + path)).toEqual({goesTo: null, shows: null});
    }
  });

  it("gets every customer link of the website, as in emails and saved notifications", () => {
    for (const path of ["/home", "/search", "/store/abc123", "/store/abc123/category/rice", "/product/1", "/cart", "/checkout", "/orders", "/orders/1?review=1", "/notifications", "/profile", "/help?request=order-zone", "/login", "/register", "/register?as=customer", "/register?as=admin"]) {
      expect(open(SITE + path).goesTo).toBe(CUSTOMER + path);
    }
    expect(open("http://localhost:3000/orders/1").goesTo).toBe("http://customer.localhost:3000/orders/1");
  });

  it("knows every customer page in the project", () => {
    const pages = readdirSync("src/app/(customer)", {withFileTypes: true}).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    expect(pages.length).toBeGreaterThan(5);
    for (const page of pages) expect(open(`${SITE}/${page}/1`).goesTo).toBe(`${CUSTOMER}/${page}/1`);
  });

  it("sends stores and drivers to their own create-account page", () => {
    expect(open(`${CUSTOMER}/register?as=store`).goesTo).toBe(`${STORE}/register`);
    expect(open(`${CUSTOMER}/register?as=driver`).goesTo).toBe(`${DRIVER}/register`);
  });
});

describe("the page after signing in", () => {
  const after = (search: string) => pageAfterSignIn({origin: CUSTOMER, search});

  it("is the one they came from", () => {
    expect(after("?next=%2Fstore%2Fabc%3Fdistance%3D2")).toBe("/store/abc?distance=2");
    expect(signInLink("/store/abc?distance=2")).toBe("/login?next=%2Fstore%2Fabc%3Fdistance%3D2");
    expect(after("")).toBe("/home");
    expect(pageAfterSignIn({origin: STORE, search: ""}, "/")).toBe("/");
  });

  it("is never on another website", () => {
    for (const next of ["https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "javascript:alert(1)", "/login?next=/login"]) {
      expect(after(`?next=${encodeURIComponent(next)}`)).toBe("/home");
    }
  });
});

describe("links from emails, notifications and Stripe", () => {
  it.each([
    ["/admin", `${ADMIN}/`],
    ["/admin/refund-claims?claim=9", `${ADMIN}/refund-claims?claim=9`],
    ["/admin-login", `${ADMIN}/login`],
    ["/store", `${STORE}/`],
    ["/store/store-orders/1", `${STORE}/store-orders/1`],
    ["/store/settings?section=payment&storeId=a&stripe=return", `${STORE}/settings?section=payment&storeId=a&stripe=return`],
    ["/store-login", `${STORE}/login`],
    ["/driver", `${DRIVER}/`],
    ["/driver/onboarding/stripe?stripe=return", `${DRIVER}/onboarding/stripe?stripe=return`],
    ["/driver-login", `${DRIVER}/login`],
  ])("opens %s on its own site", (path, address) => {
    for (const site of [SITE, CUSTOMER, ADMIN, STORE, DRIVER]) {
      if (!path.endsWith("-login") || site === SITE || site === CUSTOMER) expect(open(site + path).goesTo).toBe(address);
    }
  });

  it("works on this computer", () => {
    expect(open("http://localhost:3000/admin/orders").goesTo).toBe("http://admin.localhost:3000/orders");
    expect(open("http://localhost:3000/store/products").goesTo).toBe("http://store.localhost:3000/products");
    expect(open("http://store.localhost:3000/legal/privacy").goesTo).toBe("http://www.localhost:3000/legal/privacy");
  });

  it("opens a notification without a link on the first page", () => {
    expect(open(`${ADMIN}/home`).goesTo).toBe(`${ADMIN}/`);
    expect(open(`${STORE}/home`).goesTo).toBe(`${STORE}/`);
  });

  it("never leaves LIA", () => {
    expect(open(`${SITE}/admin//example.com`).goesTo).toBe(`${ADMIN}/example.com`);
    expect(withoutSitePrefix("/admin//example.com")).toBe("/example.com");
  });
});

describe("the website", () => {
  it("only presents LIA, with the legal and account pages emails link to", () => {
    for (const path of ["/", "/legal/privacy", "/legal/account-deletion", "/taxes", "/verify-email?oobCode=1", "/reset-password?oobCode=1", "/drivers", "/administrators", "/homes"]) {
      expect(open(SITE + path)).toEqual({goesTo: null, shows: null});
    }
    expect(withoutSitePrefix("/store/abc123")).toBe("/store/abc123");
  });

  it("shows public pages opened from the other sites", () => {
    expect(open(`${ADMIN}/legal/privacy`).goesTo).toBe(`${SITE}/legal/privacy`);
    expect(open(`${STORE}/legal/privacy`).goesTo).toBe(`${SITE}/legal/privacy`);
    expect(open(`${STORE}/store/abc123`).goesTo).toBe(`${CUSTOMER}/store/abc123`);
  });
});
