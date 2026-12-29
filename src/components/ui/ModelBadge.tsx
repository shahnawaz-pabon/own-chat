/** White text is readable on all of these. */
const COLORS = ["#c2255c", "#7c3aed", "#1d62c4", "#0f766e", "#a8480a", "#4f46b8"];

/** A small tile with a model's initial, in a colour that stays the same for that model. */
export function ModelBadge({ model, className = "" }: { model: string; className?: string }) {
  let hash = 0;
  for (const char of model) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 9973;
  const initial = /[a-z0-9]/i.exec(model.split("/").at(-1) ?? "")?.[0] ?? "?";
  return (
    <span
      aria-hidden
      // Added by the stylesheet, so it never becomes part of a button's name.
      data-initial={initial}
      style={{ backgroundColor: COLORS[hash % COLORS.length] }}
      className={`grid size-9 shrink-0 place-items-center rounded-xl text-base font-bold text-white uppercase before:content-[attr(data-initial)] ${className}`}
    />
  );
}
