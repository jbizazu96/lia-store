import {describe, expect, it} from "vitest";
import {appDownloads, orderCodeLink} from "@/config/customerApp";

describe("the QR code on a ticket", () => {
  it("opens the customer's page, not the store's", () => {
    expect(orderCodeLink("abc", {hostname: "store.liamarketplace.com", port: ""})).toBe("https://customer.liamarketplace.com/o/abc");
  });

  it("offers the phone's own store, and none before the app is released", () => {
    const links = {apple: "https://apple.example", google: "https://google.example"};
    const shown = (userAgent: string) => appDownloads(userAgent, links).map(({href}) => href);
    expect(shown("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toEqual([links.apple]);
    expect(shown("Mozilla/5.0 (Linux; Android 15; Pixel 9)")).toEqual([links.google]);
    expect(shown("Mozilla/5.0 (Macintosh)")).toEqual([links.apple, links.google]);
    expect(appDownloads("iPhone", {apple: null, google: null})).toEqual([]);
  });
});
