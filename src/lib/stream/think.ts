const OPEN = /^\s*<think(?:ing)?>/;
const CLOSE = /<\/think(?:ing)?>\s*/;

/** The text so far could still turn into an opening tag. */
const mayBecomeTag = (raw: string) => {
  const start = raw.trimStart();
  return start !== "" && ("<think>".startsWith(start) || "<thinking>".startsWith(start));
};

/**
 * Some servers put reasoning in the reply itself, inside a leading <think> tag. Splits the reply
 * received so far into reasoning and answer. Tags later in the text are left alone.
 */
export function splitThinking(raw: string): { reasoning: string; answer: string } {
  if (mayBecomeTag(raw)) return { reasoning: "", answer: "" };
  const open = OPEN.exec(raw);
  if (!open) return { reasoning: "", answer: raw };
  const rest = raw.slice(open[0].length);
  const close = CLOSE.exec(rest);
  if (!close) return { reasoning: rest.trim(), answer: "" };
  return {
    reasoning: rest.slice(0, close.index).trim(),
    answer: rest.slice(close.index + close[0].length),
  };
}
