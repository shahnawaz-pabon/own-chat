import { describe, expect, it } from "vitest";
import { readEvents } from "@/lib/stream/sse";

function streamOf(text: string, size: number) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
      controller.close();
    },
  });
}

const collect = async (text: string, size = 1) => Array.fromAsync(readEvents(streamOf(text, size)));

describe("readEvents", () => {
  it.each([1, 2, 3, 7, 1000])("gives the same result in chunks of %i bytes", async (size) => {
    const text = 'data: {"a":"héllo 👋"}\n\n: comment\n\ndata: 二\r\n\r\ndata: [DONE]\n\n';
    expect(await collect(text, size)).toEqual(['{"a":"héllo 👋"}', "二", "[DONE]"]);
  });

  it("joins multi-line data and ignores other fields", async () => {
    expect(await collect("event: x\nid: 1\ndata: a\ndata:b\n\n")).toEqual(["a\nb"]);
  });

  it("yields a last event that has no blank line after it", async () => {
    expect(await collect("data: one\n\ndata: two")).toEqual(["one", "two"]);
  });

  it("cancels the stream when the reader stops early", async () => {
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      pull: (controller) => controller.enqueue(new TextEncoder().encode("data: x\n\n")),
      cancel: () => {
        cancelled = true;
      },
    });
    for await (const _ of readEvents(stream)) break;
    expect(cancelled).toBe(true);
  });
});
