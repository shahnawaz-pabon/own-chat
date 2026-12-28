/** Prefix of every browser storage entry the app creates. */
export const PREFIX = "own-chat:";

export const DATABASE = "own-chat";

/** Storage access can throw when the browser blocks it, so failures read as "nothing saved". */
export function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(PREFIX + key);
  } catch {
    return null;
  }
}

/** Saves a value, or removes it when it is null. Returns false when the browser refused. */
export function write(storage: () => Storage, key: string, value: string | null): boolean {
  try {
    if (value === null) storage().removeItem(PREFIX + key);
    else storage().setItem(PREFIX + key, value);
    return true;
  } catch {
    return false;
  }
}

export const session = () => sessionStorage;
export const local = () => localStorage;
