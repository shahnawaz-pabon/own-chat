import { expect } from "@playwright/test";
import { test } from "./helpers";

const SERVER = "http://127.0.0.1:4010/v1";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.getByText("Custom server").click();
});

test("connects to a custom server and remembers it", async ({ page }) => {
  await page.getByLabel("Server address").fill(SERVER);
  await page.getByRole("button", { name: "Test connection" }).click();
  await expect(page.getByText("Connected. 2 models available.")).toBeVisible();
  await expect(page.getByLabel("Model", { exact: true })).toHaveValue("mock/text");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Connect a model/ })).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { name: /Connect a model/ })).toBeHidden();
});

test("explains a rejected key and keeps it out of permanent storage", async ({ page }) => {
  await page.getByLabel("Server address").fill(SERVER);
  await page.getByLabel("API key (optional)").fill("bad-key");
  await page.getByRole("button", { name: "Test connection" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "API key is missing or was not accepted",
  );
  await page.getByLabel("Model", { exact: true }).fill("mock/text");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("bad-key");
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).toContain("bad-key");
});

test("explains a server that is not running", async ({ page }) => {
  await page.getByLabel("Server address").fill("http://127.0.0.1:4999/v1");
  await page.getByRole("button", { name: "Test connection" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Could not reach the server");
});

test("points out missing fields", async ({ page }) => {
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByLabel("Server address")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Enter a model name")).toBeVisible();
});
