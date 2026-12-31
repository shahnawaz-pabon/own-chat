import { expect } from "@playwright/test";
import { composer, openConnected, replies, send, SERVER, test } from "./helpers";

test("contacts only this site and the chosen provider", async ({ page, baseURL }) => {
  const allowed = [new URL(baseURL ?? "").origin, new URL(SERVER).origin];
  const others: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) && !allowed.includes(url.origin)) others.push(url.href);
  });
  await openConnected(page);
  await send(page, "/markdown");
  await expect(replies(page).locator(".katex").first()).toBeVisible();
  expect(others).toEqual([]);
});

test("explains a server that does not allow this site", async ({ page }) => {
  await page.route(`${SERVER}/chat/completions`, (route) => route.abort());
  await openConnected(page);
  await send(page, "Hi");
  await expect(replies(page)).toContainText(
    "The server is running, but it does not allow this site",
  );
});

test("explains that the browser is offline", async ({ page, context }) => {
  await openConnected(page);
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("own-chat:connections") ?? "{}");
    saved.connections[0].baseUrl = "https://api.example.com/v1";
    localStorage.setItem("own-chat:connections", JSON.stringify(saved));
  });
  await page.reload();
  await expect(composer(page)).toBeVisible();
  await context.setOffline(true);
  await send(page, "Hi");
  await expect(replies(page)).toContainText("You are offline");
});
