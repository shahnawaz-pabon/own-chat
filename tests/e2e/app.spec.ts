import { expect, test } from "@playwright/test";

test("the app loads without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./");
  await expect(page).toHaveTitle(/Own Chat/);
  await expect(page.getByRole("textbox").first()).toBeVisible();
  expect(errors).toEqual([]);
});
