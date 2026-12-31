import type { Usage } from "@/lib/providers/types";

const format = (count: number) => count.toLocaleString("en-US");

/** The tokens a chat has used so far, as its provider reported them. */
export function TokenUsage({ usage: { input, output } }: { usage: Usage }) {
  return (
    <p className="pt-2 text-center text-xs text-muted">
      Tokens used in this chat: {format(input + output)} ({format(input)} sent, {format(output)}{" "}
      received)
    </p>
  );
}
