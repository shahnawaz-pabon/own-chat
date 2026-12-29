import { expect, test, type Page } from "@playwright/test";
import { composer, openConnected, replies, send } from "./helpers";

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("at 320 pixels wide", () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test("setup fits", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("heading", { name: /Plug in a model/ })).toBeVisible();
    expect(await overflow(page)).toBe(0);
    for (const provider of ["Custom server", "Ollama", "OpenRouter"]) {
      await page.getByText(provider, { exact: true }).click();
      expect(await overflow(page)).toBe(0);
    }
  });

  test("a chat fits, and the chat list opens and closes", async ({ page }) => {
    await openConnected(page, "a-vendor/with-a-very-long-model-name-that-does-not-fit-128k:free");
    await composer(page).fill(`/markdown ${"longword".repeat(30)}`);
    await page.getByRole("button", { name: "Send" }).tap();
    await expect(replies(page).getByRole("table")).toBeVisible();
    expect(await overflow(page)).toBe(0);
    await expect(page.getByRole("button", { name: "Settings" })).toBeInViewport();
    await page.getByRole("button", { name: "Open chat list" }).tap();
    const chats = page.getByRole("dialog", { name: "Chats" });
    await expect(chats.getByRole("listitem")).toHaveCount(1);
    await chats.getByRole("button", { name: "New chat" }).tap();
    await expect(chats).toBeHidden();
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("dialogs fit", async ({ page }) => {
    await openConnected(page);
    for (const name of ["Settings", "Chat controls", /Change model/]) {
      await page.getByRole("button", { name }).tap();
      const box = await page.getByRole("dialog").boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
      await page.getByRole("button", { name: "Close" }).tap();
    }
  });
});

test("shortcuts work while typing, and typing never triggers one", async ({ page }) => {
  await openConnected(page);
  await composer(page).pressSequentially("New Model Settings nmsh?");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(composer(page)).toHaveValue("New Model Settings nmsh?");
  await page.keyboard.press("Alt+Shift+KeyM");
  await expect(page.getByRole("dialog", { name: "Choose a model" })).toBeVisible();
  await expect(page.getByRole("searchbox", { name: /Search or enter/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(composer(page)).toBeFocused();
  await page.keyboard.press("Alt+Shift+KeyH");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+Shift+KeyF");
  await expect(page.getByRole("searchbox", { name: "Search chats" })).toBeFocused();
});

test("a new chat can be started from the keyboard", async ({ page }) => {
  await openConnected(page);
  await send(page, "Hi");
  await expect(replies(page)).toHaveCount(1);
  await page.keyboard.press("Alt+Shift+KeyN");
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(composer(page)).toBeFocused();
});

test("a long chat title stays inside the sidebar", async ({ page }) => {
  await openConnected(page);
  await send(page, "Why does a local model take so long to answer a short question?");
  await expect(replies(page)).toHaveCount(1);
  const sidebar = page.getByRole("navigation");
  const item = sidebar.getByRole("listitem");
  await item.hover();
  const edge = await sidebar.evaluate((element) => element.getBoundingClientRect().right);
  for (const part of [
    item,
    item.getByRole("button", { name: /^Delete/ }),
    sidebar.getByRole("button", { name: "New chat" }),
  ]) {
    const box = await part.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 9999)).toBeLessThanOrEqual(edge);
  }
});
