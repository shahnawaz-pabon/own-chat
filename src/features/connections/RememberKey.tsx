"use client";

import { useId } from "react";

interface RememberKeyProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** GitHub Pages project sites of one account share an origin, and with it browser storage. */
function isSharedOrigin() {
  return typeof location !== "undefined" && location.hostname.endsWith(".github.io");
}

export function RememberKey({ checked, onChange }: RememberKeyProps) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 accent-accent"
        checked={checked}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.checked)}
      />
      <div>
        <label htmlFor={id} className="block text-[0.95rem] label">
          Remember me
        </label>
        <p id={`${id}-hint`} className="text-sm leading-snug text-muted">
          {checked
            ? "Your key is saved unencrypted in this browser until you delete it. Avoid this on a shared computer."
            : "Your key is forgotten when you close this tab."}
          {checked &&
            isSharedOrigin() &&
            ` Other sites on ${location.hostname} can also read it, because they share this address.`}
        </p>
      </div>
    </div>
  );
}
