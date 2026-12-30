import { expect, type Page } from "@playwright/test";
import { openConnected, replies, send, test } from "./helpers";

/** Collects everything the policy blocks. It must start before the page loads. */
async function watchViolations(page: Page) {
  const violations: string[] = [];
  await page.exposeFunction("reportViolation", (text: string) => violations.push(text));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report: unknown = Reflect.get(window, "reportViolation");
      if (typeof report === "function") {
        report(`${event.violatedDirective} ${event.blockedURI} ${event.sample}`);
      }
    });
  });
  return violations;
}

test("the app works without breaking its own policy", async ({ page }) => {
  const violations = await watchViolations(page);
  await openConnected(page);
  await send(page, "/markdown");
  const reply = replies(page).last();
  await expect(reply.locator(".katex").first()).toBeVisible();
  await expect(reply.locator("code span[style]").first()).toBeAttached();
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(violations).toEqual([]);
});

test("the policy blocks scripts that are not part of the app", async ({ page }) => {
  const violations = await watchViolations(page);
  await page.goto("./");
  await page.evaluate(() => {
    const inline = document.createElement("script");
    inline.textContent = "window.injected = true";
    document.head.append(inline);
    const remote = document.createElement("script");
    remote.src = "https://example.com/x.js";
    document.head.append(remote);
  });
  await expect.poll(() => violations.length).toBeGreaterThanOrEqual(2);
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
  const policy = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(/script-src ([^;]+)/.exec(policy ?? "")?.[1]).not.toMatch(/unsafe|https?:|\*/);
});
