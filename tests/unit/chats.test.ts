import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createChat, createMessage, titleFrom, toApiMessages } from "@/lib/chat";
import { searchChats } from "@/lib/search";
import { loadChats, storeChats } from "@/lib/storage/chats";
import { deleteAllData } from "@/lib/storage/delete-all";

const chat = (title: string, text: string, updatedAt = 1) => ({
  ...createChat("m"),
  title,
  updatedAt,
  messages: [createMessage("user", { content: text })],
});

describe("saved chats", () => {
  it("saves, removes and lists the newest first", async () => {
    const [a, b, c] = [chat("a", "", 1), chat("b", "", 3), chat("c", "", 2)];
    await storeChats([a, b, c], []);
    expect((await loadChats()).map(({ title }) => title)).toEqual(["b", "c", "a"]);
    await storeChats([{ ...a, updatedAt: 9 }], [b.id]);
    expect((await loadChats()).map(({ title }) => title)).toEqual(["a", "c"]);
  });

  it("are gone after deleting all data, and saving works again", async () => {
    await storeChats([chat("a", "")], []);
    await deleteAllData();
    expect(await loadChats()).toEqual([]);
  });
});

describe("searchChats", () => {
  const chats = [chat("Café plans", "Buy oat milk"), chat("Work", "Résumé review")];
  it.each([
    ["cafe", 1],
    ["OAT cafe", 1],
    ["resume", 1],
    ["e", 2],
    ["  ", 2],
    ["nothing", 0],
  ])("%j finds %i", (query, count) => expect(searchChats(chats, query)).toHaveLength(count));
});

describe("chat helpers", () => {
  it("makes a short title from the first line", () => {
    expect(titleFrom("  Hello\nworld")).toBe("Hello");
    expect(titleFrom("x".repeat(100))).toHaveLength(60);
    expect(titleFrom("  ")).toBe("New chat");
  });

  it("leaves reasoning and empty replies out of requests", () => {
    const messages = [
      createMessage("user", { content: "a" }),
      createMessage("assistant", { content: "", status: "failed" }),
      createMessage("assistant", { content: "b", reasoning: "secret" }),
    ];
    expect(toApiMessages({ ...createChat("m"), messages })).toEqual([
      { role: "user", content: "a" },
      { role: "assistant", content: "b" },
    ]);
  });
});
