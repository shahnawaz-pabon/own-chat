import { create } from "zustand";
import { PRESETS } from "@/lib/providers/presets";
import type { Endpoint, ProviderAdapter } from "@/lib/providers/types";
import {
  loadConnections,
  saveConnections,
  type Connection,
  type ConnectionState,
} from "@/lib/storage/connections";
import { deleteKey, loadKey, saveKey } from "@/lib/storage/keys";

interface ConnectionStore extends ConnectionState {
  /** False until the saved connections have been read, which only happens in the browser. */
  ready: boolean;
  load: () => void;
  save: (connection: Connection, key: string, remember: boolean) => void;
  remove: (id: string) => void;
  activate: (id: string) => void;
  /** Sets the model that new chats on the active connection start with. */
  setModel: (model: string) => void;
}

export const useConnections = create<ConnectionStore>()((set, get) => {
  const commit = (state: ConnectionState) => {
    saveConnections(state);
    set(state);
  };

  return {
    ready: false,
    connections: [],
    activeId: null,

    load: () => {
      set({ ...loadConnections(), ready: true });
      delete document.documentElement.dataset.returning;
    },

    save: (connection, key, remember) => {
      saveKey(connection.id, key, remember);
      const { connections } = get();
      const exists = connections.some(({ id }) => id === connection.id);
      commit({
        connections: exists
          ? connections.map((item) => (item.id === connection.id ? connection : item))
          : [...connections, connection],
        activeId: connection.id,
      });
    },

    remove: (id) => {
      deleteKey(id);
      const connections = get().connections.filter((item) => item.id !== id);
      const activeId = get().activeId === id ? (connections[0]?.id ?? null) : get().activeId;
      commit({ connections, activeId });
    },

    setModel: (model) => {
      const { connections, activeId } = get();
      commit({
        connections: connections.map((item) => (item.id === activeId ? { ...item, model } : item)),
        activeId,
      });
    },

    activate: (activeId) => commit({ connections: get().connections, activeId }),
  };
});

export const useActiveConnection = () =>
  useConnections(({ connections, activeId }) => connections.find(({ id }) => id === activeId));

export function connect(connection: Connection): { adapter: ProviderAdapter; endpoint: Endpoint } {
  return {
    adapter: PRESETS[connection.preset].adapter,
    endpoint: { baseUrl: connection.baseUrl, apiKey: loadKey(connection.id) },
  };
}
