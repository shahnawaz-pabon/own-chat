#!/usr/bin/env node
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createStaticServer } from "./server.mjs";

const DEFAULT_PORT = 4141;

const HELP = `Usage: own-chat [options]

Serves Own Chat on this computer.

Options:
  -p, --port <number>  Port to use (default: ${DEFAULT_PORT}). Chats are stored per port,
                       so use the same one each time.
      --host <address> Address to listen on (default: 127.0.0.1). Use 0.0.0.0 to
                       reach the app from other devices on your network.
  -o, --open           Open the app in your browser
  -v, --version        Show the version
  -h, --help           Show this help`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readOptions() {
  try {
    return parseArgs({
      options: {
        port: { type: "string", short: "p", default: process.env.PORT ?? String(DEFAULT_PORT) },
        host: { type: "string", default: "127.0.0.1" },
        open: { type: "boolean", short: "o", default: false },
        version: { type: "boolean", short: "v", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    }).values;
  } catch (error) {
    return fail(`${error.message}\n\n${HELP}`);
  }
}

function openBrowser(url) {
  const [command, args] = {
    darwin: ["open", [url]],
    win32: ["cmd", ["/c", "start", "", url]],
  }[process.platform] ?? ["xdg-open", [url]];
  spawn(command, args, { stdio: "ignore", detached: true })
    .on("error", () => console.error("Could not open a browser. Open the address yourself."))
    .unref();
}

const options = readOptions();

if (options.help) {
  console.log(HELP);
  process.exit();
}
if (options.version) {
  console.log(JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8")).version);
  process.exit();
}

const port = Number(options.port);
if (!/^\d+$/.test(options.port) || port > 65535) fail(`“${options.port}” is not a valid port.`);

const server = createStaticServer({ root: fileURLToPath(new URL("app", import.meta.url)) });

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    fail(`Port ${port} is already in use. Own Chat may already be running at http://localhost:${port}.
To use another port, run: own-chat --port ${port + 1}`);
  }
  fail(`Could not start: ${error.message}`);
});

server.listen(port, options.host, () => {
  const url = `http://localhost:${server.address().port}`;
  console.log(`Own Chat is running at ${url}\nPress Ctrl+C to stop.`);
  if (options.open) openBrowser(url);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => process.exit());
    server.closeAllConnections();
  });
}
