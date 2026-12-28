import { deleteDB } from "idb";
import { DATABASE, local, PREFIX, session } from "./browser";

/** Removes every key, setting and chat the app has stored in this browser. */
export async function deleteAllData() {
  for (const storage of [session, local]) {
    try {
      const area = storage();
      const names = Array.from({ length: area.length }, (_, index) => area.key(index));
      for (const name of names) if (name?.startsWith(PREFIX)) area.removeItem(name);
    } catch {
      // Blocked storage has nothing to delete.
    }
  }
  await deleteDB(DATABASE);
}
