// @vitest-environment node
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { normalizeBaseUrl, openAICompatible } from "@/lib/providers/openai-compatible";
import { ApiError, InterruptedError, type ChatDelta } from "@/lib/providers/types";
import { createMockServer } from "../mock-llm.mjs";

const server = createMockServer();
let baseUrl: string;

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
});
afterAll(() => server.close());
afterEach(() => vi.unstubAllGlobals());

const chat = (content: string, signal?: AbortSignal) =>
  openAICompatible.streamChat(
    { baseUrl },
    { model: "mock/text", messages: [{ role: "user", content }], temperature: 0.2 },
    signal,
  );
const join = (deltas: ChatDelta[], key: "text" | "reasoning") =>
  deltas.map((delta) => delta[key] ?? "").join("");

describe("openAICompatible", () => {
  it("lists models and whether they accept images", async () => {
    expect(await openAICompatible.listModels({ baseUrl })).toEqual([
      { id: "mock/text", name: "Mock Text", images: false, contextLength: undefined },
      { id: "mock/vision", name: "Mock Vision", images: true, contextLength: undefined },
    ]);
  });

  it("streams text and reasoning", async () => {
    const deltas = await Array.fromAsync(chat("/reasoning"));
    expect(join(deltas, "text")).toBe("Hello from the mock model.");
    expect(join(deltas, "reasoning")).toBe("Thinking about it.");
  });

  it("sends only the options that are set", async () => {
    const body = JSON.parse(join(await Array.fromAsync(chat("/echo")), "text"));
    expect(body.options).toEqual({ model: "mock/text", temperature: 0.2 });
  });

  it("reports the status, message and retry delay of a failure", async () => {
    await expect(Array.fromAsync(chat("/error 429"))).rejects.toMatchObject({
      status: 429,
      message: "Mock failure",
      retryAfter: 7,
    });
    await expect(
      openAICompatible.listModels({ baseUrl, apiKey: "bad-key" }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("fails when the connection drops mid-reply", async () => {
    await expect(Array.fromAsync(chat("/break"))).rejects.toBeInstanceOf(InterruptedError);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    const run = async () => {
      for await (const _ of chat("/slow", controller.signal)) controller.abort();
    };
    await expect(run()).rejects.toMatchObject({ name: "AbortError" });
  });

  it("reports an error sent inside the stream", async () => {
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response('data: {"error":{"code":429,"message":"Slow down"}}\n\n', {
          headers: { "Content-Type": "text/event-stream" },
        }),
    );
    await expect(Array.fromAsync(chat("hi"))).rejects.toMatchObject({ status: 429 });
  });

  it("reports an error sent with status 200 instead of a stream", async () => {
    await expect(Array.fromAsync(chat("/error 200"))).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      message: "Mock failure",
    });
  });

  it("accepts a complete answer from a server that ignores streaming", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ choices: [{ message: { content: "ok" } }] }),
    );
    expect(join(await Array.fromAsync(chat("hi")), "text")).toBe("ok");
  });
});

describe("normalizeBaseUrl", () => {
  it.each([
    [" https://api.deepseek.com/ ", "https://api.deepseek.com"],
    ["localhost:8000/v1", "http://localhost:8000/v1"],
    ["https://x.test/v1/chat/completions", "https://x.test/v1"],
    ["https://user:pass@x.test/v1?key=1#a", "https://x.test/v1"],
  ])("%s", (input, expected) => expect(normalizeBaseUrl(input)).toBe(expected));

  it.each(["", "ftp://x.test", "javascript:alert(1)"])("rejects %j", (input) => {
    expect(() => normalizeBaseUrl(input)).toThrow();
  });
});
