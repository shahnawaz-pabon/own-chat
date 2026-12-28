/** Sets the version everywhere and dates the changelog. Usage: npm run release:prepare 1.2.3 */
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";

const version = process.argv[2] ?? "";
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) throw new Error("Give a version such as 1.2.3");

const root = new URL("../", import.meta.url);
for (const folder of [root, new URL("cli/", root)]) {
  execFileSync("npm", ["version", version, "--no-git-tag-version", "--allow-same-version"], {
    cwd: folder,
    stdio: "ignore",
  });
}

const path = new URL("CHANGELOG.md", root);
const changelog = await readFile(path, "utf8");
if (!changelog.includes(`## [${version}]`)) {
  const date = new Date().toISOString().slice(0, 10);
  const next = changelog.replace(
    "## [Unreleased]\n",
    `## [Unreleased]\n\n## [${version}] - ${date}\n`,
  );
  if (next === changelog) throw new Error("CHANGELOG.md has no “Unreleased” section");
  await writeFile(path, next);
}
