import {expect, it} from "vitest";
import {dayName, paymentsByDay, weekRange, weekTotal, wholeDollars} from "@/utils/driverEarningsWeek";

const days = (...keys: string[]) => keys.map((day) => ({day, amount: 0, deliveries: 0}));

it("names the seven days", () => {
  expect(weekRange(days("2026-12-25", "2026-12-31"))).toBe("Dec 25 – 31");
  expect(weekRange(days("2026-12-29", "2027-01-04"))).toBe("Dec 29 – Jan 4");
  expect(dayName("2026-12-30")).toBe("Wednesday, Dec 30");
});

it("adds the days up without fractions of a cent", () => {
  expect(weekTotal({days: [{day: "a", amount: 0.1, deliveries: 1}, {day: "b", amount: 0.2, deliveries: 1}]})).toBe(0.3);
  expect(wholeDollars(1234.5)).toBe("$1,235");
});

it("groups deliveries by day in the order they came", () => {
  const payment = (id: string, day: string) => ({
    id, day, orderNumber: null, storeName: null, amount: 1, deliveryPay: null, tip: null, status: "paid" as const, paidAt: null, createdAt: null,
  });
  const groups = paymentsByDay([payment("1", "2026-12-31"), payment("2", "2026-12-31"), payment("3", "2026-12-29")]);
  expect(groups.map(({day, payments}) => [day, payments.map(({id}) => id)])).toEqual([["2026-12-31", ["1", "2"]], ["2026-12-29", ["3"]]]);
});
