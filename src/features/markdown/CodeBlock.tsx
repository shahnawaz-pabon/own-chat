"use client";

import type { HighlighterCore } from "shiki/core";
import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { loadHighlighter, resolveLanguage, THEME } from "./highlighter";

/** Longer code is shown without colours, to keep the page responsive. */
const HIGHLIGHT_LIMIT = 40_000;

export function CodeBlock({ code, label }: { code: string; label: string }) {
  const language = resolveLanguage(label);
  const [loaded, setLoaded] = useState<{ language: string; instance: HighlighterCore }>();

  useEffect(() => {
    if (!language) return;
    let current = true;
    loadHighlighter(language).then(
      (instance) => current && setLoaded({ language, instance }),
      () => undefined, // Without a grammar the code stays plain, which is fine to read.
    );
    return () => {
      current = false;
    };
  }, [language]);

  const lines = useMemo(() => {
    if (!language || loaded?.language !== language || code.length > HIGHLIGHT_LIMIT) return null;
    return loaded.instance.codeToTokens(code, { lang: language, theme: THEME }).tokens;
  }, [code, language, loaded]);

  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-surface">
      <figcaption className="flex items-center justify-between border-b border-line py-1 pr-1.5 pl-4">
        <span className="text-sm label text-muted">{label || "text"}</span>
        <CopyButton text={code} label="Copy code" />
      </figcaption>
      <pre
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- lets the keyboard scroll it
        tabIndex={0}
        aria-label={`${label || "Text"} code`}
        className="overflow-x-auto px-4 py-3 font-mono text-[0.94rem] leading-relaxed [tab-size:2]"
      >
        <code>
          {lines
            ? lines.map((tokens, line) => (
                // oxlint-disable-next-line react/no-array-index-key -- lines have no other identity
                <span key={line}>
                  {tokens.map((token) => (
                    <span key={token.offset} style={{ color: token.color }}>
                      {token.content}
                    </span>
                  ))}
                  {line < lines.length - 1 && "\n"}
                </span>
              ))
            : code}
        </code>
      </pre>
    </figure>
  );
}
