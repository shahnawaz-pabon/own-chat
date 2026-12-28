import { describe, expect, it } from "vitest";
import { hasMath, normalizeMath } from "@/features/markdown/math";

describe("normalizeMath", () => {
  it.each([
    ["Inline $x^2$ here", "Inline $$x^2$$ here"],
    ["$x$", "$$x$$"],
    ["\\(a+b\\)", "$$a+b$$"],
    ["\\[a+b\\]", "\n$$\na+b\n$$\n"],
    ["$$a$$", "$$a$$"],
  ])("converts %j", (input, expected) => expect(normalizeMath(input)).toBe(expected));

  it.each([
    "It costs $5 and $10.",
    "From $5 to $10, or $3",
    "A lone $ sign",
    "\\$5 and \\$6",
    "`$x$` and ``\\(y\\)``",
    "```sh\necho $HOME $PATH$\n```",
    "~~~\n\\[x\\]\n~~~",
    "```sh\nstill streaming $x$",
  ])("leaves %j alone", (input) => {
    expect(normalizeMath(input)).toBe(input);
    expect(hasMath(input)).toBe(false);
  });
});
