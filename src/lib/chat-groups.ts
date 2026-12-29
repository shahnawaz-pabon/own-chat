import type { Chat } from "./chat";

export interface ChatGroup {
  label: string;
  chats: Chat[];
}

/** Sorts chats into groups by the day they were last used. The order within a group is kept. */
export function groupByDate(chats: Chat[], now = new Date()): ChatGroup[] {
  const daysAgo = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - days).getTime();
  const groups = [
    { label: "Today", from: daysAgo(0) },
    { label: "Yesterday", from: daysAgo(1) },
    { label: "Last 7 days", from: daysAgo(7) },
    { label: "Older", from: Number.NEGATIVE_INFINITY },
  ];
  return groups
    .map(({ label, from }, index) => {
      const before = groups[index - 1]?.from ?? Number.POSITIVE_INFINITY;
      return {
        label,
        chats: chats.filter(({ updatedAt }) => updatedAt >= from && updatedAt < before),
      };
    })
    .filter((group) => group.chats.length > 0);
}
