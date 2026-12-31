import { expect } from "@playwright/test";
import { composer, openConnected, replies, send, test } from "./helpers";

test.beforeEach(({ page }) => openConnected(page));

test("searches and switches the model, per chat", async ({ page }) => {
  await send(page, "Hi");
  await expect(replies(page)).toHaveCount(1);
  await page.getByRole("button", { name: /Change model/ }).click();
  await page.getByRole("searchbox", { name: /Search or enter/ }).fill("vis");
  await expect(page.getByText("1 model", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Mock Vision/ }).click();
  await send(page, "/echo");
  await expect(page.getByRole("article", { name: "Reply from mock/vision" })).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("button", { name: "Model: mock/text. Change model" })).toBeVisible();
});

test("accepts a model that is not in the list", async ({ page }) => {
  await page.getByRole("button", { name: /Change model/ }).click();
  await page.getByRole("searchbox", { name: /Search or enter/ }).fill("my/own-model");
  await page.getByRole("button", { name: "Use “my/own-model”" }).click();
  await expect(composer(page)).toHaveAccessibleName("Message my/own-model");
});

test("sends the chat controls, and keeps them for that chat only", async ({ page }) => {
  await page.getByRole("button", { name: "Chat controls" }).click();
  await page.getByLabel("System prompt").fill("Answer in rhyme.");
  await page.getByLabel("Temperature").fill("5");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("Enter a number from 0 to 2.")).toBeVisible();
  await page.getByLabel("Temperature").fill("0.3");
  await page.getByLabel("Max tokens").fill("99");
  await page.getByRole("button", { name: "Apply" }).click();
  await send(page, "/echo");
  await expect(replies(page)).toContainText('"role":"system","content":"Answer in rhyme."');
  await expect(replies(page)).toContainText('"temperature":0.3,"max_tokens":99');
  await page.getByRole("button", { name: "New chat" }).click();
  await send(page, "/echo");
  await expect(replies(page)).toContainText("options");
  await expect(replies(page)).not.toContainText("rhyme");
});
