import { expect, type Page } from "@playwright/test";
import { openConnected, replies, send, test } from "./helpers";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const image = { name: "dot.png", mimeType: "image/png", buffer: PNG };
const attach = (page: Page, file: { name: string; mimeType: string; buffer: Buffer }) =>
  page.getByLabel("Files to attach").setInputFiles(file);

test("sends a text file with the message", async ({ page }) => {
  await openConnected(page);
  await attach(page, {
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Buy oats"),
  });
  await expect(page.getByText("notes.txt")).toBeVisible();
  await send(page, "Summarise");
  await expect(page.getByRole("article").first()).toContainText("notes.txt");
  await expect(replies(page)).toContainText("Hello from the mock model.");
});

test("refuses files it cannot use", async ({ page }) => {
  await openConnected(page);
  const main = page.locator("main");
  await attach(page, {
    name: "a.zip",
    mimeType: "application/zip",
    buffer: Buffer.from([0, 1, 255]),
  });
  await expect(main.getByRole("alert")).toContainText("“a.zip” is not a text file.");
  await attach(page, { name: "b.txt", mimeType: "text/plain", buffer: Buffer.alloc(300_000, "a") });
  await expect(main.getByRole("alert")).toContainText("“b.txt” is too large.");
  await attach(page, image);
  await expect(main.getByRole("alert")).toContainText("This model does not accept images.");
});

test("sends images to a model that accepts them", async ({ page }) => {
  await openConnected(page, "mock/vision");
  await expect(page.getByRole("button", { name: "Attach text files or images" })).toBeVisible();
  await attach(page, image);
  await expect(page.getByRole("img", { name: "dot.png" })).toBeVisible();
  const request = page.waitForRequest(/chat\/completions/);
  await send(page, "What is this?");
  expect((await request).postData()).toContain('"image_url":{"url":"data:image/png;base64,');
});
