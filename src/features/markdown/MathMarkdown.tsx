import "katex/dist/katex.min.css";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { MarkdownBase } from "./MarkdownBase";

const REMARK = [[remarkMath, { singleDollarTextMath: false }]] satisfies [unknown, unknown][];
// `trust` stays off, so formulas cannot add links, images or attributes.
const REHYPE = [
  [rehypeKatex, { trust: false, strict: "ignore", maxExpand: 200, maxSize: 50 }],
] satisfies [unknown, unknown][];

export default function MathMarkdown({ children }: { children: string }) {
  return (
    <MarkdownBase remarkPlugins={REMARK} rehypePlugins={REHYPE}>
      {children}
    </MarkdownBase>
  );
}
