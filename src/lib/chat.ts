import type { Failure } from "./errors";
import { newId } from "./id";
import type { ApiMessage } from "./providers/types";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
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
  messages: Message[];
}

export function createChat(model: string): Chat {
  const now = Date.now();
  return { id: newId(), title: "New chat", model, createdAt: now, updatedAt: now, messages: [] };
}

export function createMessage(role: Message["role"], fields: Partial<Message> = {}): Message {
  return { id: newId(), role, content: "", createdAt: Date.now(), ...fields };
}

export function titleFrom(text: string): string {
  const line = text.trim().split("\n", 1)[0]?.replace(/\s+/g, " ") ?? "";
  if (!line) return "New chat";
  return line.length > 60 ? `${line.slice(0, 59).trimEnd()}…` : line;
}

/** The conversation as the API expects it. Replies that failed before any text are left out. */
export function toApiMessages(chat: Chat): ApiMessage[] {
  const messages: ApiMessage[] = chat.messages
    .filter((message) => message.role === "user" || message.content.trim() !== "")
    .map(({ role, content }) => ({ role, content }));
  if (chat.systemPrompt) messages.unshift({ role: "system", content: chat.systemPrompt });
  return messages;
}
