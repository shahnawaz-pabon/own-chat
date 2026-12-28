/**
 * Adds a Content Security Policy to every exported page. A static site cannot use nonces, so each
 * page lists the hashes of its own inline scripts instead.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT = "out";
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;

function policy(hashes) {
  return [
    "default-src 'none'",
    `script-src 'self' ${hashes.join(" ")}`,
    // Highlighted code and formulas set their colours and positions in style attributes.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:",
    // Users choose their own server, so any address must be reachable, also on a home network.
    "connect-src 'self' https: http:",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

const files = await readdir(OUT, { recursive: true });
const pages = files.filter((name) => name.endsWith(".html"));
if (!pages.length) throw new Error(`No pages found in ${OUT}`);

for (const page of pages) {
  const path = join(OUT, page);
  const html = await readFile(path, "utf8");
  const hashes = new Set(
    Array.from(
      html.matchAll(INLINE_SCRIPT),
      ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
    ),
  );
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy([...hashes])}"/>`;
  // The policy only covers what comes after it, so it goes first, right behind the encoding.
  const result = html.replace(/<head>(<meta charSet="utf-8"\s*\/>)?/i, (head) => head + meta);
  if (result === html) throw new Error(`${page} has no <head>`);
  await writeFile(path, result);
}

console.warn(`Added a Content Security Policy to ${pages.length} pages`);
