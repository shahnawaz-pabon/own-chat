import { expect, it } from "vitest";
import { createChat } from "@/lib/chat";
import { groupByDate } from "@/lib/chat-groups";

const now = new Date(2026, 2, 10, 9, 30);
const chat = (title: string, ...date: [number, number, number, number]) => ({
  ...createChat("m"),
  title,
  updatedAt: new Date(...date).getTime(),
});

it("groups chats by calendar day and leaves out empty groups", () => {
  const chats = [
    chat("morning", 2026, 2, 10, 0),
    chat("late", 2026, 2, 9, 23),
    chat("week", 2026, 2, 3, 0),
    chat("old", 2026, 2, 2, 23),
  ];
  const result = groupByDate(chats, now);
  expect(
    result.map(({ label, chats: list }) => [label, ...list.map(({ title }) => title)]),
  ).toEqual([
    ["Today", "morning"],
    ["Yesterday", "late"],
    ["Last 7 days", "week"],
    ["Older", "old"],
  ]);
  expect(groupByDate(chats.slice(0, 1), now)).toHaveLength(1);
});

it("keeps a chat from the future, after a clock change, in today's group", () => {
  expect(groupByDate([chat("ahead", 2026, 2, 12, 0)], now)[0]?.label).toBe("Today");
});
