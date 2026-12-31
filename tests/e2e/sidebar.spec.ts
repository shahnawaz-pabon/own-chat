import { expect, type Page } from "@playwright/test";
import { composer, openConnected, replies, send, test } from "./helpers";

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Chats" });
const hide = (page: Page) => page.getByRole("button", { name: "Hide chats" });
const show = (page: Page) => page.getByRole("button", { name: "Show chats" });
const chatWidth = async (page: Page) => (await page.locator("main").boundingBox())?.width ?? 0;

test("hides and shows the chat list, and gives its space to the chat", async ({ page }) => {
  await openConnected(page);
  await expect(show(page)).toBeHidden();
  await expect(hide(page)).toHaveAttribute("aria-expanded", "true");
  await expect(hide(page)).toHaveAttribute("title", "Hide chats");
  await expect(sidebar(page)).toHaveId((await hide(page).getAttribute("aria-controls")) ?? "");
  const before = await chatWidth(page);

  await hide(page).click();
  await expect(sidebar(page)).toBeHidden();
  await expect(show(page)).toBeFocused();
  await expect(show(page)).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => chatWidth(page)).toBeGreaterThan(before + 200);

  await show(page).click();
  await expect(sidebar(page)).toBeVisible();
  await expect(hide(page)).toBeFocused();
  await expect.poll(() => chatWidth(page)).toBe(before);
});

test("remembers the choice, and stores nothing else", async ({ page }) => {
  await openConnected(page);
  await send(page, "A private question");
  await expect(replies(page)).toHaveCount(1);
  await hide(page).click();
  const saved = () => page.evaluate(() => localStorage.getItem("own-chat:sidebar"));
  expect(await saved()).toBe("hidden");
  await page.reload();
  await expect(show(page)).toBeVisible();
  await expect(sidebar(page)).toBeHidden();
  await show(page).click();
  expect(await saved()).toBeNull();
  await page.reload();
  await expect(sidebar(page)).toBeVisible();
});

test("shortcuts toggle the list and find a chat in a hidden one", async ({ page }) => {
  await openConnected(page);
  await composer(page).fill("Draft");
  await page.keyboard.press("Alt+Shift+KeyB");
  await expect(sidebar(page)).toBeHidden();
  await expect(composer(page)).toBeFocused();
  await page.keyboard.press("Alt+Shift+KeyF");
  await expect(sidebar(page)).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Search chats" })).toBeFocused();
  await page.keyboard.press("Alt+Shift+KeyH");
  await expect(page.getByText("Show or hide chats")).toBeVisible();
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("opens over the chat, and closes with Escape or a tap outside", async ({ page }) => {
    // The choice for large screens does not matter here.
    await page.addInitScript(() => localStorage.setItem("own-chat:sidebar", "hidden"));
    await openConnected(page);
    const drawer = page.getByRole("dialog", { name: "Chats" });
    const before = await chatWidth(page);
    await expect(show(page)).toHaveAttribute("aria-expanded", "false");

    await show(page).tap();
    await expect(drawer).toBeVisible();
    await expect(page.locator('button[aria-controls="chats-dialog"]')).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(await chatWidth(page)).toBe(before);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(show(page)).toBeFocused();

    await show(page).tap();
    await expect(drawer).toBeVisible();
    await page.touchscreen.tap(380, 400);
    await expect(drawer).toBeHidden();
  });
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the list slides, unless the system asks for less motion", async ({ page }) => {
    await openConnected(page);
    const duration = () =>
      sidebar(page)
        .locator("..")
        .evaluate((element) => Number.parseFloat(getComputedStyle(element).transitionDuration));
    expect(await duration()).toBe(0.2);
    await hide(page).click();
    await expect(sidebar(page)).toBeHidden();
    await expect(show(page)).toBeFocused();
    await show(page).click();
    await expect(hide(page)).toBeFocused();
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await duration()).toBeLessThanOrEqual(0.001);
  });
});

test("the list makes room at once when the window becomes narrow", async ({ page }) => {
  await openConnected(page);
  await send(page, "/slow");
  await expect(replies(page)).toContainText("tick");
  await page.setViewportSize({ width: 380, height: 420 });
  await expect(page.locator("#sidebar")).toBeHidden({ timeout: 1000 });
});
