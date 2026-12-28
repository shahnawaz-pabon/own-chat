const CODE =
  /(^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n {0,3}\2[`~]*[ \t]*(?=\n|$)|$(?![\s\S]))|(`+)(?!`)[\s\S]*?[^`]\3(?!`))/gm;

function convert(text: string): string {
  return (
    text
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, body: string) => `\n$$\n${body.trim()}\n$$\n`)
      .replace(/\\\(([\s\S]+?)\\\)/g, (_, body: string) => `$$${body.trim()}$$`)
      // A pair of dollar signs is math only when it hugs its content, so prices stay text.
      .replace(
        /(?<![\\$])\$(?=[^\s$])((?:[^$\n\\]|\\.)*?[^\s$\\]|[^\s$\\])\$(?![\d$])/g,
        (_, body: string) => `$$${body}$$`,
      )
  );
}

/**
 * Models write math as \(x\), \[x\], $x$ and $$x$$. The Markdown parser is set to accept only the
 * last form, so the others are converted to it, leaving code untouched.
 */
export function normalizeMath(markdown: string): string {
  let result = "";
  let end = 0;
  for (const match of markdown.matchAll(CODE)) {
    result += convert(markdown.slice(end, match.index)) + match[0];
    end = match.index + match[0].length;
  }
  return result + convert(markdown.slice(end));
}

export const hasMath = (normalized: string) => normalized.includes("$$");
