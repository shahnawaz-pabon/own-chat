import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-brand text-white shadow-lift enabled:hover:brightness-110",
  secondary:
    "border border-line bg-panel text-ink enabled:hover:border-accent enabled:hover:bg-accent-soft",
  quiet: "text-ink enabled:hover:bg-accent-soft",
  danger: "border border-danger/60 text-danger enabled:hover:bg-danger/10",
};

type ButtonProps = ComponentProps<"button"> & { variant?: keyof typeof VARIANTS };

export function Button({
  variant = "secondary",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      // oxlint-disable-next-line react/button-has-type -- the default above is always a valid type
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 text-[0.95rem] label transition-[background-color,border-color,filter,scale] duration-150 enabled:active:scale-97 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label"> & { label: string };

/** A square button that shows only an icon. `label` names it for assistive technology. */
export function IconButton({ label, type = "button", className = "", ...props }: IconButtonProps) {
  return (
    <button
      // oxlint-disable-next-line react/button-has-type -- the default above is always a valid type
      type={type}
      aria-label={label}
      title={label}
      className={`inline-grid size-10 shrink-0 place-items-center rounded-xl text-ink transition-[background-color,scale] duration-150 enabled:hover:bg-accent-soft enabled:active:scale-92 disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-[1.15rem] ${className}`}
      {...props}
    />
  );
}
