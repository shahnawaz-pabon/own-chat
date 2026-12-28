/** Serves the exported app for Playwright, under the same sub-path it was built for. */
import { createStaticServer } from "../cli/server.mjs";

const basePath = process.env.BASE_PATH ?? "";
createStaticServer({ root: "out", basePath }).listen(Number(process.env.PORT ?? 4000), "127.0.0.1");
