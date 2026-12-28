import { buildUpstreamRequest, isFreeModel, readBody, Refusal } from "./request";

export interface DemoEnv {
  /** Secret. Set it with `wrangler secret put OPENROUTER_API_KEY`. */
  OPENROUTER_API_KEY: string;
  ALLOWED_ORIGINS: string;
  DAILY_LIMIT: string;
  MAX_TOKENS: string;
  MAX_BODY_BYTES: string;
  /** Replaces OpenRouter in tests. */
  UPSTREAM_URL?: string;
  VISITOR_LIMIT: { limit: (options: { key: string }) => Promise<{ success: boolean }> };
  DAILY_COUNT: { getByName: (name: string) => { take: (limit: number) => Promise<boolean> } };
}

const OPENROUTER = "https://openrouter.ai/api/v1";

const allowedOrigins = (env: DemoEnv) => env.ALLOWED_ORIGINS.split(",").map((item) => item.trim());

function corsHeaders(origin: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST",
    "Access-Control-Expose-Headers": "Retry-After",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function secondsUntilTomorrow(now: Date): number {
  const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.ceil((tomorrow - now.getTime()) / 1000);
}

/** Lists the free models that answer with text. */
async function listModels(env: DemoEnv): Promise<Response> {
  const response = await fetch(`${env.UPSTREAM_URL ?? OPENROUTER}/models`, {
    cf: { cacheEverything: true, cacheTtl: 3600 },
  });
  if (!response.ok) throw new Refusal(502, "The list of models is not available right now.");
  const { data } = await response.json<{ data: { id: string; name: string }[] }>();
  const free = data
    .filter(({ id }) => isFreeModel(id))
    // Attachments with images are not part of the demo.
    .map((model) => ({ ...model, architecture: { input_modalities: ["text"] } }));
  return Response.json({ data: free });
}

async function chat(request: Request, env: DemoEnv): Promise<Response> {
  // Check everything that costs nothing first, so that bad requests do not use up the day.
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await env.VISITOR_LIMIT.limit({ key: visitor });
  if (!success) throw new Refusal(429, "You are sending messages too quickly.", 60);

  const text = await readBody(request, Number(env.MAX_BODY_BYTES));
  const body = buildUpstreamRequest(text, Number(env.MAX_TOKENS));

  const now = new Date();
  const today = env.DAILY_COUNT.getByName(now.toISOString().slice(0, 10));
  if (!(await today.take(Number(env.DAILY_LIMIT)))) {
    throw new Refusal(
      429,
      "The demo has reached its limit for today. Connect your own key to continue.",
      secondsUntilTomorrow(now),
    );
  }

  const response = await fetch(`${env.UPSTREAM_URL ?? OPENROUTER}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    // Stops the reply when the visitor presses Stop or closes the page.
    signal: request.signal,
  });

  if (!response.ok) {
    // These are about the demo's own key and account, which the visitor cannot change.
    if (response.status === 401 || response.status === 402 || response.status === 403) {
      throw new Refusal(503, "The demo is not available right now. Connect your own key instead.");
    }
    if (response.status === 429) {
      throw new Refusal(429, "This free model is busy. Try another one, or wait a moment.");
    }
    throw new Refusal(502, "The model did not answer. Try another one.");
  }
  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "text/event-stream",
      "Cache-Control": "no-store",
    },
  });
}

async function route(request: Request, env: DemoEnv): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (request.method === "GET" && pathname === "/v1/models") return listModels(env);
  if (request.method === "POST" && pathname === "/v1/chat/completions") return chat(request, env);
  throw new Refusal(404, "Not found.");
}

/**
 * Forwards chats to free OpenRouter models. The origin check keeps other websites from using the
 * demo, but other programs can fake it. The limits are what protects the account.
 * Nothing about a message is logged.
 */
export async function handle(request: Request, env: DemoEnv): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (!origin || !allowedOrigins(env).includes(origin)) {
    return Response.json(
      { error: { message: "This site may not use the demo." } },
      { status: 403 },
    );
  }
  const cors = corsHeaders(origin);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  let response: Response;
  try {
    response = await route(request, env);
  } catch (error) {
    const refusal =
      error instanceof Refusal ? error : new Refusal(502, "The demo could not reach the model.");
    response = Response.json(
      { error: { message: refusal.message } },
      {
        status: refusal.status,
        headers: refusal.retryAfter ? { "Retry-After": String(refusal.retryAfter) } : {},
      },
    );
  }
  for (const [name, value] of Object.entries(cors)) response.headers.set(name, value);
  return response;
}
