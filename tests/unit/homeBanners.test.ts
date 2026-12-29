import {readFileSync} from "node:fs";
import {describe, expect, it} from "vitest";
import {HOME_PROMOTION_PICTURES, type HomePromotion} from "@/types/homePromotion";
import {PROMOTION_COLORS, PROMOTION_PICTURES} from "../../shared/config/promotionLooks";
import {motionAt} from "../../shared/config/promotionMotion";
import {bannerStatus, fromLocalInput, movedBanners, pageFromLink, isAboutFirstOrder, pictureForTitle, toLocalInput} from "@/utils/homeBanners";

const now = Date.parse("2026-12-28T12:00:00Z");
const banner = (id: string, position: number): HomePromotion => ({id, position, title: id, subtitle: "", ctaLabel: "", targetPath: null, theme: "orange", picture: "gift", startsAt: null, endsAt: null, isActive: true, firstOrderOnly: false});

/* How well white text shows on a color, by the web accessibility rules. */
const whiteContrast = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

describe("promotion pictures", () => {
  it("are the same on the server", () => {
    const list = readFileSync("functions/src/callable/homePromotions.ts", "utf8").match(/const PICTURES = \[([^\]]*)\]/)?.[1];
    expect(list?.match(/\w+/g)).toEqual([...HOME_PROMOTION_PICTURES]);
  });
  it("start each round as drawn and end where they start", () => {
    for (const picture of HOME_PROMOTION_PICTURES) {
      const {motion} = PROMOTION_PICTURES[picture];
      const [first, last] = [motionAt(motion, 0), motionAt(motion, 0.99999)];
      expect(first, picture).toEqual({y: expect.closeTo(0), rotate: expect.closeTo(0), scaleX: 1, scaleY: 1, opacity: 1});
      expect(last.y, picture).toBeCloseTo(0, 1);
      expect(last.scaleX, picture).toBeCloseTo(1, 1);
      expect(last.opacity, picture).toBeCloseTo(1, 1);
      /* A half turn looks the same for the snowflake and the sun. */
      expect(Math.min(last.rotate % 180, 180 - (last.rotate % 180)), picture).toBeLessThan(0.5);
    }
  });
  it.each([
    ["First Order", "discount"], ["LIA Student promotion", "student"], ["Free Delivery", "delivery"], ["Fresh plantains are here", "groceries"],
    ["Merry Christmas sale", "snow"], ["20% off today", "discount"], ["Happy birthday LIA", "cake"], ["Sunday dinner", "meal"], ["Flash sale", "clock"],
    ["New store in town", "store"], ["Save $5", "coin"], ["Happy Mother’s Day", "heart"], ["Teacher special", "gift"], ["", "gift"],
  ])("suits the title %s", (title, picture) => expect(pictureForTitle(title)).toBe(picture));
});

describe("home banners", () => {
  it("keeps white words readable on every color", () => {
    for (const {dark} of Object.values(PROMOTION_COLORS)) expect(whiteContrast(dark), dark).toBeGreaterThan(4.5);
  });
  it("tells what customers see now", () => {
    const status = (changes: Partial<HomePromotion>) => bannerStatus({...banner("a", 0), ...changes}, now);
    expect(status({})).toBe("live");
    expect(status({isActive: false})).toBe("off");
    expect(status({endsAt: "2026-08-11T21:06:00Z"})).toBe("ended");
    expect(status({endsAt: "2026-08-11T21:06:00Z", isActive: false})).toBe("ended");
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

describe("first order promotions", () => {
  it("knows them by their title", () => {
    expect(["First Order", "Free delivery on your first-order"].map(isAboutFirstOrder)).toEqual([true, true]);
    expect(["LIA Student promotion", "Order first thing"].map(isAboutFirstOrder)).toEqual([false, false]);
  });
});
