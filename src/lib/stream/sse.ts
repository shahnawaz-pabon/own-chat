/**
 * Reads a server-sent event stream and yields the data of each event.
 * Events, lines and multi-byte characters may all be split across network chunks.
 */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let data: string[] = [];

  function* takeLines(final: boolean): Generator<string> {
    // Keep a trailing "\r" back until the next chunk shows whether "\n" follows it.
    const lines = buffer.split(/\r\n|\n|\r(?!$)/);
    buffer = final ? "" : (lines.pop() ?? "");
    for (const raw of lines) {
      const line = raw.replace(/\r$/, "");
      if (line === "") {
        if (data.length) yield data.join("\n");
        data = [];
      } else if (line.startsWith("data:")) {
        data.push(line.slice(5).replace(/^ /, ""));
      }
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      yield* takeLines(done);
      if (done) break;
    }
    if (data.length) yield data.join("\n");
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
