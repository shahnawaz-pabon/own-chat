import { isPresetId, type PresetId } from "../providers/presets";
import { local, read, write } from "./browser";

export interface Connection {
  id: string;
  preset: PresetId;
  name: string;
  baseUrl: string;
  /** The model new chats start with. */
  model: string;
  /** The user says this server's models accept images, for servers that do not report it. */
  allowImages?: boolean;
}

export interface ConnectionState {
  connections: Connection[];
  activeId: string | null;
}

function isConnection(value: unknown): value is Connection {
  if (typeof value !== "object" || value === null) return false;
  const text = (key: string) => typeof Reflect.get(value, key) === "string";
  return (
    text("id") &&
    text("name") &&
    text("baseUrl") &&
    text("model") &&
    isPresetId(Reflect.get(value, "preset"))
  );
}

export function loadConnections(): ConnectionState {
  try {
    const saved: unknown = JSON.parse(read(local, "connections") ?? "null");
    if (typeof saved !== "object" || saved === null) throw new TypeError("Nothing saved");
    const list: unknown = Reflect.get(saved, "connections");
    const connections = Array.isArray(list) ? list.filter(isConnection) : [];
    const activeId: unknown = Reflect.get(saved, "activeId");
    const active = connections.find(({ id }) => id === activeId) ?? connections[0];
    return { connections, activeId: active?.id ?? null };
  } catch {
    return { connections: [], activeId: null };
  }
}

export function saveConnections(state: ConnectionState) {
  write(local, "connections", JSON.stringify(state));
}
