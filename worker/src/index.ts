import { handle, type DemoEnv } from "./handler";

export { DailyCount } from "./daily-count";

export default {
  fetch: (request, env) => handle(request, env),
} satisfies ExportedHandler<DemoEnv>;
