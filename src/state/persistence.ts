import type { Chat } from "@/lib/chat";
import { loadChats, storeChats } from "@/lib/storage/chats";
import { useChats } from "./chats";

/** Streaming changes a chat many times a second, so changes are saved together. */
const SAVE_DELAY = 400;

let saved = new Map<string, Chat>();
let timer: ReturnType<typeof setTimeout> | undefined;
let paused = false;

async function save() {
  clearTimeout(timer);
  timer = undefined;
  if (paused) return;
  const { chats } = useChats.getState();
  const next = new Map(chats.map((chat) => [chat.id, chat]));
  const changed = chats.filter((chat) => saved.get(chat.id) !== chat);
  const removed = [...saved.keys()].filter((id) => !next.has(id));
  if (!changed.length && !removed.length) return;
  const previous = saved;
  saved = next;
  try {
    await storeChats(changed, removed);
    useChats.setState({ saveFailed: false });
  } catch {
    saved = previous; // Everything unsaved is tried again with the next change.
    useChats.setState({ saveFailed: true });
  }
}

/** A reply that was still arriving when its tab closed can no longer continue. */
const settle = (chat: Chat): Chat =>
  chat.messages.some(({ status }) => status === "streaming")
    ? {
        ...chat,
        messages: chat.messages.map((message) =>
          message.status === "streaming" ? { ...message, status: "stopped" } : message,
        ),
      }
    : chat;

async function load() {
  if (timer !== undefined || useChats.getState().streaming.size > 0) return;
  try {
    const chats = (await loadChats()).map(settle);
    // Something changed while loading. Keep it, and add only the chats this tab does not know.
    const current = useChats.getState();
    const known = new Set(timer === undefined ? [] : current.chats.map(({ id }) => id));
    const merged = [
      ...current.chats.filter(({ id }) => known.has(id)),
      ...chats.filter(({ id }) => !known.has(id)),
    ];
    saved = new Map(chats.map((chat) => [chat.id, chat]));
    useChats.setState({ chats: merged, loaded: true });
  } catch {
    useChats.setState({ loaded: true, saveFailed: true });
  }
}

/** Stops saving, so that nothing is written back after the user deletes their data. */
export function stopSaving() {
  paused = true;
  clearTimeout(timer);
}

export function resumeSaving() {
  paused = false;
}

/** Loads saved chats and keeps them up to date. Returns a function that stops. */
export function startPersistence(): () => void {
  void load();
  const unsubscribe = useChats.subscribe((state, previous) => {
    if (state.chats !== previous.chats) timer ??= setTimeout(() => void save(), SAVE_DELAY);
  });
  const onVisibility = () => {
    // Save before the tab may be closed, and pick up changes from other tabs on return.
    if (document.visibilityState === "hidden") void save();
    else void load();
  };
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    unsubscribe();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
