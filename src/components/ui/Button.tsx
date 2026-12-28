import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-signal text-signal-ink enabled:hover:brightness-110",
  secondary: "border border-line-strong bg-surface text-ink enabled:hover:border-ink",
  quiet: "text-ink enabled:hover:bg-ink/10",
  danger: "border border-danger text-danger enabled:hover:bg-danger/10",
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
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-[0.95rem] label transition-[background-color,border-color,filter] duration-150 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${className}`}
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
      className={`inline-grid size-9 shrink-0 place-items-center rounded-md text-ink transition-colors duration-150 enabled:hover:bg-ink/10 disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-[1.15rem] ${className}`}
      {...props}
    />
  );
}
