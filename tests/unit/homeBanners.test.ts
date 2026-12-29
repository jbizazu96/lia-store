import {describe, expect, it} from "vitest";
import type {HomePromotion} from "@/types/homePromotion";
import {PROMOTION_COLORS} from "../../shared/config/promotionLooks";
import {bannerStatus, fromLocalInput, movedBanners, pageFromLink, toLocalInput} from "@/utils/homeBanners";

const now = Date.parse("2026-12-28T12:00:00Z");
const banner = (id: string, position: number): HomePromotion => ({id, position, title: id, subtitle: "", ctaLabel: "", targetPath: null, theme: "orange", picture: "gift", startsAt: null, endsAt: null, isActive: true});

/* How well white text shows on a color, by the web accessibility rules. */
const whiteContrast = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

describe("home banners", () => {
  it("keeps white words readable on every color", () => {
    for (const {dark} of Object.values(PROMOTION_COLORS)) expect(whiteContrast(dark), dark).toBeGreaterThan(4.5);
  });
  it("tells what customers see now", () => {
    const status = (changes: Partial<HomePromotion>) => bannerStatus({...banner("a", 0), ...changes}, now);
    expect(status({})).toBe("live");
    expect(status({isActive: false})).toBe("off");
    expect(status({endsAt: "2026-08-11T21:06:00Z"})).toBe("ended");
    expect(status({startsAt: "2026-12-29T00:00:00Z"})).toBe("scheduled");
  });
  it("keeps the same moment when a saved time is shown and saved again", () => {
    const saved = "2026-08-11T21:06:00.000Z";
    expect(fromLocalInput(toLocalInput(saved))).toBe(saved);
    expect(toLocalInput(null)).toBe("");
    expect(fromLocalInput("")).toBeNull();
  });
  it("accepts only links the app can open", () => {
    expect(pageFromLink(" https://liamarketplace.com/store/abc_1?x=1 ")).toBe("/store/abc_1");
    expect(pageFromLink("/product/p-2/")).toBe("/product/p-2");
    expect(pageFromLink("https://liamarketplace.com/store/abc/info")).toBeNull();
    expect(pageFromLink("//evil.example/store/a")).toBeNull();
  });
  it("moves a banner even when two share a place", () => {
    const moved = movedBanners([banner("a", 0), banner("b", 1), banner("c", 1)], "c", -1);
    expect(moved.map(({id, position}) => [id, position])).toEqual([["b", 2]]);
    expect(movedBanners([banner("a", 0)], "a", -1)).toEqual([]);
  });
});
