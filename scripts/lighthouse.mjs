/**
 * Checks the exported app in `out/` with Lighthouse, on its slow-phone settings. Scores vary
 * between runs, so each one is the median of three.
 */
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import { createStaticServer } from "../cli/server.mjs";

const RUNS = 3;
const MINIMUM = { performance: 90, accessibility: 95, "best-practices": 95 };
const METRICS = [
  "first-contentful-paint",
  "largest-contentful-paint",
  "speed-index",
  "total-blocking-time",
  "cumulative-layout-shift",
];

const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

const server = createStaticServer({ root: "out" });
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const chrome = await launch({ chromeFlags: ["--headless=new", "--no-sandbox"] });

try {
  const reports = [];
  for (let run = 0; run < RUNS; run += 1) {
    const result = await lighthouse(`http://127.0.0.1:${server.address().port}/`, {
      port: chrome.port,
      onlyCategories: Object.keys(MINIMUM),
      logLevel: "error",
    });
    if (!result) throw new Error("Lighthouse returned no result");
    reports.push(result.lhr);
  }

  for (const [id, minimum] of Object.entries(MINIMUM)) {
    const score = Math.round(median(reports.map((r) => r.categories[id]?.score ?? 0)) * 100);
    if (score < minimum) process.exitCode = 1;
    console.warn(`${score < minimum ? "FAIL" : "pass"}  ${id}: ${score} (minimum ${minimum})`);
  }
  for (const id of METRICS) {
    const value = median(reports.map((r) => r.audits[id]?.numericValue ?? 0));
    console.warn(
      `      ${id}: ${id.endsWith("shift") ? value.toFixed(3) : `${Math.round(value)} ms`}`,
    );
  }
  for (const { id, title, score, scoreDisplayMode } of Object.values(reports[0].audits)) {
    if (score === 0 && scoreDisplayMode === "binary") console.warn(`      ${id}: ${title}`);
  }
} finally {
  chrome.kill();
  server.close();
  server.closeAllConnections();
}
