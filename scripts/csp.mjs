/** Adds a Content Security Policy to every exported page. */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { addPolicy } from "./policy.mjs";

const OUT = "out";

const files = await readdir(OUT, { recursive: true });
const pages = files.filter((name) => name.endsWith(".html"));
if (!pages.length) throw new Error(`No pages found in ${OUT}`);

for (const page of pages) {
  const path = join(OUT, page);
  await writeFile(path, addPolicy(await readFile(path, "utf8")));
}

console.warn(`Added a Content Security Policy to ${pages.length} pages`);
