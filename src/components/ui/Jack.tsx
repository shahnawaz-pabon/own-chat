const CABLES = 6;

/** Picks a stable cable colour for a model, so each one is recognisable across chats. */
export function cableColor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 9973;
  return `var(--cable-${(hash % CABLES) + 1})`;
}

/** A socket. When `color` is set, a plug of that colour is in it. */
export function Jack({ color, className = "" }: { color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={`size-5 shrink-0 ${className}`}>
      <circle cx="10" cy="10" r="8.5" className="fill-surface stroke-line-strong" strokeWidth="2" />
      <circle cx="10" cy="10" r="4.5" fill={color ?? "var(--ink)"} />
    </svg>
  );
}
