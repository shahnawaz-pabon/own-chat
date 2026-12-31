/**
 * A small OpenAI-compatible server for tests. The last user message picks the behaviour:
 * "/error 429", "/slow", "/reasoning", "/think", "/markdown", "/break", "/filter" and "/echo".
 * Anything else gets a greeting.
 */
import { createServer } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";

const MARKDOWN = `# Heading

| Name | Value |
| --- | --- |
| alpha | 1 |

Inline $x^2$ and a block:

$$\\int_0^1 x\\,dx = \\frac{1}{2}$$

\`\`\`js
const first = 1;
\`\`\`

\`\`\`python
second = 2
\`\`\`

<img src="x" onerror="window.__pwned = true"> [bad](javascript:window.__pwned=true)
`;

const models = [
  { id: "mock/text", name: "Mock Text", architecture: { input_modalities: ["text"] } },
  { id: "mock/vision", name: "Mock Vision", architecture: { input_modalities: ["text", "image"] } },
];

const textOf = (content) =>
  typeof content === "string" ? content : (content ?? []).map((part) => part.text ?? "").join("");

async function readJson(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return JSON.parse(body || "{}");
}

async function handle(request, response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "*, Authorization");
  response.setHeader("Access-Control-Expose-Headers", "Retry-After");
  if (request.method === "OPTIONS") return response.writeHead(204).end();

  const json = (status, value, headers = {}) => {
    response.writeHead(status, { "Content-Type": "application/json", ...headers });
    response.end(JSON.stringify(value));
  };

  if (request.headers.authorization === "Bearer bad-key") {
    return json(401, { error: { message: "Invalid API key" } });
  }
  if (request.url === "/v1/models") return json(200, { data: models });
  if (request.url !== "/v1/chat/completions") return json(404, { error: { message: "Not found" } });

  const { messages = [], stream, ...options } = await readJson(request);
  const prompt = textOf(messages.findLast((message) => message.role === "user")?.content);
  const failure = /^\/error (\d+)/.exec(prompt);
  if (failure) {
    return json(Number(failure[1]), { error: { message: "Mock failure" } }, { "Retry-After": "7" });
  }
  if (!stream) return json(200, { choices: [{ message: { role: "assistant", content: "ok" } }] });

  response.writeHead(200, { "Content-Type": "text/event-stream" });
  const send = (delta) =>
    response.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta }] })}\n\n`);

  let answer = "Hello from the mock model.";
  if (prompt.startsWith("/markdown")) answer = MARKDOWN;
  if (prompt.startsWith("/echo")) answer = JSON.stringify({ messages, options });
  if (prompt.startsWith("/slow")) answer = "tick ".repeat(200);
  if (prompt.startsWith("/reasoning")) send({ reasoning: "Thinking about it." });

  if (prompt.startsWith("/think")) answer = `<think>Tagged thought.</think>${answer}`;

  for (const [index, piece] of (answer.match(/[\s\S]{1,12}/g) ?? []).entries()) {
    if (response.destroyed) return;
    if (prompt.startsWith("/break") && index === 1) {
      await sleep(150);
      return response.destroy();
    }
    send({ content: piece });
    await sleep(prompt.startsWith("/slow") ? 50 : 1);
  }
  const finish_reason = prompt.startsWith("/filter") ? "content_filter" : "stop";
  response.write(
    `data: ${JSON.stringify({ choices: [{ index: 0, delta: {}, finish_reason }] })}\n\n`,
  );
  if (options.stream_options?.include_usage) {
    const usage = { prompt_tokens: 1000, completion_tokens: 50, total_tokens: 1050 };
    response.write(`data: ${JSON.stringify({ choices: [], usage })}\n\n`);
  }
  response.end("data: [DONE]\n\n");
}

export function createMockServer() {
  return createServer((request, response) => void handle(request, response));
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  createMockServer().listen(Number(process.env.MOCK_PORT ?? 4010), "127.0.0.1");
}
