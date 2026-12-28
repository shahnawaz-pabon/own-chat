/** Copies the exported app and the license into the package. Run `npm run build` in the repository root first. */
import { cp, readFile, rm } from "node:fs/promises";

const from = new URL("../out/", import.meta.url);
const to = new URL("./app/", import.meta.url);

const page = await readFile(new URL("index.html", from), "utf8").catch(() => {
  throw new Error("There is no build to package. Run “npm run build” in the repository root.");
});
if (!page.includes('"/_next/')) {
  throw new Error("The build uses a base path. Run “npm run build” without BASE_PATH.");
}
await rm(to, { recursive: true, force: true });
await cp(from, to, { recursive: true });
await cp(new URL("../LICENSE", import.meta.url), new URL("LICENSE", import.meta.url));
