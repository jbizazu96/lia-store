import {describe, expect, it} from "vitest";
import * as server from "../../functions/src/common/orderHours";
import {readWebsite as serverWebsite} from "../../functions/src/common/website";
import {getOrderStatus, orderSchedule, readOrderHours} from "../../shared/store/orderHours";
import {readWebsite, websiteName} from "../../shared/store/website";

const day = (open: string, close: string, isClosed = false) => ({day: "Monday", open, close, isClosed});

describe("LIA's hours at a store", () => {
  it("starts later and ends earlier than the store", () => {
    expect(orderSchedule([day("09:00", "21:00")])).toEqual([day("09:00", "20:30")]);
    expect(orderSchedule([day("09:15", "21:00")], {startAfterMinutes: 45, endBeforeMinutes: 15})).toEqual([day("10:00", "20:45")]);
    expect(orderSchedule([day("17:00", "00:15")])).toEqual([day("17:00", "23:45")]);
    expect(orderSchedule([day("09:00", "09:30")])[0].isClosed).toBe(true);
    expect(orderSchedule([day("09:00", "21:00", true)])).toEqual([day("09:00", "21:00", true)]);
  });

  it("uses the store's own time, not the customer's", () => {
    const store = {schedule: [day("09:00", "21:00")], isOpen: true, fulfillmentTimezone: "America/Chicago"};
    /* Monday, January 4, 2027. Chicago is 6 hours behind. */
    const at = (time: string) => getOrderStatus(store, new Date(`2027-01-0${time}:00Z`));
    expect(at("4T14:59").isOpen).toBe(false);
    expect(at("4T15:00").isOpen).toBe(true);
    expect(at("5T02:29")).toMatchObject({isOpen: true, closingTime: "8:30 PM"});
    expect(at("5T02:30").isOpen).toBe(false);
  });

  it("has the same rules on the server", () => {
    for (const hours of [undefined, {}, {startAfterMinutes: 10, endBeforeMinutes: 0}, {startAfterMinutes: -1, endBeforeMinutes: 999}]) {
      expect(server.readOrderHours(hours)).toEqual(readOrderHours(hours));
      for (const week of [[day("09:00", "21:00")], [day("17:00", "01:00")], [day("09:00", "09:20")], [day("", "")]]) {
        expect(server.orderSchedule(week, server.readOrderHours(hours))).toEqual(orderSchedule(week, readOrderHours(hours)));
      }
    }
  });

  it("is checked by the server at checkout", () => {
    const takes = (minutes: number, week = [day("09:00", "21:00")]) => server.takesOrders(week, server.DEFAULT_ORDER_HOURS, "Monday", minutes);
    expect([539, 540, 1229, 1230].map((minutes) => takes(minutes))).toEqual([false, true, true, false]);
    expect(takes(600, [day("09:00", "21:00", true)])).toBe(false);
    expect(server.takesOrders([day("09:00", "21:00")], server.DEFAULT_ORDER_HOURS, "Tuesday", 600)).toBe(false);
    expect(takes(3, [])).toBe(true);
  });
});

describe("a store's website", () => {
  it("is completed, and refused when it isn't a web address", () => {
    const typed = ["", "  ", "www.example.com", "http://example.com/menu?a=1", "example", "javascript:alert(1)", "https://user@example.com", "https://a b.com", "ftp://example.com", null, `example.com/${"a".repeat(200)}`];
    expect(typed.map(readWebsite)).toEqual(["", "", "https://www.example.com", "http://example.com/menu?a=1", null, null, null, null, null, "", null]);
    expect(typed.map(serverWebsite)).toEqual(typed.map(readWebsite));
    expect(websiteName("https://www.example.com/")).toBe("www.example.com");
  });
});
