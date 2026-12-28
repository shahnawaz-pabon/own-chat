import type { Chat } from "./chat";

const fold = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** Chats whose title or messages contain every word of the query, ignoring case and accents. */
export function searchChats(chats: Chat[], query: string): Chat[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return chats;
  return chats.filter((chat) => {
    const text = fold([chat.title, ...chat.messages.map(({ content }) => content)].join("\n"));
    return words.every((word) => text.includes(word));
  });
}
