import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Chat } from "../chat";
import { DATABASE } from "./browser";

interface Schema extends DBSchema {
  chats: { key: string; value: Chat };
}

let database: Promise<IDBPDatabase<Schema>> | undefined;

function open() {
  database ??= openDB<Schema>(DATABASE, 1, {
    upgrade(db) {
      db.createObjectStore("chats", { keyPath: "id" });
    },
    // Another tab is deleting or upgrading the data, so get out of its way.
    blocking: (_current, _next, event) => {
      if (event.target instanceof IDBDatabase) event.target.close();
      database = undefined;
    },
    terminated: () => {
      database = undefined;
    },
  }).catch((error: unknown) => {
    database = undefined;
    throw error;
  });
  return database;
}

/** All saved chats, newest first. */
export async function loadChats(): Promise<Chat[]> {
  const chats = await (await open()).getAll("chats");
  return chats.toSorted((a, b) => b.updatedAt - a.updatedAt);
}

export async function storeChats(changed: Chat[], removed: string[]) {
  const transaction = (await open()).transaction("chats", "readwrite");
  await Promise.all([
    ...changed.map((chat) => transaction.store.put(chat)),
    ...removed.map((id) => transaction.store.delete(id)),
    transaction.done,
  ]);
}
