import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { loadConnections, saveConnections, type Connection } from "@/lib/storage/connections";
import { deleteAllData } from "@/lib/storage/delete-all";
import { deleteKey, isKeyRemembered, loadKey, saveKey } from "@/lib/storage/keys";

const connection: Connection = {
  id: "a",
  preset: "ollama",
  name: "Ollama",
  baseUrl: "http://localhost:11434/v1",
  model: "llama3",
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("keys", () => {
  it("keeps a key for the session only by default", () => {
    saveKey("a", " secret ", false);
    expect(loadKey("a")).toBe("secret");
    expect(JSON.stringify({ ...localStorage })).not.toContain("secret");
  });

  it("moves the key when Remember me changes", () => {
    saveKey("a", "secret", true);
    expect(isKeyRemembered("a")).toBe(true);
    saveKey("a", "secret", false);
    expect(isKeyRemembered("a")).toBe(false);
    expect(loadKey("a")).toBe("secret");
  });

  it("deletes a key from both places", () => {
    saveKey("a", "secret", true);
    deleteKey("a");
    expect(loadKey("a")).toBeUndefined();
  });
});

describe("connections", () => {
  it("round-trips and never includes a key", () => {
    saveKey("a", "secret", false);
    saveConnections({ connections: [connection], activeId: "a" });
    expect(loadConnections()).toEqual({ connections: [connection], activeId: "a" });
    expect(JSON.stringify({ ...localStorage })).not.toContain("secret");
  });

  it.each(["not json", "null", '{"connections":[{"id":1}]}', '{"connections":5}'])(
    "ignores damaged data: %s",
    (saved) => {
      localStorage.setItem("own-chat:connections", saved);
      expect(loadConnections()).toEqual({ connections: [], activeId: null });
    },
  );
});

describe("deleteAllData", () => {
  it("removes only this app's entries", async () => {
    saveKey("a", "secret", true);
    saveKey("b", "secret", false);
    saveConnections({ connections: [connection], activeId: "a" });
    localStorage.setItem("another-app", "keep");
    await deleteAllData();
    expect({ ...localStorage }).toEqual({ "another-app": "keep" });
    expect(sessionStorage).toHaveLength(0);
  });
});
