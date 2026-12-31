import { test as base, type Page } from "@playwright/test";

/** The addresses that the setup screen checks. */
export const LOCAL_ADDRESSES = /^http:\/\/localhost:(11434|1234|8000)\//;

/** Hides servers that really run on this computer, so that they cannot change a result. */
export const test = base.extend({
  page: async ({ page }, run) => {
    await page.route(LOCAL_ADDRESSES, (route) => route.abort("connectionrefused"));
    await run(page);
  },
});

export const SERVER = "http://127.0.0.1:4010/v1";

/** Opens the app already connected to the mock server. */
export async function openConnected(page: Page, model = "mock/text") {
  const connection = { id: "mock", preset: "custom", name: "Mock", baseUrl: SERVER, model };
  await page.addInitScript(
    (value) => {
      if (!localStorage.getItem("own-chat:connections")) {
        localStorage.setItem("own-chat:connections", value);
      }
    },
    JSON.stringify({ connections: [connection], activeId: "mock" }),
  );
  await page.goto("./");
}

export const composer = (page: Page) => page.getByRole("textbox", { name: /^Message / });

export async function send(page: Page, text: string) {
  await composer(page).fill(text);
  await composer(page).press("Enter");
}

export const replies = (page: Page) => page.getByRole("article", { name: /^Reply from/ });
