import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { createGzip } from "node:zlib";

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const COMPRESSED = new Set([".css", ".html", ".js", ".json", ".svg", ".txt"]);

const SECURITY_HEADERS = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

/** Returns the file to serve for a request path, or null when it is outside `root` or missing. */
async function findFile(root, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0") || decoded.includes("\\")) return null;

  const base = resolve(root);
  const target = resolve(base, `.${decoded.startsWith("/") ? decoded : `/${decoded}`}`);
  if (target !== base && !target.startsWith(base + sep)) return null;

  for (const candidate of [target, resolve(target, "index.html"), `${target}.html`]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return { path: candidate, size: info.size };
  }
  return null;
}

/** Creates an HTTP server for a folder of static files. */
export function createStaticServer({ root, basePath = "" }) {
  return createServer((request, response) => {
    void handle(request, response).catch(() => {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    });
  });

  async function handle(request, response) {
    const send = (status, headers = {}, body = "") => {
      response.writeHead(status, { ...SECURITY_HEADERS, ...headers });
      response.end(body);
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      return send(405, { Allow: "GET, HEAD" });
    }

    let pathname = (request.url ?? "/").split(/[?#]/, 1)[0];
    if (basePath) {
      if (pathname === basePath) return send(308, { Location: `${basePath}/` });
      if (!pathname.startsWith(`${basePath}/`)) return send(404);
      pathname = pathname.slice(basePath.length);
    }

    const file = await findFile(root, pathname);
    const served = file ?? (await findFile(root, "/404.html"));
    if (!served) return send(404, { "Content-Type": "text/plain; charset=utf-8" }, "Not found");

    const extension = extname(served.path);
    const gzip =
      COMPRESSED.has(extension) && /\bgzip\b/.test(request.headers["accept-encoding"] ?? "");

    response.writeHead(file ? 200 : 404, {
      ...SECURITY_HEADERS,
      "Cache-Control": pathname.startsWith("/_next/static/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      ...(gzip ? { "Content-Encoding": "gzip" } : { "Content-Length": served.size }),
      "Content-Type": TYPES[extension] ?? "application/octet-stream",
      Vary: "Accept-Encoding",
    });
    if (request.method === "HEAD") return response.end();
    const stream = createReadStream(served.path).on("error", () => response.destroy());
    if (gzip) stream.pipe(createGzip()).pipe(response);
    else stream.pipe(response);
  }
}
