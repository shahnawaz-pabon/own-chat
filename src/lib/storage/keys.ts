import { local, read, session, write } from "./browser";

/**
 * API keys. They stay in session storage, which the browser clears when the tab closes, unless the
 * user chose "Remember me". They are kept apart from other settings so nothing else can export them.
 */
const entry = (connectionId: string) => `key:${connectionId}`;

export function loadKey(connectionId: string): string | undefined {
  return read(session, entry(connectionId)) ?? read(local, entry(connectionId)) ?? undefined;
}

export function isKeyRemembered(connectionId: string): boolean {
  return read(local, entry(connectionId)) !== null;
}

export function saveKey(connectionId: string, key: string, remember: boolean) {
  const value = key.trim() || null;
  write(session, entry(connectionId), remember ? null : value);
  write(local, entry(connectionId), remember ? value : null);
}

export function deleteKey(connectionId: string) {
  saveKey(connectionId, "", false);
}
