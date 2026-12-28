import { describe, expect, it } from "vitest";
import { splitThinking } from "@/lib/stream/think";

describe("splitThinking", () => {
  it.each([
    ["Hello", "", "Hello"],
    ["<think>why</think>\n\nBecause", "why", "Because"],
    ["\n<thinking>why</thinking>Because", "why", "Because"],
    ["<think>still going", "still going", ""],
    ["<thi", "", ""],
    ["<table>", "", "<table>"],
    ["Use the <think> tag", "", "Use the <think> tag"],
    ["", "", ""],
  ])("%j", (raw, reasoning, answer) => expect(splitThinking(raw)).toEqual({ reasoning, answer }));

  it("never shows part of the tag as an answer while streaming", () => {
    const full = "<think>a</think>b";
    const answers = Array.from(full, (_, i) => splitThinking(full.slice(0, i + 1)).answer);
    expect(answers.filter(Boolean)).toEqual(["b"]);
  });
});
