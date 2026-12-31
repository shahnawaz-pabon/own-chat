/** The Content Security Policy that every build of the app uses. */
import { createHash } from "node:crypto";

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;

/**
 * A static page cannot use nonces, so it lists the hashes of its own inline scripts instead.
 * `files` is where the page may load its other files from.
 */
function policy(hashes, files) {
  const scripts = files === "'self'" ? [files, ...hashes] : hashes;
  return [
    "default-src 'none'",
    `script-src ${scripts.join(" ")}`,
    // Highlighted code and formulas set their colours and positions in style attributes.
    `style-src ${files === "'self'" ? "'self' " : ""}'unsafe-inline'`,
    `font-src ${files}`,
    `img-src ${files === "'self'" ? "'self' " : ""}data: blob:`,
    // Users choose their own server, so any address must be reachable, also on a home network.
    `connect-src ${files === "'self'" ? "'self' " : ""}https: http:`,
    ...(files === "'self'" ? ["manifest-src 'self'"] : []),
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** Adds the policy to a page. `files` is `'self'` for the site and `data:` for the single file. */
export function addPolicy(html, files = "'self'") {
  const hashes = new Set(
    Array.from(
      html.matchAll(INLINE_SCRIPT),
      ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
    ),
  );
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy([...hashes], files)}"/>`;
  // The policy only covers what comes after it, so it goes first, right behind the encoding.
  const result = html.replace(/<head>(\s*<meta charSet="utf-8"\s*\/>)?/i, (head) => head + meta);
  if (result === html) throw new Error("The page has no <head>");
  return result;
}
