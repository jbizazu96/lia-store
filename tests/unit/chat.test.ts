import {describe, expect, it} from "vitest";
import {chatDays, newestAt, unsavedLines, type ChatLine, type PendingLine} from "@/utils/chat";

/* Local times, because a chat shows days as the reader lives them. */
const now = new Date(2027, 0, 2, 12);
const at = (day: number, hour: number, minute = 0) => new Date(2027, 0, day, hour, minute).toISOString();
const line = (id: string, side: ChatLine["side"], time: string | null, sender = ""): ChatLine => ({id, side, sender, text: id, at: time});

describe("a chat", () => {
  it("puts messages under their day", () => {
    const days = chatDays([line("a", "theirs", new Date(2026, 11, 30, 9).toISOString()), line("b", "mine", at(1, 23, 59)), line("c", "mine", at(2, 0, 1)), line("d", "mine", null)], now);
    expect(days.map(({label}) => label)).toEqual(["Wednesday, December 30, 2026", "Yesterday", "Today"]);
    expect(days[2].groups).toHaveLength(2);
  });

  it("keeps one person's messages together for five minutes", () => {
    const groups = (lines: ChatLine[]) => chatDays(lines, now)[0].groups.map((group) => group.lines.map(({id}) => id));
    expect(groups([line("a", "mine", at(2, 9)), line("b", "mine", at(2, 9, 4)), line("c", "mine", at(2, 9, 20)), line("d", "theirs", at(2, 9, 21)), line("e", "note", at(2, 9, 21))])).toEqual([["a", "b"], ["c"], ["d"], ["e"]]);
    expect(groups([line("a", "mine", at(2, 9), "Ada"), line("b", "mine", at(2, 9, 1), "Ben")])).toEqual([["a"], ["b"]]);
  });

  it("looks for new messages without counting private notes", () => {
    expect(newestAt([line("a", "theirs", at(2, 9)), line("b", "note", at(2, 10))])).toBe(new Date(at(2, 9)).getTime());
    expect(newestAt([])).toBe(0);
  });

  it("drops a message once the server has it, and only that one", () => {
    const pending = (id: string, text: string, after: string): PendingLine => ({id, text, side: "mine", state: "failed", after: new Date(after).getTime()});
    const saved = [{...line("old", "mine", at(2, 8)), text: "Yes"}, {...line("new", "mine", at(2, 10)), text: "Yes"}];
    expect(unsavedLines([pending("1", "Yes", at(2, 9)), pending("2", "Yes", at(2, 9)), pending("3", "No", at(2, 9))], saved).map(({id}) => id)).toEqual(["2", "3"]);
    /* The same words from before don't count. */
    expect(unsavedLines([pending("1", "Yes", at(2, 9))], saved.slice(0, 1))).toHaveLength(1);
  });
});
