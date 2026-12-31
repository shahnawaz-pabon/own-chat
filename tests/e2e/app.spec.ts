import { expect, test } from "@playwright/test";

test("the app loads without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./");
  await expect(page).toHaveTitle(/Own Chat/);
  await expect(page.getByRole("heading", { name: /Connect a model/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the chosen theme is kept after a reload", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Dark", { exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("Settings links to ways to support the project", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("link", { name: "Buy me a coffee" })).toHaveAttribute(
    "href",
    "https://www.buymeacoffee.com/shahnawazhossan",
  );
  await expect(page.getByRole("link", { name: "Support me on Ko-fi" })).toHaveAttribute(
    "href",
    "https://ko-fi.com/mdshahnawazhossan",
  );
  await expect(page.getByRole("link", { name: "Star it on GitHub" })).toBeVisible();
});
