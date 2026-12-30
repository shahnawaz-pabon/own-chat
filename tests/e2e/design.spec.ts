import { expect, type Page } from "@playwright/test";
import { openConnected, replies, send, test } from "./helpers";

const animation = (page: Page) =>
  page.locator("main span[aria-hidden] svg[preserveAspectRatio] g[clip-path]");

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the animation plays, and can be turned off for good", async ({ page }) => {
    await openConnected(page);
    await expect(animation(page)).toHaveCount(1);
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("checkbox", { name: "Animations" }).uncheck();
    await expect(animation(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { name: /your mind/ })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(animation(page)).toHaveCount(0);
  });
});

test("nothing moves when the system asks for less motion", async ({ page }) => {
  await openConnected(page);
  await expect(page.getByRole("heading", { name: /your mind/ })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(animation(page)).toHaveCount(0);
});

test.describe("the logo", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("moves in the sidebar and in the browser tab, until animations are off", async ({
    page,
  }) => {
    await openConnected(page);
    const bubble = page.locator("nav p svg g[transform]").first();
    const position = () => bubble.getAttribute("transform");
    const icon = () => page.locator('link[rel="icon"]').getAttribute("href");
    const first = await position();
    await expect.poll(position).not.toBe(first);
    await expect.poll(icon).toContain("data:image/svg+xml");
    const pose = await icon();
    await expect.poll(icon).not.toBe(pose);
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("checkbox", { name: "Animations" }).uncheck();
    await expect.poll(icon).toContain("icon.svg");
    await expect(bubble).toHaveCount(0);
  });
});

test("the theme can be switched from the header", async ({ page }) => {
  await openConnected(page);
  await page.getByRole("button", { name: "Use the dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await page.getByRole("button", { name: "Use the light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("a suggestion starts a chat", async ({ page }) => {
  await openConnected(page);
  await page.getByRole("button", { name: /^Explain/ }).click();
  await expect(replies(page)).toHaveCount(1);
  await expect(page.getByRole("heading", { name: /your mind/ })).toHaveCount(0);
});

test("text uses Ubuntu, served by the app", async ({ page, baseURL }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await openConnected(page);
  await send(page, "Hi");
  await expect(replies(page)).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => document.fonts.check("16px Ubuntu", "a"))).toBe(true);
  expect(fonts.length).toBeGreaterThan(0);
  for (const url of fonts) expect(new URL(url).origin).toBe(new URL(baseURL ?? "").origin);
});
