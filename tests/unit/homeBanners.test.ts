import {readFileSync} from "node:fs";
import {describe, expect, it} from "vitest";
import {freeDeliveryAmount as serverAmount} from "../../functions/src/common/promotionOffer";
import {freeDeliveryAmount} from "../../shared/config/promotionOffer";
import {PROMOTION_IDEAS, promisesIn, STORE_BLANK, weekend, withAmount} from "@/utils/promotionIdeas";
import {HOME_PROMOTION_PICTURES, DEFAULT_PROMOTION_LAYOUT, DEFAULT_TOP_CARD, MOST_PROMOTION_STORES, PROMOTION_LAYOUT_LIMITS, TOP_CARD_LIMITS, type HomePromotion} from "@/types/homePromotion";
import {PROMOTION_COLORS, PROMOTION_PICTURES} from "../../shared/config/promotionLooks";
import {motionAt} from "../../shared/config/promotionMotion";
import {bannerStatus, fromLocalInput, movedBanners, pageFromLink, isAboutFirstOrder, pictureForTitle, toLocalInput} from "@/utils/homeBanners";

const now = Date.parse("2026-12-28T12:00:00Z");
const banner = (id: string, position: number): HomePromotion => ({id, position, title: id, subtitle: "", ctaLabel: "", targetPath: null, storeIds: [], theme: "orange", picture: "gift", startsAt: null, endsAt: null, isActive: true, firstOrderOnly: false, freeDeliveryFromCents: null});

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

describe("promotions about some stores", () => {
  it("have the same limit on the server", () => {
    expect(readFileSync("functions/src/callable/homePromotions.ts", "utf8")).toContain(`const MOST_STORES = ${MOST_PROMOTION_STORES};`);
  });
});

describe("how promotions take turns", () => {
  it("has the same limits and defaults on the server", () => {
    const server = readFileSync("functions/src/callable/homePromotions.ts", "utf8").replace(/\s/g, "");
    const plain = (value: object) => JSON.stringify(value).replaceAll('"', "");
    expect(server).toContain(`DEFAULT_LAYOUT=${plain(DEFAULT_PROMOTION_LAYOUT)};`);
    expect(server).toContain(`LAYOUT_LIMITS=${plain(PROMOTION_LAYOUT_LIMITS)};`);
    expect(server).toContain(`DEFAULT_TOP_CARD=${plain(DEFAULT_TOP_CARD)};`);
    expect(server).toContain(`TOP_CARD_LIMITS=${plain(TOP_CARD_LIMITS)};`);
  });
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

describe("the amount in a free delivery promotion", () => {
  it("reads it from the words, the same way on the server", () => {
    const words: [string, number | null][] = [
      ["Free Delivery. Get free delivery on orders of $200 or more", 20_000],
      ["Free delivery on $1,000+", 100_000],
      ["Free delivery over $75.50 this week", 7_550],
      ["Spend 200$ and delivery is free", 20_000],
      ["Free Delivery. For every order of $200 or more. Yes, $200 or more!", 20_000],
      ["Free delivery this weekend", null],
      ["Free delivery on our $5 burger", null],
      ["$10 off orders of $200 or more", null],
      ["Free delivery from $100, or from $200 on Sunday", null],
      ["Free delivery from $0.50", null],
    ];
    for (const [text, cents] of words) {
      expect(freeDeliveryAmount(text), text).toBe(cents);
      expect(serverAmount(text), text).toBe(cents);
    }
  });
});

describe("ready promotions", () => {
  const ideas = PROMOTION_IDEAS.flatMap((group) => group.ideas);
  it("fit the form and promise only what LIA gives", () => {
    expect(new Set(ideas.map(({name}) => name)).size).toBe(ideas.length);
    for (const {name, title, message, button, picture, opens, several} of ideas) {
      expect([title.length <= 80, message.length <= 180, button.length <= 40], name).toEqual([true, true, true]);
      expect(HOME_PROMOTION_PICTURES, name).toContain(picture);
      expect(`${title}${message}`.includes(STORE_BLANK), name).toBe(opens === "store");
      expect(Boolean(several), name).toBe(opens === "store");
      if (several) expect([several.title.length <= 80, several.message.length <= 180, `${several.title}${several.message}`.includes(STORE_BLANK)], name).toEqual([true, true, false]);
      const promises = promisesIn(title, message);
      expect(promises.discount, name).toBe(false);
      /* Free delivery needs an amount, unless it is the first order's. */
      if (promises.freeDelivery) expect(freeDeliveryAmount(`${title}. ${message}`) === null, name).toBe(promises.firstOrder);
    }
  });

  it("show at the right time, in any month", () => {
    for (const start of ["2026-12-29T12:00", "2027-01-01T12:00", "2027-02-14T20:00", "2027-07-05T12:00", "2027-11-26T12:00"]) {
      const now = new Date(start);
      for (const {name, dates} of ideas) {
        const window = dates?.(now);
        if (!window?.ends) continue;
        expect(window.ends > now, `${name} from ${start}`).toBe(true);
        if (window.starts) expect(window.starts < window.ends, name).toBe(true);
      }
    }
    const day = (name: string, now: string) => ideas.find((idea) => idea.name === name)!.dates!(new Date(now)).ends!.toDateString();
    expect(day("Thanksgiving", "2026-12-29T12:00")).toBe("Thu Nov 25 2027");
    expect(day("Mother’s Day", "2027-01-05T12:00")).toBe("Sun May 09 2027");
    expect(day("Father’s Day", "2027-01-05T12:00")).toBe("Sun Jun 20 2027");
    expect(day("New Year", "2027-01-01T12:00")).toBe("Fri Jan 01 2027");
    for (const now of ["2026-12-29T12:00", "2027-01-01T12:00", "2027-01-03T12:00"]) {
      const {starts, ends} = weekend(new Date(now));
      expect([starts?.toDateString(), ends?.toDateString()]).toEqual(["Fri Jan 01 2027", "Sun Jan 03 2027"]);
    }
  });

  it("change the amount in the words, and warn about discounts", () => {
    expect(withAmount("Free delivery on orders of $200 or more, with a $5 drink", 20_000, 7_550)).toBe("Free delivery on orders of $75.50 or more, with a $5 drink");
    expect(["20% off", "Student discount", "$10 off today", "Buy one, get one"].map((title) => promisesIn(title, "").discount)).toEqual([true, true, true, true]);
    expect(promisesIn("Drop off is easy", "From $5").discount).toBe(false);
  });
});
