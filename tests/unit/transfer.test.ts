import { describe, expect, it } from "vitest";
import { createChat, createMessage, type Chat } from "@/lib/chat";
import { saveKey } from "@/lib/storage/keys";
import { exportChats, mergeChats, parseImport } from "@/lib/transfer";

const chat: Chat = {
  ...createChat("m"),
  title: "A",
  usage: { input: 12, output: 3 },
  messages: [
    createMessage("user", {
      content: "q",
      attachments: [
        { id: "1", name: "a", kind: "text", text: "t" },
        { id: "2", name: "b", kind: "image", url: "data:image/png;base64,AAAA" },
      ],
    }),
    createMessage("assistant", { content: "a", reasoning: "r", model: "m" }),
  ],
};
const file = (changes: object) =>
  JSON.stringify({ ...JSON.parse(exportChats([chat])), ...changes });

describe("export and import", () => {
  it("round-trips a chat", () => expect(parseImport(exportChats([chat]))).toEqual([chat]));

  it("never contains a key", () => {
    saveKey("a", "sk-secret", true);
    expect(exportChats([chat])).not.toContain("sk-secret");
  });

  it("drops fields it does not know", () => {
    const text = file({ chats: [{ ...chat, extra: "x", __proto__: { bad: 1 } }] });
    expect(parseImport(text)[0]).not.toHaveProperty("extra");
  });

  it.each([
    ["nope", "not a JSON file"],
    ["[]", "not exported from Own Chat"],
    [file({ format: "other" }), "not exported from Own Chat"],
    [file({ version: 2 }), "newer version"],
    [file({ chats: "x" }), "damaged"],
    [file({ chats: [{ ...chat, title: 5 }] }), "title"],
    [file({ chats: [{ ...chat, usage: 5 }] }), "usage"],
    [file({ chats: [{ ...chat, usage: { input: -1, output: 3 } }] }), "input"],
    [file({ chats: [{ ...chat, messages: [{ ...chat.messages[0], role: "system" }] }] }), "role"],
    [
      file({
        chats: [
          {
            ...chat,
            messages: [
              {
                ...chat.messages[0],
                attachments: [
                  { id: "1", name: "x", kind: "image", url: "https://evil.test/x.png" },
                ],
              },
            ],
          },
        ],
      }),
      "url",
    ],
  ])("refuses a bad file %#", (text, reason) => expect(() => parseImport(text)).toThrow(reason));

  it("keeps the version that changed last", () => {
    const older = { ...chat, title: "old", updatedAt: 1 };
    const newer = { ...chat, title: "new", updatedAt: 2 };
    expect(mergeChats([older], [newer])).toEqual({ chats: [newer], added: 1 });
    expect(mergeChats([newer], [older])).toEqual({ chats: [newer], added: 0 });
  });
});
