/**
 * Packs the npm package, installs the packed file somewhere else and runs it, as `npx` would.
 * Needs a finished build in `out/`.
 */
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../cli", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "own-chat-package-"));
const bin = join(folder, "node_modules/.bin/own-chat");
const npm = (args, cwd) => execFileSync("npm", args, { cwd, encoding: "utf8", stdio: "pipe" });

/** Starts the command and resolves with its address and a function that stops it. */
function start(...args) {
  const child = spawn(bin, args, { stdio: "pipe" });
  return new Promise((resolve, reject) => {
    let output = "";
    const read = (chunk) => {
      output += chunk;
      const url = /http:\/\/localhost:\d+/.exec(output)?.[0];
      if (output.includes("is running") && url) resolve({ url, stop: () => child.kill() });
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.on("exit", (code) => reject(Object.assign(new Error(output), { code })));
  });
}

before(() => {
  const [{ filename, files }] = JSON.parse(
    npm(["pack", "--json", "--pack-destination", folder], cli),
  );
  const names = files.map(({ path }) => path);
  assert.ok(names.includes("app/index.html"));
  assert.ok(!names.some((name) => /test|\.map$|prepack/.test(name)), "only needed files");
  npm(["install", "--no-audit", "--no-fund", join(folder, filename)], folder);
});

after(() => rmSync(folder, { recursive: true, force: true }));

test("serves the app and refuses files outside it", async () => {
  const { url, stop } = await start("--port", "0");
  try {
    const page = await fetch(url);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /<title>Own Chat<\/title>/);
    assert.match(html, /Content-Security-Policy/);
    const script = /src="(\/_next\/[^"]+\.js)"/.exec(html)?.[1];
    assert.equal((await fetch(url + script)).status, 200);
    assert.equal((await fetch(`${url}/..%2fpackage.json`)).status, 404);
  } finally {
    stop();
  }
});

test("explains a port that is in use", async () => {
  const first = await start("--port", "0");
  try {
    await assert.rejects(start("--port", new URL(first.url).port), {
      code: 1,
      message: /already in use/,
    });
  } finally {
    first.stop();
  }
});

test("explains options it does not know", async () => {
  await assert.rejects(start("--nope"), { code: 1, message: /Usage: own-chat/ });
  await assert.rejects(start("--port", "abc"), { code: 1, message: /not a valid port/ });
});
