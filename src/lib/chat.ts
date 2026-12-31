import { quoteFile, type Attachment } from "./attachments";
import type { Failure } from "./errors";
import { newId } from "./id";
import type { ApiMessage, ContentPart, Usage } from "./providers/types";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: Attachment[];
  /** What the model wrote while thinking. It is shown but never sent back. */
  reasoning?: string;
  createdAt: number;
  /** The model that wrote this reply. */
  model?: string;
  /** Unset when the reply is complete. */
  status?: "streaming" | "stopped" | "failed";
  failure?: Failure;
  /** The reply reached the token limit. */
  truncated?: boolean;
  /** The provider's content filter ended the reply. */
  filtered?: boolean;
}

/** Settings of one chat. An unset value leaves the choice to the provider. */
export interface ChatOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface Chat extends ChatOptions {
  id: string;
  title: string;
  model: string;
  createdAt: number;
  updatedAt: number;
  /** Every token the provider reported, including those of replies that were replaced later. */
  usage?: Usage;
  messages: Message[];
}

export function createChat(model: string): Chat {
  const now = Date.now();
  return { id: newId(), title: "New chat", model, createdAt: now, updatedAt: now, messages: [] };
}

export function createMessage(role: Message["role"], fields: Partial<Message> = {}): Message {
  return { id: newId(), role, content: "", createdAt: Date.now(), ...fields };
}

export function addUsage(total: Usage | undefined, reply: Usage): Usage {
  return {
    input: (total?.input ?? 0) + reply.input,
    output: (total?.output ?? 0) + reply.output,
  };
}

export function titleFrom(text: string): string {
  const line = text.trim().split("\n", 1)[0]?.replace(/\s+/g, " ") ?? "";
  if (!line) return "New chat";
  return line.length > 60 ? `${line.slice(0, 59).trimEnd()}…` : line;
}

/** Text files become part of the text, because every model can read them that way. */
function toContent({ content, attachments = [] }: Message, images: boolean): ApiMessage["content"] {
  const texts = attachments.map((item) => {
    if (item.kind === "text") return quoteFile(item.name, item.text);
    return images
      ? ""
      : `[The image “${item.name}” was left out: this model does not accept images.]`;
  });
  const text = [...texts, content].filter(Boolean).join("\n\n");
  const pictures = attachments.flatMap((item): ContentPart[] =>
    images && item.kind === "image" ? [{ type: "image_url", image_url: { url: item.url } }] : [],
  );
  if (!pictures.length) return text;
  return text ? [{ type: "text", text }, ...pictures] : pictures;
}

/**
 * The conversation as the API expects it. Replies that failed before any text are left out, and so
 * are images when the model does not accept them, which happens after switching models.
 */
export function toApiMessages(chat: Chat, images: boolean): ApiMessage[] {
  const messages: ApiMessage[] = chat.messages
    .filter((message) => message.role === "user" || message.content.trim() !== "")
    .map((message) => ({ role: message.role, content: toContent(message, images) }));
  if (chat.systemPrompt) messages.unshift({ role: "system", content: chat.systemPrompt });
  return messages;
}
