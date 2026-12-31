import { expect, type Page } from "@playwright/test";
import { composer, openConnected, replies, send, test } from "./helpers";

test.beforeEach(({ page }) => openConnected(page));

const distanceFromEnd = (page: Page) =>
  page
    .getByRole("region", { name: "Conversation" })
    .evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);

/** Makes the chat taller than a small window, so that it can scroll before a slow reply starts. */
async function fillSmallWindow(page: Page) {
  await page.setViewportSize({ width: 380, height: 420 });
  for (const count of [1, 2]) {
    await send(page, "Hi");
    await expect(replies(page).getByRole("button", { name: "Regenerate" })).toHaveCount(count);
  }
}

test("streams a reply and sends the whole conversation", async ({ page }) => {
  await send(page, "First question");
  await expect(replies(page).last()).toContainText("Hello from the mock model.");
  await send(page, "/echo");
  const echo = replies(page).last();
  await expect(echo).toContainText("First question");
  await expect(echo).toContainText("Hello from the mock model.");
});

test("stopping keeps the text so far", async ({ page }) => {
  await send(page, "/slow");
  await expect(replies(page).last()).toContainText("tick");
  await composer(page).fill("Not yet");
  await composer(page).press("Enter");
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(replies(page).last()).toContainText("You stopped this reply.");
  await expect(replies(page).last()).toContainText("tick");
  await expect(composer(page)).toHaveValue("Not yet");
});

test("regenerates a reply", async ({ page }) => {
  await send(page, "Hi");
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect(replies(page)).toHaveCount(1);
  await expect(replies(page).last()).toContainText("Hello from the mock model.");
});

test("editing a message replaces what came after it", async ({ page }) => {
  await send(page, "One");
  await expect(page.getByRole("button", { name: "Regenerate" })).toBeVisible();
  await send(page, "Two");
  await expect(page.getByRole("button", { name: "Regenerate" })).toHaveCount(2);
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.getByRole("textbox", { name: "Edit message" }).fill("One, changed");
  await page.getByRole("textbox", { name: "Edit message" }).press("Enter");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("article").first()).toContainText("One, changed");
});

test("Enter does not send while composing text", async ({ page }) => {
  await composer(page).fill("にほん");
  await composer(page).dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await expect(page.getByRole("article")).toHaveCount(0);
  await composer(page).press("Shift+Enter");
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("scrolling up while a reply arrives is respected", async ({ page }) => {
  await fillSmallWindow(page);
  await send(page, "/slow");
  const conversation = page.getByRole("region", { name: "Conversation" });
  await expect(replies(page).last()).toContainText("tick");
  const height = await conversation.evaluate((el) => el.scrollHeight);
  // Unlike hover(), this does not wait for the layout to settle, which can outlast the reply.
  await page.mouse.move(190, 200);
  await page.mouse.wheel(0, -2000);
  await expect(page.getByRole("button", { name: "Latest" })).toBeVisible();
  // WebKit animates the wheel, so the view starts to move a little later.
  await expect.poll(() => distanceFromEnd(page)).toBeGreaterThan(100);
  await expect
    .poll(() => conversation.evaluate((el) => el.scrollHeight))
    .toBeGreaterThan(height + 40);
  // New text must not pull the view back to the end.
  expect(await distanceFromEnd(page)).toBeGreaterThan(100);
  await page.getByRole("button", { name: "Latest" }).click();
  await expect(page.getByRole("button", { name: "Latest" })).toBeHidden();
});

test("the view follows a reply from its first words", async ({ page }) => {
  await fillSmallWindow(page);
  await send(page, "/slow");
  const conversation = page.getByRole("region", { name: "Conversation" });
  const height = await conversation.evaluate((el) => el.scrollHeight);
  await expect
    .poll(() => conversation.evaluate((el) => el.scrollHeight))
    .toBeGreaterThan(height + 80);
  await expect(page.getByRole("button", { name: "Latest" })).toBeHidden();
  await expect.poll(() => distanceFromEnd(page)).toBeLessThan(2);
});

test("explains failures and offers another try", async ({ page }) => {
  await send(page, "/error 429");
  await expect(replies(page)).toContainText("You have reached a rate limit");
  await expect(replies(page)).toContainText("Try again in 7 seconds.");
  await expect(replies(page).getByRole("button", { name: "Try again" })).toBeVisible();
});

test("explains a failure that arrives with status 200", async ({ page }) => {
  await send(page, "/error 200");
  await expect(replies(page)).toContainText("The server has a problem");
  await expect(replies(page)).toContainText("Mock failure");
});

test("says when a content filter stopped the reply", async ({ page }) => {
  await send(page, "/filter");
  await expect(replies(page)).toContainText("Hello from the mock model.");
  await expect(replies(page)).toContainText("content filter stopped this reply");
});

test("adds up the tokens of a chat, including replaced replies", async ({ page }) => {
  const usage = page.getByText(/^Tokens used in this chat/);
  await expect(composer(page)).toBeVisible();
  await expect(usage).toBeHidden();
  await send(page, "Hi");
  await expect(usage).toHaveText("Tokens used in this chat: 1,050 (1,000 sent, 50 received)");
  await replies(page).getByRole("button", { name: "Regenerate" }).click();
  await expect(usage).toHaveText("Tokens used in this chat: 2,100 (2,000 sent, 100 received)");
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole("button", { name: "Hi", exact: true }).click();
  await expect(usage).toContainText("2,100");
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(usage).toBeHidden();
});

test("keeps the text when the connection drops", async ({ page }) => {
  await send(page, "/break");
  await expect(replies(page)).toContainText("The connection dropped before the reply finished");
  await expect(replies(page)).toContainText("Hello from");
});

test("renders Markdown, math and code with separate copy buttons", async ({
  page,
  context,
  browserName,
}) => {
  // Only Chromium lets tests read the clipboard.
  const canRead = browserName === "chromium";
  if (canRead) await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await send(page, "/markdown");
  const reply = replies(page).last();
  await expect(reply.getByRole("table")).toBeVisible();
  await expect(reply.locator(".katex")).toHaveCount(2);
  const buttons = reply.getByRole("button", { name: "Copy code" });
  await expect(buttons).toHaveCount(2);
  if (canRead) {
    await buttons.nth(1).click();
    await expect(reply.getByRole("button", { name: "Copied" })).toHaveCount(1);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("second = 2");
  }
  expect(await page.evaluate(() => "__pwned" in window)).toBe(false);
});

for (const [command, thought] of [
  ["/reasoning", "Thinking about it."],
  ["/think", "Tagged thought."],
] as const) {
  test(`shows reasoning apart from the answer and never sends it back: ${command}`, async ({
    page,
  }) => {
    await send(page, command);
    const reply = replies(page).first();
    await expect(reply).toContainText("Hello from the mock model.");
    await expect(reply).not.toContainText(thought);
    await reply.getByRole("button", { name: "Reasoning" }).click();
    await expect(reply).toContainText(thought);
    await send(page, "/echo");
    await expect(replies(page).last()).toContainText("Hello from the mock model.");
    await expect(replies(page).last()).not.toContainText(thought);
  });
}

test("the end of a reply stays visible while formulas and code finish loading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await openConnected(page);
  await send(page, "/markdown");
  await expect(replies(page).locator(".katex").first()).toBeVisible();
  await expect(replies(page).locator("code span[style]").first()).toBeAttached();
  await expect(replies(page).getByRole("button", { name: "Regenerate" })).toBeInViewport({
    ratio: 1,
  });
});
