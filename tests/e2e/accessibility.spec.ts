import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { composer, openConnected, replies, send, test } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((n) => n.html) }))).toEqual([]);
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in the ${colorScheme} theme`, () => {
    test.skip(
      ({ browserName }) => browserName !== "chromium",
      "The rules do not depend on the browser",
    );
    test.use({ colorScheme, contextOptions: { reducedMotion: "reduce" } });

    test("setup has no violations", async ({ page }) => {
      await page.goto("./");
      await page.getByText("Custom server").click();
      await page.getByRole("button", { name: "Connect", exact: true }).click();
      await expect(page.getByText("Enter a model name")).toBeVisible();
      await check(page);
    });

    test("the offer of a local server has no violations", async ({ page }) => {
      await page.route(/localhost:11434/, (route) =>
        route.fulfill({
          headers: { "Access-Control-Allow-Origin": "*" },
          json: { data: [{ id: "llama3.2" }] },
        }),
      );
      await page.goto("./");
      await expect(page.getByRole("group", { name: "Ollama" })).toBeVisible();
      await check(page);
    });

    test("a chat has no violations", async ({ page }) => {
      await openConnected(page);
      await check(page);
      await send(page, "/reasoning");
      await replies(page).getByRole("button", { name: "Reasoning" }).click();
      await send(page, "/markdown");
      await expect(replies(page).last().locator(".katex").first()).toBeVisible();
      await expect(replies(page).last().locator("code span[style]").first()).toBeAttached();
      await send(page, "/error 401");
      await expect(page.locator("main").getByText("API key is missing")).toBeVisible();
      await check(page);
    });

    test("a hidden and an open chat list have no violations", async ({ page }) => {
      await openConnected(page);
      await page.getByRole("button", { name: "Hide chats" }).click();
      await check(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await check(page);
      await page.getByRole("button", { name: "Show chats" }).click();
      await expect(page.getByRole("dialog", { name: "Chats" })).toBeVisible();
      await check(page);
    });

    test("dialogs have no violations", async ({ page }) => {
      await openConnected(page);
      for (const name of ["Settings", "Chat controls", /Change model/]) {
        await page.getByRole("button", { name }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await check(page);
        await page.keyboard.press("Escape");
      }
      await page.keyboard.press("Alt+Shift+KeyH");
      await expect(page.getByRole("dialog")).toBeVisible();
      await check(page);
    });
  });
}

test("setup and a first message work with the keyboard only", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari leaves buttons out of the Tab order by default");
  await page.goto("./");
  await expect(page.getByRole("heading", { name: /Connect a model/ })).toBeVisible();
  const tabTo = async (
    name: string | RegExp,
    role: "radio" | "textbox" | "button" | "combobox",
  ) => {
    for (let i = 0; i < 25; i += 1) {
      await page.keyboard.press("Tab");
      const target = page.getByRole(role, { name, exact: true });
      if (await target.evaluateAll((all) => all.includes(document.activeElement as never))) return;
    }
    throw new Error(`Could not reach ${String(name)}`);
  };
  await tabTo(/OpenRouter/, "radio");
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("ArrowDown");
  await tabTo("Server address", "textbox");
  await page.keyboard.type("127.0.0.1:4010/v1");
  await tabTo("Test connection", "button");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Connected. 2 models available.")).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(composer(page)).toBeFocused();
  await page.keyboard.type("Hi");
  await page.keyboard.press("Enter");
  await expect(replies(page)).toContainText("Hello from the mock model.");
});
