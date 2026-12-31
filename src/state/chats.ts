import { create } from "zustand";
import {
  addUsage,
  createChat,
  createMessage,
  titleFrom,
  toApiMessages,
  type Chat,
  type ChatOptions,
  type Message,
} from "@/lib/chat";
import type { Attachment } from "@/lib/attachments";
import { explain } from "@/lib/errors";
import type { Usage } from "@/lib/providers/types";
import { splitThinking } from "@/lib/stream/think";
import { findModel } from "./models";
import { connect, useConnections } from "./connections";

/** How often streamed text is drawn. Faster than this costs work without looking smoother. */
const DRAW_INTERVAL = 60;

interface ChatStore {
  chats: Chat[];
  /** Null while a new, still empty chat is shown. */
  currentId: string | null;
  /** The chats that are receiving a reply. */
  streaming: ReadonlySet<string>;
  /** The saved chats have been read. */
  loaded: boolean;
  /** The browser refused to save. */
  saveFailed: boolean;
  /** Options for the chat that has not been started yet. */
  draft: ChatOptions;
  open: (id: string | null) => void;
  /** Changes the open chat's model, or the default model while no chat is open. */
  chooseModel: (model: string) => void;
  setOptions: (options: ChatOptions) => void;
  rename: (id: string, title: string) => void;
  remove: (id: string) => void;
  send: (text: string, attachments?: Attachment[]) => void;
  stop: (chatId: string) => void;
  /** Replaces a reply, and everything after it, with a new one. */
  regenerate: (chatId: string, messageId: string) => void;
  /** Changes a sent message and continues the chat from there. */
  edit: (chatId: string, messageId: string, text: string) => void;
}

const controllers = new Map<string, AbortController>();

const activeConnection = () => {
  const { connections, activeId } = useConnections.getState();
  return connections.find(({ id }) => id === activeId);
};

export const useChats = create<ChatStore>()((set, get) => {
  const find = (id: string) => get().chats.find((chat) => chat.id === id);

  const update = (id: string, change: (chat: Chat) => Chat) =>
    set(({ chats }) => ({ chats: chats.map((chat) => (chat.id === id ? change(chat) : chat)) }));

  const updateMessage = (chatId: string, messageId: string, fields: Partial<Message>) =>
    update(chatId, (chat) => ({
      ...chat,
      messages: chat.messages.map((message) =>
        message.id === messageId ? { ...message, ...fields } : message,
      ),
    }));

  /** Asks the model to continue the chat and streams its reply into a new message. */
  const reply = async (chatId: string) => {
    const chat = find(chatId);
    const connection = activeConnection();
    if (!chat || !connection || controllers.has(chatId)) return;

    const controller = new AbortController();
    controllers.set(chatId, controller);
    const message = createMessage("assistant", { model: chat.model, status: "streaming" });
    update(chatId, (current) => ({
      ...current,
      updatedAt: Date.now(),
      messages: [...current.messages, message],
    }));
    set(({ streaming }) => ({ streaming: new Set(streaming).add(chatId) }));

    let raw = "";
    let separate = "";
    /** Reasoning arrives in its own field or inside the reply, depending on the server. */
    const written = () => {
      const { reasoning, answer } = splitThinking(raw);
      return { content: answer, reasoning: separate + reasoning || undefined };
    };
    let truncated = false;
    let filtered = false;
    let usage: Usage | undefined;
    let drawnAt = 0;
    let result: Partial<Message> = { status: undefined };

    try {
      const { adapter, endpoint } = connect(connection);
      const request = {
        model: chat.model,
        messages: toApiMessages(chat, findModel(connection.id, chat.model)?.images !== false),
        temperature: chat.temperature,
        maxTokens: chat.maxTokens,
      };
      for await (const delta of adapter.streamChat(endpoint, request, controller.signal)) {
        raw += delta.text ?? "";
        separate += delta.reasoning ?? "";
        truncated ||= delta.finishReason === "length";
        filtered ||= delta.finishReason === "content_filter";
        usage = delta.usage ?? usage;
        if (Date.now() - drawnAt >= DRAW_INTERVAL) {
          drawnAt = Date.now();
          updateMessage(chatId, message.id, written());
        }
      }
    } catch (error) {
      result = controller.signal.aborted
        ? { status: "stopped" }
        : {
            status: "failed",
            failure: await explain(error, connection),
          };
    } finally {
      controllers.delete(chatId);
      updateMessage(chatId, message.id, {
        ...written(),
        truncated: truncated || undefined,
        filtered: filtered || undefined,
        ...result,
      });
      const spent = usage;
      if (spent)
        update(chatId, (current) => ({ ...current, usage: addUsage(current.usage, spent) }));
      set(({ streaming }) => {
        const next = new Set(streaming);
        next.delete(chatId);
        return { streaming: next };
      });
    }
  };

  /** Cuts the chat at a message, optionally adding a changed version of it, then asks again. */
  const restart = (chatId: string, messageId: string, replacement: Message[]) => {
    if (controllers.has(chatId)) return;
    update(chatId, (chat) => {
      const index = chat.messages.findIndex(({ id }) => id === messageId);
      return index < 0
        ? chat
        : { ...chat, messages: [...chat.messages.slice(0, index), ...replacement] };
    });
    void reply(chatId);
  };

  return {
    chats: [],
    currentId: null,
    streaming: new Set(),

    draft: {},
    loaded: false,
    saveFailed: false,

    open: (currentId) => set({ currentId }),

    chooseModel: (model) => {
      const { currentId } = get();
      if (currentId) update(currentId, (chat) => ({ ...chat, model }));
      else useConnections.getState().setModel(model);
    },

    setOptions: (options) => {
      const { currentId } = get();
      if (currentId) update(currentId, (chat) => ({ ...chat, ...options }));
      else set({ draft: options });
    },

    rename: (id, title) => {
      const name = title.trim();
      if (name) update(id, (chat) => ({ ...chat, title: name }));
    },

    remove: (id) => {
      controllers.get(id)?.abort();
      set(({ chats, currentId }) => ({
        chats: chats.filter((chat) => chat.id !== id),
        currentId: currentId === id ? null : currentId,
      }));
    },

    send: (text, attachments = []) => {
      const connection = activeConnection();
      const { currentId } = get();
      if (
        !connection ||
        (!text.trim() && !attachments.length) ||
        (currentId && controllers.has(currentId))
      )
        return;
      const chat = (currentId && find(currentId)) || {
        ...createChat(connection.model),
        ...get().draft,
      };
      const next: Chat = {
        ...chat,
        title: chat.messages.length ? chat.title : titleFrom(text || (attachments[0]?.name ?? "")),
        updatedAt: Date.now(),
        messages: [
          ...chat.messages,
          createMessage("user", {
            content: text.trim(),
            attachments: attachments.length ? attachments : undefined,
          }),
        ],
      };
      set(({ chats }) => ({
        chats: [next, ...chats.filter(({ id }) => id !== chat.id)],
        currentId: chat.id,
        draft: {},
      }));
      void reply(chat.id);
    },

    stop: (chatId) => controllers.get(chatId)?.abort(),

    regenerate: (chatId, messageId) => restart(chatId, messageId, []),

    edit: (chatId, messageId, text) => {
      const original = find(chatId)?.messages.find(({ id }) => id === messageId);
      if (!original || (!text.trim() && !original.attachments)) return;
      restart(chatId, messageId, [
        createMessage("user", { ...original, content: text.trim(), createdAt: Date.now() }),
      ]);
    },
  };
});

export const useCurrentChat = () =>
  useChats(({ chats, currentId }) => chats.find(({ id }) => id === currentId));
