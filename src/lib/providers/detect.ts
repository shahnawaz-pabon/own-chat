import { explain, scopeOf, type Failure } from "../errors";
import { PRESETS, type PresetId } from "./presets";
import type { ModelInfo } from "./types";

export interface LocalServer {
  preset: PresetId;
  name: string;
  baseUrl: string;
}

export type Detected = LocalServer &
  ({ state: "ready"; models: ModelInfo[] } | { state: "blocked"; failure: Failure });

/** The usual addresses of local servers. Nothing else is ever checked. */
export const LOCAL_SERVERS: LocalServer[] = [
  { preset: "ollama", name: PRESETS.ollama.name, baseUrl: PRESETS.ollama.baseUrl },
  { preset: "lmstudio", name: PRESETS.lmstudio.name, baseUrl: PRESETS.lmstudio.baseUrl },
  // The usual address of vLLM. Other tools use this port too, so the app does not guess the name.
  { preset: "custom", name: "localhost:8000", baseUrl: "http://localhost:8000/v1" },
];

/**
 * Whether the page itself runs on this computer. Only then are local servers checked without asking,
 * because browsers show a permission request when a public site does this.
 */
export const isLocalPage = ({ protocol, origin }: Pick<Location, "protocol" | "origin">) =>
  protocol === "file:" || scopeOf(origin) === "loopback";

async function check(
  server: LocalServer,
  signal: AbortSignal,
  timeout: number,
): Promise<Detected | null> {
  const { preset, baseUrl } = server;
  try {
    const models = await PRESETS[preset].adapter.listModels(
      { baseUrl },
      AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
    );
    // Without models there is nothing to connect to, and it may not be a chat server at all.
    return models.length ? { ...server, state: "ready", models } : null;
  } catch (error) {
    // Only a failed request can mean that the server refuses this page. An unknown server that
    // refuses it could be anything, so it is left out.
    if (signal.aborted || preset === "custom" || !(error instanceof TypeError)) return null;
    const failure = await explain(error, server);
    return failure.kind === "cors" ? { ...server, state: "blocked", failure } : null;
  }
}

/** Asks the usual local addresses for their models. Servers that are not running are left out. */
export async function detectLocalServers(signal: AbortSignal, timeout: number) {
  const results = await Promise.all(LOCAL_SERVERS.map((server) => check(server, signal, timeout)));
  return results.filter((result) => result !== null);
}

/** The model to offer first. Embedding models cannot chat. */
export const suggestLocalModel = (models: ModelInfo[]) =>
  (models.find(({ id }) => !/embed/i.test(id)) ?? models[0])?.id ?? "";
