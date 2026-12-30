import { existsSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { fileURLToPath, pathToFileURL } from "node:url";
import { expect, type Page } from "@playwright/test";
import { createStaticServer } from "../../cli/server.mjs";
import { composer, replies, send, SERVER, test } from "./helpers";

const FILE = fileURLToPath(new URL("../../dist/own-chat.html", import.meta.url));

test.beforeAll(() => {
  if (!existsSync(FILE)) throw new Error("Run “npm run build:single” first");
});

/** Sets up a connection, gets a reply that needs every optional part, and reloads. */
async function useApp(page: Page, url: string) {
  const problems: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (/Content.Security.Policy/i.test(message.text())) problems.push(message.text());
  });
  page.on("request", (request) => {
    if (!/^(data|blob):/.test(request.url())) requests.push(request.url());
  });

  await page.goto(url);
  await page.getByText("Custom server", { exact: true }).click();
  await page.getByLabel("Server address").fill(SERVER);
  await page.getByRole("button", { name: "Test connection" }).click();
  await expect(page.getByText("Connected. 2 models available.")).toBeVisible();
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await send(page, "/markdown");
  await expect(replies(page).locator(".katex").first()).toBeVisible();
  await expect(replies(page).locator("code span[style]").first()).toBeAttached();
  const fonts = await page.evaluate(() =>
    Array.from(document.fonts, ({ family, status }) => `${family.replaceAll('"', "")} ${status}`),
  );
  expect(fonts).toContain("Ubuntu loaded");

  // The chat is saved after a short delay.
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(composer(page)).toBeVisible();
  await page.getByRole("navigation").getByRole("listitem").getByRole("button").first().click();
  await expect(replies(page).getByRole("table")).toBeVisible();

  expect(problems).toEqual([]);
  const others = requests.filter((address) => address !== url && !address.startsWith(SERVER));
  // The setup screen checks these once. The tests refuse them.
  expect(others.filter((address) => !/^http:\/\/localhost:\d+\/v1\/models$/.test(address))).toEqual(
    [],
  );
}

test("the single file works when opened from disk", async ({ page }) => {
  await useApp(page, pathToFileURL(FILE).href);
});

test("the single file works on a site with a sub-path", async ({ page }) => {
  const root = fileURLToPath(new URL("../../dist", import.meta.url));
  const server = createStaticServer({ root, basePath: "/own-chat" });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const { port } = server.address() as AddressInfo;
    await useApp(page, `http://127.0.0.1:${port}/own-chat/own-chat.html`);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
