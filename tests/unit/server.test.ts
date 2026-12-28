// @vitest-environment node
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { request as httpRequest, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createStaticServer } from "../../cli/server.mjs";

let server: Server;
let port: number;

/** Sends the path exactly as written, without the clean-up fetch() applies. */
function get(path: string, method = "GET") {
  return new Promise<{ status: number; body: string; headers: Record<string, unknown> }>(
    (resolve, reject) => {
      httpRequest({ port, host: "127.0.0.1", path, method }, (res) => {
        let body = "";
        res.on("data", (chunk) => (body += String(chunk)));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body, headers: res.headers }));
      })
        .on("error", reject)
        .end();
    },
  );
}

beforeAll(async () => {
  const dir = await mkdtemp(join(tmpdir(), "own-chat-"));
  await mkdir(join(dir, "app"));
  await mkdir(join(dir, "app-private"));
  await writeFile(join(dir, "secret.txt"), "secret");
  await writeFile(join(dir, "app-private", "secret.txt"), "secret");
  await writeFile(join(dir, "app", "index.html"), "home");
  await writeFile(join(dir, "app", "404.html"), "missing");
  server = createStaticServer({ root: join(dir, "app") });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => server.close());

describe("static server", () => {
  it("serves the app with security headers", async () => {
    const res = await get("/");
    expect(res).toMatchObject({ status: 200, body: "home" });
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
  });

  it.each([
    "/../secret.txt",
    "/%2e%2e/secret.txt",
    "/..%2fsecret.txt",
    "/..%5csecret.txt",
    "/../app-private/secret.txt",
    "//../secret.txt",
    "/%00",
    "/%E0%A4%A",
  ])("does not serve files outside the app: %s", async (path) => {
    const res = await get(path);
    expect(res.status).toBe(404);
    expect(res.body).not.toContain("secret");
  });

  it("compresses text when the browser accepts it", async () => {
    const res = await fetch(`http://127.0.0.1:${port}/`);
    expect(res.headers.get("content-encoding")).toBe("gzip");
    expect(await res.text()).toBe("home");
    expect((await get("/")).headers["content-encoding"]).toBeUndefined();
  });

  it("rejects methods other than GET and HEAD", async () => {
    expect((await get("/", "POST")).status).toBe(405);
    expect(await get("/", "HEAD")).toMatchObject({ status: 200, body: "" });
  });
});
