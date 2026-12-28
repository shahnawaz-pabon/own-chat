import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MarkdownBase } from "@/features/markdown/MarkdownBase";
import MathMarkdown from "@/features/markdown/MathMarkdown";

afterEach(cleanup);

const ATTACKS = [
  "<script>window.pwned=1</script>",
  '<img src=x onerror="window.pwned=1">',
  "<iframe src=https://evil.test></iframe>",
  "[a](javascript:window.pwned=1)",
  "[a](JaVaScRiPt:window.pwned=1)",
  "[a](data:text/html,<script>1</script>)",
  "[a](vbscript:x)",
  "![a](https://evil.test/?q=secret)",
  "<svg/onload=window.pwned=1>",
  '<a href="https://x.test" onclick="window.pwned=1">x</a>',
  "```html\n<script>window.pwned=1</script>\n```",
  "$$\\href{javascript:window.pwned=1}{x}$$ $$\\htmlData{onclick=1}{x}$$ $$\\includegraphics{https://evil.test/x.png}$$",
];

describe("model output is safe to show", () => {
  it.each(ATTACKS)("%s", (attack) => {
    for (const Component of [MarkdownBase, MathMarkdown]) {
      const { container, unmount } = render(<Component>{attack}</Component>);
      expect(container.querySelector("script, iframe, img, object, embed, form, style")).toBeNull();
      for (const element of container.querySelectorAll("*")) {
        for (const { name, value } of element.attributes) {
          expect(name).not.toMatch(/^on/i);
          expect(value).not.toMatch(/^\s*(javascript|vbscript|data):/i);
        }
      }
      unmount();
    }
    expect("pwned" in window).toBe(false);
  });
});

describe("Markdown", () => {
  it("renders tables, lists and headings", () => {
    render(
      <MarkdownBase>{"# Title\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n- [x] done"}</MarkdownBase>,
    );
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Title");
    expect(screen.getAllByRole("cell")).toHaveLength(2);
    expect(screen.getByRole("checkbox")).toHaveProperty("checked", true);
  });

  it("highlights code and keeps its text exact", async () => {
    const code = "const a = 1;\n\n  return a;";
    const { container } = render(<MarkdownBase>{`\`\`\`ts\n${code}\n\`\`\``}</MarkdownBase>);
    await waitFor(() => expect(container.querySelector("code span[style]")).not.toBeNull(), {
      timeout: 5000,
    });
    expect(container.querySelector("code")?.textContent).toBe(code);
  });

  it("renders math", () => {
    const { container } = render(<MathMarkdown>{"$$x^2$$"}</MathMarkdown>);
    expect(container.querySelector(".katex math")).not.toBeNull();
  });
});
