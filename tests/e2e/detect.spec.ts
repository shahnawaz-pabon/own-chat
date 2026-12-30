import { expect, type Page, type Route } from "@playwright/test";
import { composer, LOCAL_ADDRESSES, openConnected, test } from "./helpers";

const OLLAMA = "http://localhost:11434/**";
const headers = { "Access-Control-Allow-Origin": "*" };
const ollama = (route: Route) =>
  route.fulfill({ headers, json: { data: [{ id: "llama3.2" }, { id: "qwen3" }] } });

const localRequests = (page: Page) => {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (LOCAL_ADDRESSES.test(request.url())) urls.push(request.url());
  });
  return urls;
};

/** Serves the app from a public address. */
async function openPublicSite(page: Page, baseURL = "") {
  const { origin, pathname } = new URL(baseURL);
  await page.route("https://own-chat.test/**", async (route) => {
    const url = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: origin + url.pathname }) });
  });
  await page.goto(`https://own-chat.test${pathname}`);
}

test("offers a running server and connects with one click", async ({ page }) => {
  await page.route(OLLAMA, ollama);
  await page.goto("./");
  const offer = page.getByRole("group", { name: "Ollama" });
  await expect(offer.getByRole("option")).toHaveText(["llama3.2", "qwen3"]);
  await offer.getByRole("combobox").selectOption("qwen3");
  await offer.getByRole("button", { name: "Use Ollama" }).click();
  await expect(composer(page)).toBeFocused();
  await expect(page.getByRole("button", { name: /^Model: qwen3/ })).toBeVisible();
  const saved: unknown = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("own-chat:connections") ?? "{}"),
  );
  expect(saved).toMatchObject({
    connections: [{ preset: "ollama", baseUrl: "http://localhost:11434/v1", model: "qwen3" }],
  });
});

test("explains a local server that does not allow this page", async ({ page }) => {
  await page.addInitScript(() => {
    // Intercepted requests skip the CORS check, so a refusal is imitated here.
    const original = window.fetch;
    window.fetch = (input, init) =>
      typeof input === "string" && input.startsWith("http://localhost:11434")
        ? init?.mode === "no-cors"
          ? Promise.resolve(new Response())
          : Promise.reject(new TypeError("Failed to fetch"))
        : original(input, init);
  });
  await page.goto("./");
  const notice = page.locator("main").getByRole("alert");
  await expect(notice).toContainText("Ollama is running, but it does not allow this site");
  await expect(notice).toContainText("OLLAMA_ORIGINS=http://127.0.0.1:4000 ollama serve");
  await expect(notice.getByRole("button", { name: "Check again" })).toBeVisible();
});

test("does not look for servers once a connection exists", async ({ page }) => {
  const requests = localRequests(page);
  await openConnected(page);
  await expect(composer(page)).toBeVisible();
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});

test("the public site looks for servers only when asked", async ({ page, baseURL }) => {
  // WebKit can block these requests before they reach the network, so the calls are counted.
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.startsWith("http://localhost:")) performance.mark("local-check", { detail: url });
      return original(input, init);
    };
  });
  const checked = () =>
    page.evaluate(() =>
      performance.getEntriesByName("local-check").map((mark) => {
        return String((mark as PerformanceMark).detail);
      }),
    );
  await openPublicSite(page, baseURL);
  const button = page.getByRole("button", { name: "Find local servers" });
  await expect(button).toBeVisible();
  await page.waitForTimeout(500);
  expect(await checked()).toEqual([]);
  await button.click();
  await expect(page.getByText(/^No server answered/)).toBeVisible();
  const ports = new Set((await checked()).map((url) => new URL(url).port));
  expect([...ports].toSorted()).toEqual(["11434", "1234", "8000"]);
});
