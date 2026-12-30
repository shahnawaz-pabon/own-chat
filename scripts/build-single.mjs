/**
 * Builds the app as one HTML file, dist/own-chat.html, that needs no server and no installation.
 * It has the same source as the site. Usage: npm run build:single
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { startScript } from "../src/features/theme/theme.ts";
import { addPolicy } from "./policy.mjs";

const path = (name) => fileURLToPath(new URL(name, import.meta.url));

const result = await build({
  root: path("single"),
  configFile: false,
  logLevel: "error",
  resolve: {
    alias: [
      { find: "next/dynamic", replacement: path("single/dynamic.tsx") },
      { find: /^@\//, replacement: path("../src/") },
    ],
  },
  // The demo belongs to the public site.
  define: { "process.env.NEXT_PUBLIC_DEMO_URL": '""' },
  build: {
    write: false,
    target: "es2022",
    modulePreload: false,
    assetsInlineLimit: () => true,
    rolldownOptions: { input: path("single/main.tsx"), output: { codeSplitting: false } },
  },
});

const output = [result].flat().flatMap((bundle) => bundle.output);
const scripts = output.filter(({ type }) => type === "chunk");
const styles = output.filter(({ fileName }) => fileName.endsWith(".css"));
if (scripts.length !== 1 || styles.length !== 1 || output.length !== 2) {
  throw new Error(
    `Expected one script and one stylesheet, got ${output.map(({ fileName }) => fileName).join(", ")}`,
  );
}

// Inside a page, these would end the script early or change how it is read.
const js = scripts[0].code.replaceAll("</script", "\\x3C/script").replaceAll("<!--", "\\x3C!--");
// Every browser the app supports reads WOFF2, so the copies in older formats only add weight.
const css = String(styles[0].source).replace(
  /,\s*url\(["']?data:font\/(?:woff|ttf)[;,][^)]*\)\s*format\(["']?\w+["']?\)/g,
  "",
);
const icon = await readFile(path("../src/app/icon.svg"), "base64");

const parts = {
  icon: `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}" />`,
  start: `<script>${startScript}</script>`,
  styles: `<style>${css}</style>`,
  app: `<script type="module">${js}</script>`,
};
const template = await readFile(path("single/index.html"), "utf8");
const html = template.replace(/<!-- (icon|start|styles|app) -->/g, (_, name) => parts[name]);

await mkdir(path("../dist"), { recursive: true });
await writeFile(path("../dist/own-chat.html"), addPolicy(html, "data:"));
console.warn(`Wrote dist/own-chat.html (${(html.length / 1e6).toFixed(1)} MB)`);
