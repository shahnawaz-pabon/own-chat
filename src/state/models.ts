import { create } from "zustand";
import { explain, type Failure } from "@/lib/errors";
import type { ModelInfo } from "@/lib/providers/types";
import type { Connection } from "@/lib/storage/connections";
import { connect } from "./connections";

export type ModelList =
  | { state: "loading" }
  | { state: "ready"; models: ModelInfo[] }
  | { state: "failed"; failure: Failure };

interface ModelStore {
  lists: Record<string, ModelList>;
  load: (connection: Connection, refresh?: boolean) => Promise<void>;
}

/** The models each connection offers, loaded once per visit. */
export const useModels = create<ModelStore>()((set, get) => {
  const put = (id: string, list: ModelList) =>
    set(({ lists }) => ({ lists: { ...lists, [id]: list } }));

  return {
    lists: {},
    load: async (connection, refresh = false) => {
      const current = get().lists[connection.id];
      if (current?.state === "loading" || (current?.state === "ready" && !refresh)) return;
      put(connection.id, { state: "loading" });
      try {
        const { adapter, endpoint } = connect(connection);
        const models = await adapter.listModels(endpoint, AbortSignal.timeout(20_000));
        put(connection.id, { state: "ready", models });
      } catch (error) {
        put(connection.id, { state: "failed", failure: await explain(error, connection) });
      }
    },
  };
});

export function useModelInfo(connectionId: string, model: string): ModelInfo | undefined {
  return useModels(({ lists }) => {
    const list = lists[connectionId];
    return list?.state === "ready" ? list.models.find(({ id }) => id === model) : undefined;
  });
}
