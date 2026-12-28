// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handle, type DemoEnv } from "../src/handler";

const ORIGIN = "https://demo.test";
const upstream = vi.fn<typeof fetch>();
let used: number;
let visitorAllowed: boolean;
let env: DemoEnv;

beforeEach(() => {
  used = 0;
  visitorAllowed = true;
  env = {
    OPENROUTER_API_KEY: "top-secret",
    ALLOWED_ORIGINS: `${ORIGIN}, https://other.test`,
    DAILY_LIMIT: "2",
    MAX_TOKENS: "100",
    MAX_BODY_BYTES: "2000",
    VISITOR_LIMIT: { limit: async () => ({ success: visitorAllowed }) },
    DAILY_COUNT: { getByName: () => ({ take: async (limit) => used++ < limit }) },
  };
  upstream.mockReset();
  upstream.mockImplementation(
    async () =>
      new Response("data: hello\n\n", { headers: { "Content-Type": "text/event-stream" } }),
  );
  vi.stubGlobal("fetch", upstream);
});
afterEach(() => vi.unstubAllGlobals());

const valid = { model: "vendor/model:free", messages: [{ role: "user", content: "Hi" }] };
const chat = (body: unknown = valid, origin: string | null = ORIGIN) =>
  handle(
    new Request("https://worker.test/v1/chat/completions", {
      method: "POST",
      headers: origin ? { Origin: origin } : {},
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  );
const sent = (): unknown => {
  const body = upstream.mock.calls[0]?.[1]?.body;
  return typeof body === "string" ? JSON.parse(body) : undefined;
};

describe("the demo Worker", () => {
  it("streams the reply and never reveals the key", async () => {
    const response = await chat();
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(await response.text()).toBe("data: hello\n\n");
    expect(JSON.stringify([...response.headers])).not.toContain("top-secret");
  });

  it.each([null, "https://evil.test", "https://demo.test.evil.test", "null"])(
    "refuses the origin %s",
    async (origin) => {
      const response = await chat(valid, origin);
      expect(response.status).toBe(403);
      expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
      expect(upstream).not.toHaveBeenCalled();
    },
  );

  it.each([
    [{ ...valid, model: "vendor/model" }, 403],
    [{ ...valid, model: ["vendor/model:free"] }, 403],
    [{ ...valid, model: "vendor/paid?x=:free" }, 403],
    [{ ...valid, messages: [] }, 400],
    [{ ...valid, messages: [{ role: "tool", content: "x" }] }, 400],
    [{ ...valid, messages: [{ role: "user", content: [{ type: "image_url" }] }] }, 400],
    ["not json", 400],
    [{ ...valid, messages: [{ role: "user", content: "x".repeat(3000) }] }, 413],
  ])("refuses a bad request %#, without using up the day", async (body, status) => {
    expect((await chat(body)).status).toBe(status);
    expect(upstream).not.toHaveBeenCalled();
    expect(used).toBe(0);
  });

  it("limits the number of messages", async () => {
    env.MAX_BODY_BYTES = "100000";
    const messages = Array(51).fill(valid.messages[0]);
    expect((await chat({ ...valid, messages })).status).toBe(400);
  });

  it("forwards only supported fields, and caps tokens and price", async () => {
    await chat({ ...valid, max_tokens: 9999, plugins: [{ id: "web" }], models: ["vendor/paid"] });
    expect(sent()).toEqual({
      ...valid,
      max_tokens: 100,
      stream: true,
      provider: { max_price: { prompt: 0, completion: 0, request: 0 } },
    });
  });

  it("limits each visitor", async () => {
    visitorAllowed = false;
    const response = await chat();
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(used).toBe(0);
  });

  it("stops for everyone at the daily limit", async () => {
    await chat();
    await chat();
    const response = await chat();
    expect(response.status).toBe(429);
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  it.each([
    [401, 503],
    [402, 503],
    [429, 429],
    [500, 502],
  ])("turns an upstream %i into %i without its details", async (from, to) => {
    upstream.mockImplementation(async () => new Response("key top-secret", { status: from }));
    const response = await chat();
    expect(response.status).toBe(to);
    expect(await response.text()).not.toContain("top-secret");
  });

  it("lists only free models", async () => {
    const data = [
      { id: "a/free:free", name: "A" },
      { id: "b/paid", name: "B" },
    ];
    upstream.mockImplementation(async () => Response.json({ data }));
    const request = new Request("https://worker.test/v1/models", { headers: { Origin: ORIGIN } });
    const body = await (await handle(request, env)).json<{ data: { id: string }[] }>();
    expect(body.data.map(({ id }) => id)).toEqual(["a/free:free"]);
  });
});
