import { useId, type ComponentProps, type ReactNode } from "react";

export const inputClass =
  "w-full min-h-11 rounded-2xl border border-line-strong bg-surface px-4 py-2 text-ink transition-colors focus:border-accent aria-invalid:border-danger";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  /** Shown at the end of the label's line. */
  aside?: ReactNode;
  error?: string;
  children: (props: {
    id: string;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
  }) => ReactNode;
}

/** Connects a label, a hint and an error message to one form control. */
export function Field({ label, hint, aside, error, children }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="shrink-0 text-[0.95rem] label">
          {label}
        </label>
        {aside}
      </div>
      {children({
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}
