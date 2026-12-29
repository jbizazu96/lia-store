import {afterEach, describe, expect, it, vi} from "vitest";
import {runDocumentTasks, type Written} from "../../functions/src/common/documentTasks";
import {remindersDue} from "../../functions/src/scheduler/hourlyReminders";

const change = (before: object | null, after: object | null) => ({
  params: {orderId: "one"},
  data: {
    before: {exists: Boolean(before), data: () => before ?? undefined},
    after: {exists: Boolean(after), data: () => after ?? undefined},
  },
}) as unknown as Written<"orderId">;

afterEach(() => vi.restoreAllMocks());

describe("tasks for a changed document", () => {
  it.each([
    ["new", change(null, {a: 1}), ["created", "written"]],
    ["changed", change({a: 1}, {a: 2}), ["updated", "written"]],
    ["deleted", change({a: 1}, null), ["written"]],
  ])("runs the right tasks for a %s document", async (_name, event, expected) => {
    const ran: string[] = [];
    const task = (name: string) => async () => { ran.push(name); };
    await runDocumentTasks(event, {created: [task("created")], updated: [task("updated")], written: [task("written")]});
    expect(ran).toEqual(expected);
  });

  it("gives a created task the new document itself", async () => {
    let seen: unknown;
    await runDocumentTasks(change(null, {name: "Rice"}), {
      created: [async (event) => { seen = [event.params.orderId, event.data?.data()]; }],
    });
    expect(seen).toEqual(["one", {name: "Rice"}]);
  });

  it("runs the other tasks when one fails, then reports it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let ran = false;
    async function sendEmail() { throw new Error("no internet"); }
    await expect(runDocumentTasks(change({a: 1}, {a: 2}), {
      written: [sendEmail, async () => { ran = true; }],
    })).rejects.toThrow("Failed: sendEmail");
    expect(ran).toBe(true);
  });
});

describe("hourly reminders", () => {
  const names = (hour: number) => remindersDue(hour).map((run) => run.name);

  it("sends each reminder as often as before", () => {
    const day = Array.from({length: 24}, (_, hour) => names(hour)).flat();
    const times = (name: string) => day.filter((ran) => ran === name).length;
    expect(times("sendStoreInventoryEmailDigest")).toBe(24);
    expect(times("remindOutOfStockProducts")).toBe(8);
    expect(times("remindAdminDocumentReviews")).toBe(8);
    expect(times("remindExpiringDriverDocuments")).toBe(1);
    expect(times("remindAdminDocumentExpirations")).toBe(1);
  });
});
