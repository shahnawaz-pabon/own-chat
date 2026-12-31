import { readEvents } from "../stream/sse";
import {
  ApiError,
  InterruptedError,
  type ChatDelta,
  type ChatRequest,
  type Endpoint,
  type ModelInfo,
  type ProviderAdapter,
  type Usage,
} from "./types";

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null;
const asString = (value: unknown) => (typeof value === "string" ? value : undefined);
const asNumber = (value: unknown) => (typeof value === "number" ? value : undefined);
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Trims a pasted URL to the API root, so ".../v1/chat/completions/" also works. */
export function normalizeBaseUrl(input: string): string {
  const trimmed = input.trim();
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  const url = new URL(withScheme);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new TypeError("Unsupported URL");
  url.search = "";
  url.hash = "";
  url.username = "";
  url.password = "";
  return url.href.replace(/\/+$/, "").replace(/\/(chat\/completions|models)$/, "");
}

function headers({ apiKey }: Endpoint): Record<string, string> {
  return apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
}

function errorMessage(body: unknown): string | undefined {
  if (!isObject(body)) return undefined;
  if (typeof body.error === "string") return body.error;
  if (isObject(body.error)) return asString(body.error.message);
  return asString(body.message) ?? asString(body.detail);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function check(response: Response): Promise<Response> {
  if (response.ok) return response;
  const text = await response.text().catch(() => "");
  const retryAfter = Number(response.headers.get("Retry-After"));
  throw new ApiError(
    response.status,
    (errorMessage(parseJson(text)) ?? response.statusText) || `HTTP ${response.status}`,
    retryAfter > 0 ? retryAfter : undefined,
  );
}

function toModel(value: unknown): ModelInfo[] {
  if (!isObject(value)) return [];
  const id = asString(value.id);
  if (!id) return [];
  const architecture = isObject(value.architecture) ? value.architecture : {};
  const modalities = architecture.input_modalities;
  return [
    {
      id,
      name: asString(value.name) ?? id,
      contextLength: asNumber(value.context_length) ?? asNumber(value.max_model_len),
      images: Array.isArray(modalities) ? modalities.includes("image") : undefined,
    },
  ];
}

function toUsage(value: unknown): Usage | undefined {
  if (!isObject(value)) return undefined;
  const input = asNumber(value.prompt_tokens);
  const output = asNumber(value.completion_tokens);
  if (input === undefined && output === undefined) return undefined;
  return { input: input ?? 0, output: output ?? 0 };
}

function toDelta(event: unknown): ChatDelta | null {
  if (!isObject(event)) return null;
  const usage = toUsage(event.usage);
  const choice = asList(event.choices)[0];
  // Usage usually arrives last, in an event without choices.
  if (!isObject(choice)) return usage ? { usage } : null;
  // Some servers ignore `stream` and answer with a complete message.
  const delta = isObject(choice.delta) ? choice.delta : choice.message;
  const source = isObject(delta) ? delta : {};
  return {
    text: asString(source.content),
    reasoning: asString(source.reasoning_content) ?? asString(source.reasoning),
    finishReason: asString(choice.finish_reason),
    usage,
  };
}

/** Servers can report a failure after a 200, as an event in the stream or instead of one. */
function readDelta(event: unknown): ChatDelta | null {
  const failure = errorMessage(event);
  if (failure && isObject(event)) {
    const code = isObject(event.error) ? asNumber(event.error.code) : undefined;
    throw new ApiError(code ?? 502, failure);
  }
  return toDelta(event);
}

async function* readReply(body: ReadableStream<Uint8Array>, signal?: AbortSignal) {
  try {
    yield* readEvents(body);
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new InterruptedError("The connection broke", { cause: error });
  }
}

/** Servers that refused a request because it asked for token usage. */
const withoutUsage = new Set<string>();

async function requestReply(endpoint: Endpoint, request: ChatRequest, signal?: AbortSignal) {
  const post = (usage: boolean) =>
    fetch(`${endpoint.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers(endpoint) },
      body: JSON.stringify({
        model: request.model,
        messages: request.messages,
        stream: true,
        stream_options: usage ? { include_usage: true } : undefined,
        temperature: request.temperature,
        max_tokens: request.maxTokens,
      }),
      signal,
    });

  if (withoutUsage.has(endpoint.baseUrl)) return post(false);
  const response = await post(true);
  if (response.status !== 400 && response.status !== 422) return response;
  // Strict servers refuse fields they do not know, and rarely say which one. Ask again without it.
  const retry = await post(false);
  if (retry.ok) withoutUsage.add(endpoint.baseUrl);
  return retry;
}

export const openAICompatible: ProviderAdapter = {
  async listModels(endpoint, signal) {
    const response = await check(
      await fetch(`${endpoint.baseUrl}/models`, { headers: headers(endpoint), signal }),
    );
    const body: unknown = await response.json();
    return asList(isObject(body) ? body.data : body).flatMap(toModel);
  },

  async *streamChat(endpoint: Endpoint, request: ChatRequest, signal?: AbortSignal) {
    const response = await check(await requestReply(endpoint, request, signal));

    if (!response.headers.get("Content-Type")?.includes("text/event-stream")) {
      const delta = readDelta(await response.json());
      if (delta) yield delta;
      return;
    }
    if (!response.body) return;

    let finished = false;
    for await (const data of readReply(response.body, signal)) {
      if (data === "[DONE]") return;
      const delta = readDelta(parseJson(data));
      if (delta) {
        if (delta.finishReason) finished = true;
        yield delta;
      }
    }
    // A stream that ends without a finish signal was cut off, not completed.
    if (!finished) throw new InterruptedError("The stream ended early");
  },
};

/** OpenRouter lists its models without a key, so the key needs a request of its own. */
export const openRouter: ProviderAdapter = {
  ...openAICompatible,
  async checkKey(endpoint, signal) {
    await check(await fetch(`${endpoint.baseUrl}/key`, { headers: headers(endpoint), signal }));
  },
};
