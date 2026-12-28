import { expect, test, type Page } from "@playwright/test";
import { openConnected, replies, send } from "./helpers";

const list = (page: Page) => page.getByRole("navigation", { name: "Chats" });

test.beforeEach(async ({ page }) => {
  await openConnected(page);
  await send(page, "Growing tomatoes");
  await expect(replies(page)).toContainText("Hello from the mock model.");
  await list(page).getByRole("button", { name: "New chat" }).click();
  await send(page, "Fixing a bicycle");
  await expect(replies(page)).toContainText("Hello from the mock model.");
});

test("chats survive a reload and can be opened", async ({ page }) => {
  await page.waitForTimeout(600);
  await page.reload();
  await expect(list(page).getByRole("listitem")).toHaveCount(2);
  await list(page).getByRole("button", { name: "Growing tomatoes", exact: true }).click();
  await expect(page.getByRole("article").first()).toContainText("Growing tomatoes");
});

test("search looks at titles and messages", async ({ page }) => {
  await page.getByRole("searchbox", { name: "Search chats" }).fill("bicycle");
  await expect(list(page).getByRole("listitem")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search chats" }).fill("mock model");
  await expect(list(page).getByRole("listitem")).toHaveCount(2);
  await page.getByRole("searchbox", { name: "Search chats" }).fill("nothing like this");
  await expect(page.getByText("No chats match your search.")).toBeVisible();
});

test("renames and deletes a chat", async ({ page }) => {
  await page.getByRole("button", { name: "Rename Growing tomatoes" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Garden");
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await expect(list(page).getByRole("button", { name: "Garden", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete Garden" }).click();
  await page.getByRole("button", { name: "Delete chat" }).click();
  await expect(list(page).getByRole("listitem")).toHaveCount(1);
  await page.waitForTimeout(600);
  await page.reload();
  await expect(list(page).getByRole("listitem")).toHaveCount(1);
});

test("deleting all data leaves nothing behind", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete all my data" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("No chats yet.")).toBeVisible();
});

test("exports chats and imports them after deletion", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export chats" }).click();
  const path = await (await downloading).path();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Delete Growing tomatoes" }).click();
  await page.getByRole("button", { name: "Delete chat" }).click();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Chat file to import").setInputFiles(path);
  await expect(page.getByText("Imported 1 chat. 1 already up to date.")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(list(page).getByRole("listitem")).toHaveCount(2);
});
