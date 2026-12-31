/**
 * Records docs/images/demo.gif and docs/images/sidebar-hidden.png from the app in `out/`.
 * A scripted server plays the part of Ollama, so every recording is the same and needs no model.
 * Usage: npm run build && npm run demo:record (needs ffmpeg and Playwright's Chromium)
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { createStaticServer } from "../cli/server.mjs";

const SIZE = { width: 1200, height: 750 };
const GIF = { path: "docs/images/demo.gif", width: 960, rate: 12, seconds: 10, bytes: 3_000_000 };
const PROMPT = "How do I remove duplicates in Python?";
const REPLY = `Use a **dictionary**. It drops repeats and keeps the order:

\`\`\`python
def unique(items):
    return list(dict.fromkeys(items))

print(unique([3, 1, 3, 2, 1]))  # [3, 1, 2]
\`\`\`

- Works with any *hashable* values, such as text and numbers
- Takes **one pass**, so it is fast on long lists
`;

const listen = (server) =>
  new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${server.address().port}`));
  });

const ollama = createServer((request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "*");
  if (request.method === "OPTIONS") return response.writeHead(204).end();
  if (request.url === "/v1/models") {
    response.setHeader("Content-Type", "application/json");
    return response.end(JSON.stringify({ data: [{ id: "llama3.2" }, { id: "qwen3" }] }));
  }
  void stream(response);
});

async function stream(response) {
  response.setHeader("Content-Type", "text/event-stream");
  const send = (choice) => response.write(`data: ${JSON.stringify({ choices: [choice] })}\n\n`);
  await sleep(250);
  for (const content of REPLY.match(/[\s\S]{1,5}/g) ?? []) {
    send({ delta: { content } });
    await sleep(30);
  }
  send({ delta: {}, finish_reason: "stop" });
  response.end("data: [DONE]\n\n");
}

/** Sends requests for local servers to the scripted one, and draws a mouse pointer. */
function prepare(address) {
  const original = window.fetch;
  window.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url.startsWith("http://localhost:11434"))
      return original(url.replace("http://localhost:11434", address), init);
    if (/^http:\/\/localhost:(1234|8000)\//.test(url)) return Promise.reject(new TypeError());
    return original(input, init);
  };
  addEventListener("DOMContentLoaded", () => {
    const pointer = document.createElement("div");
    pointer.id = "demo-pointer";
    pointer.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 2v17l4.500-4 2.800 6.500 3-1.300-2.800-6.300H19z" fill="#111" stroke="#fff" stroke-width="1.500"/></svg>';
    pointer.style.cssText =
      "position:fixed;left:0;top:0;z-index:99;pointer-events:none;translate:640px 760px";
    document.documentElement.append(pointer);
    addEventListener("mousemove", ({ clientX, clientY }) => {
      pointer.style.translate = `${clientX - 5}px ${clientY - 2}px`;
    });
  });
}

const app = createStaticServer({ root: "out" });
const folder = await mkdtemp(join(tmpdir(), "own-chat-demo-"));
const browser = await chromium.launch();

try {
  const [url, address] = await Promise.all([listen(app), listen(ollama)]);
  const page = await browser.newPage({ viewport: SIZE, colorScheme: "light" });
  await page.addInitScript(prepare, address);
  await page.mouse.move(640, 740);

  // The screencast sends a frame whenever something changes, with the time it was shown.
  const frames = [];
  const cast = await page.context().newCDPSession(page);
  cast.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ data, time: metadata.timestamp });
    void cast.send("Page.screencastFrameAck", { sessionId });
  });

  await page.goto(url);
  const use = page.getByRole("button", { name: "Use Ollama" });
  await use.waitFor();
  await cast.send("Page.startScreencast", { format: "png" });
  await sleep(1100);
  const target = await use.boundingBox();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 25 });
  await sleep(300);
  await use.click();
  const composer = page.getByRole("textbox", { name: /^Message / });
  await composer.waitFor();
  await sleep(500);
  await composer.pressSequentially(PROMPT, { delay: 25 });
  await sleep(200);
  await composer.press("Enter");
  await page.getByRole("button", { name: "Regenerate" }).waitFor();
  await sleep(1600);
  await cast.send("Page.stopScreencast");
  const end = Date.now() / 1000;

  const list = [];
  for (const [index, { data, time }] of frames.entries()) {
    const file = join(folder, `${index}.png`);
    await writeFile(file, data, "base64");
    list.push(`file '${file}'`, `duration ${((frames[index + 1]?.time ?? end) - time).toFixed(4)}`);
  }
  await writeFile(join(folder, "frames.txt"), list.join("\n"));
  const filter = `fps=${GIF.rate},scale=${GIF.width}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`;
  execFileSync(
    "ffmpeg",
    ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(folder, "frames.txt")].concat([
      "-vf",
      filter,
      GIF.path,
    ]),
    { stdio: "inherit" },
  );

  await page.getByRole("button", { name: "Hide chats" }).click();
  await page.evaluate(() => document.getElementById("demo-pointer")?.remove());
  await sleep(500);
  await page.screenshot({ path: "docs/images/sidebar-hidden.png" });

  const seconds = end - frames[0].time;
  const { size } = await stat(GIF.path);
  console.warn(`${GIF.path}: ${seconds.toFixed(1)} s, ${(size / 1e6).toFixed(2)} MB`);
  if (seconds > GIF.seconds || size > GIF.bytes)
    throw new Error("The recording is too long or big");
} finally {
  await browser.close();
  for (const server of [app, ollama]) {
    server.close();
    server.closeAllConnections();
  }
  await rm(folder, { recursive: true, force: true });
}
