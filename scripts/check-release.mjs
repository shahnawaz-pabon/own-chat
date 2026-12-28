/** Checks that a tag, both package files and the changelog agree. Usage: node scripts/check-release.mjs v1.2.3 */
import { readFile } from "node:fs/promises";

const tag = process.argv[2] ?? "";
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const problems = [];

if (!/^v\d+\.\d+\.\d+(-[\w.]+)?$/.test(tag))
  problems.push(`“${tag}” is not a version tag like v1.2.3`);
const version = tag.slice(1);

for (const path of ["package.json", "package-lock.json", "cli/package.json"]) {
  const found = JSON.parse(await read(path)).version;
  if (found !== version) problems.push(`${path} has version ${found}`);
}
if (!(await read("CHANGELOG.md")).includes(`## [${version}]`)) {
  problems.push(`CHANGELOG.md has no section for ${version}`);
}

if (problems.length) {
  console.error(`Cannot release ${tag}:\n- ${problems.join("\n- ")}`);
  process.exitCode = 1;
}
