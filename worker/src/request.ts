/** A reason to refuse a request, sent to the visitor in the format of the OpenAI API. */
export class Refusal extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

const MAX_MESSAGES = 50;
const ROLES = new Set(["system", "user", "assistant"]);
const FREE_MODEL = /^[\w.~-]+\/[\w.-]+:free$/;

export const isFreeModel = (id: unknown): id is string =>
  typeof id === "string" && FREE_MODEL.test(id);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Reads the body, and stops as soon as it is larger than allowed, whatever its headers claim. */
export async function readBody(request: Request, maxBytes: number): Promise<string> {
  const tooLarge = new Refusal(413, "This chat is too long for the demo. Start a new one.");
  if (Number(request.headers.get("Content-Length")) > maxBytes) throw tooLarge;
  if (!request.body) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of request.body) {
    const bytes: Uint8Array = chunk;
    size += bytes.byteLength;
    if (size > maxBytes) throw tooLarge;
    text += decoder.decode(bytes, { stream: true });
  }
  return text + decoder.decode();
}

/**
 * Builds a new request from the few fields the demo supports. Everything else is dropped, because
 * other options, such as plugins and fallback models, can cost money even with a free model.
 */
export function buildUpstreamRequest(text: string, maxTokens: number) {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Refusal(400, "The request is not valid JSON.");
  }
  if (!isObject(body)) throw new Refusal(400, "The request is not valid.");

  const { model, messages, temperature, max_tokens: requested } = body;
  if (!isFreeModel(model)) throw new Refusal(403, "The demo only offers free models.");
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MESSAGES) {
    throw new Refusal(400, `Send between 1 and ${MAX_MESSAGES} messages.`);
  }

  return {
    model,
    messages: messages.map((message: unknown) => {
      if (!isObject(message) || typeof message.content !== "string") {
        throw new Refusal(400, "The demo only accepts text messages.");
      }
      const { role, content } = message;
      if (typeof role !== "string" || !ROLES.has(role)) {
        throw new Refusal(400, "A message has an unknown role.");
      }
      return { role, content };
    }),
    temperature:
      typeof temperature === "number" && temperature >= 0 && temperature <= 2
        ? temperature
        : undefined,
    max_tokens:
      typeof requested === "number" && requested >= 1
        ? Math.min(Math.floor(requested), maxTokens)
        : maxTokens,
    stream: true,
    // A second guard: OpenRouter refuses the request if it would cost anything.
    provider: { max_price: { prompt: 0, completion: 0, request: 0 } },
  };
}
