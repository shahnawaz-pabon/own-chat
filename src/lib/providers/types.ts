export interface Endpoint {
  baseUrl: string;
  apiKey?: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  contextLength?: number;
  /** Whether the model accepts images. Undefined when the server does not say. */
  images?: boolean;
}

export type ContentPart =
  { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export interface ApiMessage {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
}

export interface ChatRequest {
  model: string;
  messages: ApiMessage[];
  temperature?: number;
  maxTokens?: number;
}

/** Tokens as the provider counts them. */
export interface Usage {
  /** Tokens sent: the system prompt, the conversation and attachments. */
  input: number;
  /** Tokens received, including reasoning. */
  output: number;
}

export interface ChatDelta {
  text?: string;
  reasoning?: string;
  /** Set on the last delta when the server reports why it stopped, such as "length". */
  finishReason?: string;
  /** The total for this reply so far. A later value replaces an earlier one. */
  usage?: Usage;
}

/** Everything the app needs from an LLM API. Implement this to support a new kind of provider. */
export interface ProviderAdapter {
  /** Rejects when the key is not valid, for APIs whose model list is public. */
  checkKey?(endpoint: Endpoint, signal?: AbortSignal): Promise<void>;
  listModels(endpoint: Endpoint, signal?: AbortSignal): Promise<ModelInfo[]>;
  streamChat(
    endpoint: Endpoint,
    request: ChatRequest,
    signal?: AbortSignal,
  ): AsyncIterable<ChatDelta>;
}

/** The server accepted the request, but the connection broke before the reply was complete. */
export class InterruptedError extends Error {
  override name = "InterruptedError";
}

/** The server answered, but with a failure. Network failures are thrown as they are. */
export class ApiError extends Error {
  override name = "ApiError";

  constructor(
    readonly status: number,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}
