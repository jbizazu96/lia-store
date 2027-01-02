import {describe, expect, it} from "vitest";
import {notificationTime, pageSubject} from "../../shared/notification/notificationRow";

describe("a notification in the list", () => {
  it("says how long ago, and the day for an old one", () => {
    const ago = (days: number) => notificationTime(new Date(Date.now() - days * 86_400_000));
    expect(ago(0)).toBe("Just now");
    expect(ago(8)).toBe("Last week");
    expect(ago(40)).toMatch(/\d/);
    expect(ago(40)).not.toContain("ago");
    expect(notificationTime(null)).toBe("");
  });

  it("knows what its page is about", () => {
    expect(pageSubject("/orders/a1")).toEqual({kind: "order", id: "a1"});
    expect(pageSubject("/store/s1?product=p1")).toEqual({kind: "store", id: "s1"});
    expect(pageSubject("/product/p1")).toEqual({kind: "product", id: "p1"});
    expect(pageSubject("/orders")).toBeNull();
    expect(pageSubject("/contact-support?chat=c1")).toBeNull();
  });
});
