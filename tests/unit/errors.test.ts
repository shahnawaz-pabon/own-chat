import { describe, expect, it } from "vitest";
import {
  explain,
  explainApiError,
  explainNetworkFailure,
  formatWait,
  scopeOf,
  type NetworkFacts,
} from "@/lib/errors";
import { ApiError, InterruptedError } from "@/lib/providers/types";

const facts: NetworkFacts = {
  online: true,
  pageOrigin: "https://chat.test",
  reachable: false,
  localNetworkDenied: false,
};
const ollama = { preset: "ollama", baseUrl: "http://localhost:11434/v1" } as const;
const custom = { preset: "custom", baseUrl: "http://example.com/v1" } as const;

describe("network failures", () => {
  it.each([
    ["offline", custom, { online: false }],
    ["mixed-content", custom, {}],
    ["unreachable", { ...custom, baseUrl: "https://example.com/v1" }, {}],
    ["unreachable", ollama, { pageOrigin: "http://localhost:4000" }],
    ["local-network", ollama, {}],
    ["local-network", ollama, { online: false }],
    [
      "local-network",
      { ...custom, baseUrl: "http://192.168.1.5/v1" },
      { localNetworkDenied: true },
    ],
    ["cors", ollama, { reachable: true }],
  ] as const)("explains %s", (kind, context, changed) => {
    const failure = explainNetworkFailure(context, { ...facts, ...changed });
    expect(failure.kind).toBe(kind);
    expect(failure.help).not.toBe("");
  });

  it("gives the exact command that lets Ollama accept this site", () => {
    expect(explainNetworkFailure(ollama, { ...facts, reachable: true }).fix).toBe(
      "OLLAMA_ORIGINS=https://chat.test ollama serve",
    );
  });

  it.each(["null", "file://"])("does not suggest allowing a page from disk (%s)", (pageOrigin) => {
    const changed = { ...facts, pageOrigin, reachable: true };
    expect(explainNetworkFailure(ollama, changed).fix).toBe("npx own-chat");
    expect(explainNetworkFailure(custom, changed).fix).toBe(`--allowed-origins '["null"]'`);
  });
});

describe("API failures", () => {
  it.each([
    [401, "invalid-key"],
    [402, "no-credit"],
    [403, "forbidden"],
    [404, "not-found"],
    [413, "too-long"],
    [429, "rate-limit"],
    [503, "server"],
    [422, "unknown"],
  ])("explains status %i as %s", (status, kind) => {
    const failure = explainApiError(new ApiError(status, "Server text"), "openrouter");
    expect(failure).toMatchObject({ kind, detail: "Server text" });
    expect(failure.help).not.toBe("");
  });

  it("recognises a full context window in a 400 response", () => {
    const error = new ApiError(400, "This model's maximum context length is 8192 tokens");
    expect(explainApiError(error, "custom").kind).toBe("too-long");
  });

  it("says how long to wait", () => {
    expect(explainApiError(new ApiError(429, "", 30), "openrouter").help).toContain("30 seconds");
    expect([1, 600, 36_000].map(formatWait)).toEqual(["1 second", "10 minutes", "10 hours"]);
  });

  it("explains a reply that was cut off", async () => {
    expect((await explain(new InterruptedError(), custom)).kind).toBe("interrupted");
  });

  it("explains an address that returns a web page", async () => {
    expect((await explain(new SyntaxError("<"), custom)).title).toContain("did not answer");
  });
});

describe("scopeOf", () => {
  it.each([
    ["http://localhost:1234", "loopback"],
    ["http://127.0.0.1", "loopback"],
    ["http://[::1]:80", "loopback"],
    ["http://192.168.0.2", "local"],
    ["http://172.20.0.2", "local"],
    ["http://nas.local", "local"],
    ["http://172.40.0.2", "public"],
    ["http://localhost.evil.test", "public"],
  ])("%s is %s", (url, scope) => expect(scopeOf(url)).toBe(scope));
});
