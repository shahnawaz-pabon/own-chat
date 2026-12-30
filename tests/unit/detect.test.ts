import { afterEach, describe, expect, it, vi } from "vitest";
import {
  detectLocalServers,
  isLocalPage,
  LOCAL_SERVERS,
  suggestLocalModel,
} from "@/lib/providers/detect";

const OLLAMA = "http://localhost:11434/v1/models";
const LM_STUDIO = "http://localhost:1234/v1/models";
const VLLM = "http://localhost:8000/v1/models";

type Answer = (init?: RequestInit) => Response | Promise<Response>;

/** Answers only the given addresses. Everything else behaves like a port nobody listens on. */
function network(answers: Record<string, Answer>) {
  const mock = vi.fn((url: string, init?: RequestInit) => {
    const answer = answers[url];
    return answer
      ? Promise.resolve(answer(init))
      : Promise.reject<Response>(new TypeError("Failed to fetch"));
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

const models = (...ids: string[]) => Response.json({ data: ids.map((id) => ({ id })) });
/** Runs, but refuses this page: only a request without the CORS check gets through. */
const blocked: Answer = (init) =>
  init?.mode === "no-cors" ? new Response() : Promise.reject(new TypeError("Failed to fetch"));
const detect = (signal = new AbortController().signal, timeout = 1000) =>
  detectLocalServers(signal, timeout);

afterEach(() => vi.unstubAllGlobals());

describe("detectLocalServers", () => {
  it("finds running servers with their models", async () => {
    network({ [OLLAMA]: () => models("llama3.2"), [VLLM]: () => models("a", "b") });
    expect(await detect()).toMatchObject([
      { preset: "ollama", state: "ready", models: [{ id: "llama3.2" }] },
      { preset: "custom", state: "ready", models: [{ id: "a" }, { id: "b" }] },
    ]);
  });

  it("contacts only the three local addresses, without a key", async () => {
    const mock = network({});
    expect(await detect()).toEqual([]);
    expect(new Set(mock.mock.calls.map(([url]) => url))).toEqual(
      new Set([OLLAMA, LM_STUDIO, VLLM]),
    );
    for (const [, init] of mock.mock.calls) {
      expect(new Headers(init?.headers).has("Authorization")).toBe(false);
    }
    expect(LOCAL_SERVERS).toHaveLength(3);
  });

  it("explains a known server that does not allow this page", async () => {
    network({ [OLLAMA]: blocked });
    expect(await detect()).toMatchObject([
      { preset: "ollama", state: "blocked", failure: { kind: "cors" } },
    ]);
  });

  it("ignores blocked or unrelated servers on a shared port", async () => {
    network({ [VLLM]: blocked, [LM_STUDIO]: () => new Response("<!doctype html>") });
    expect(await detect()).toEqual([]);
  });

  it("ignores servers without models and servers that answer with an error", async () => {
    network({ [OLLAMA]: () => models(), [LM_STUDIO]: () => new Response("", { status: 500 }) });
    expect(await detect()).toEqual([]);
  });

  it("gives up on a server that never answers", async () => {
    network({
      [OLLAMA]: (init) =>
        new Promise((_, reject) => {
          const signal = init?.signal;
          signal?.addEventListener("abort", () => reject(signal.reason as Error));
        }),
      [LM_STUDIO]: () => models("found"),
    });
    expect(await detect(undefined, 20)).toMatchObject([{ preset: "lmstudio" }]);
  });
});

it.each([
  ["http://localhost:4141/", true],
  ["http://127.0.0.1:4141/", true],
  ["file:///home/me/own-chat.html", true],
  ["https://shahnawaz-pabon.github.io/own-chat/", false],
  ["http://192.168.1.5/", false],
])("checks %s without asking: %s", (url, expected) => {
  expect(isLocalPage(new URL(url))).toBe(expected);
});

it("offers a chat model before an embedding model", () => {
  const list = ["nomic-embed-text", "llama3.2"].map((id) => ({ id, name: id }));
  expect(suggestLocalModel(list)).toBe("llama3.2");
  expect(suggestLocalModel(list.slice(0, 1))).toBe("nomic-embed-text");
});
