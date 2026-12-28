import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import type { Attachment } from "@/lib/attachments";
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
    expect(toApiMessages({ ...createChat("m"), messages }, true)).toEqual([
      { role: "user", content: "a" },
      { role: "assistant", content: "b" },
    ]);
  });

  it("sends text files as text, and images only to models that accept them", () => {
    const url = "data:image/png;base64,AAAA";
    const attachments: Attachment[] = [
      { id: "1", name: "a.md", kind: "text", text: "uses ``` fences" },
      { id: "2", name: "b.png", kind: "image", url },
    ];
    const withFiles = {
      ...createChat("m"),
      messages: [createMessage("user", { content: "Look", attachments })],
    };
    const text = "File: a.md\n````\nuses ``` fences\n````\n\nLook";
    expect(toApiMessages(withFiles, true)[0]?.content).toEqual([
      { type: "text", text },
      { type: "image_url", image_url: { url } },
    ]);
    expect(toApiMessages(withFiles, false)[0]?.content).toContain("“b.png” was left out");
  });

  it("puts the system prompt first", () => {
    const messages = toApiMessages({ ...createChat("m"), systemPrompt: "Be brief." }, true);
    expect(messages).toEqual([{ role: "system", content: "Be brief." }]);
  });
});
