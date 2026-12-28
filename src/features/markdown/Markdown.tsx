"use client";

import dynamic from "next/dynamic";
import { memo, useDeferredValue } from "react";
import { MarkdownBase } from "./MarkdownBase";
import { hasMath, normalizeMath } from "./math";

/** KaTeX is large, so it loads the first time a message contains math. */
const MathMarkdown = dynamic(
  () => import("./MathMarkdown").catch(() => ({ default: MarkdownBase })),
  {
    ssr: false,
    loading: () => <p className="text-muted">Loading math…</p>,
  },
);

export const Markdown = memo(function Markdown({ children }: { children: string }) {
  // Lets typing and scrolling interrupt the rendering of a long reply.
  const text = normalizeMath(useDeferredValue(children));
  return hasMath(text) ? <MathMarkdown>{text}</MathMarkdown> : <MarkdownBase>{text}</MarkdownBase>;
});
