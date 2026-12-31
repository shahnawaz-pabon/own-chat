import { IMAGE_URL } from "./attachments";
import type { Chat, Message } from "./chat";

const FORMAT = "own-chat";
const VERSION = 1;

/** A reason the user can understand for refusing a file. */
export class ImportError extends Error {
  override name = "ImportError";
}

/** Writes chats as JSON. Keys and connections live elsewhere, so they cannot end up in the file. */
export function exportChats(chats: Chat[]): string {
  return JSON.stringify(
    { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), chats },
    null,
    2,
  );
}

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown) => typeof value === "string";
const isTime = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const isCount = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const optional = (check: (value: unknown) => boolean) => (value: unknown) =>
  value === undefined || check(value);

/** Copies only the listed fields, and fails when one of them has the wrong type. */
function pick(source: Json, fields: Record<string, (value: unknown) => boolean>): Json {
  const result: Json = {};
  for (const [name, check] of Object.entries(fields)) {
    const value = source[name];
    if (!check(value)) throw new ImportError(`This file is damaged: “${name}” is not valid.`);
    if (value !== undefined) result[name] = value;
  }
  return result;
}

const list = (value: unknown): Json[] => {
  if (!Array.isArray(value) || !value.every(isObject)) {
    throw new ImportError("This file is damaged: a list is missing.");
  }
  return value;
};

function toAttachment(source: Json): Json {
  const isImage = source.kind === "image";
  return pick(source, {
    id: isText,
    name: isText,
    kind: (value) => value === "image" || value === "text",
    ...(isImage
      ? { url: (value) => typeof value === "string" && IMAGE_URL.test(value) }
      : { text: isText }),
  });
}

function toMessage(source: Json): Message {
  const message = pick(source, {
    id: isText,
    role: (value) => value === "user" || value === "assistant",
    content: isText,
    reasoning: optional(isText),
    createdAt: isTime,
    model: optional(isText),
    truncated: optional((value) => typeof value === "boolean"),
    filtered: optional((value) => typeof value === "boolean"),
  });
  const attachments =
    source.attachments === undefined ? [] : list(source.attachments).map(toAttachment);
  const unfinished = source.status !== undefined;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- every field was checked above
  return {
    ...message,
    ...(attachments.length && { attachments }),
    ...(unfinished && { status: "stopped" }),
  } as unknown as Message;
}

function toChat(source: Json): Chat {
  const chat = pick(source, {
    id: isText,
    title: isText,
    model: isText,
    systemPrompt: optional(isText),
    temperature: optional(isTime),
    maxTokens: optional(isTime),
    createdAt: isTime,
    updatedAt: isTime,
    usage: optional(isObject),
  });
  if (isObject(chat.usage)) chat.usage = pick(chat.usage, { input: isCount, output: isCount });
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- every field was checked above
  return { ...chat, messages: list(source.messages).map(toMessage) } as unknown as Chat;
}

export function parseImport(text: string): Chat[] {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new ImportError("This is not a JSON file.");
  }
  if (!isObject(file) || file.format !== FORMAT) {
    throw new ImportError("This file was not exported from Own Chat.");
  }
  if (typeof file.version !== "number" || file.version > VERSION) {
    throw new ImportError(
      "This file comes from a newer version of Own Chat. Update and try again.",
    );
  }
  return list(file.chats).map(toChat);
}

/** Adds imported chats. When a chat exists on both sides, the one changed last wins. */
export function mergeChats(current: Chat[], imported: Chat[]): { chats: Chat[]; added: number } {
  const merged = new Map(current.map((chat) => [chat.id, chat]));
  let added = 0;
  for (const chat of imported) {
    const existing = merged.get(chat.id);
    if (existing && existing.updatedAt >= chat.updatedAt) continue;
    merged.set(chat.id, chat);
    added += 1;
  }
  return { chats: [...merged.values()].toSorted((a, b) => b.updatedAt - a.updatedAt), added };
}
