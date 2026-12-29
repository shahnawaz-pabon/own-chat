"use client";

import { Dialog } from "@/components/ui/Dialog";
import { SHORTCUTS } from "./shortcuts";

const keyClass =
  "label inline-block min-w-7 rounded-lg border border-line-strong bg-surface px-1.5 py-0.5 text-center text-sm";

function Row({ label, keys }: { label: string; keys: string[] }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
      <dt>{label}</dt>
      <dd className="flex shrink-0 gap-1">
        {keys.map((key) => (
          <kbd key={key} className={keyClass}>
            {key}
          </kbd>
        ))}
      </dd>
    </div>
  );
}

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const alt = /Mac|iP(hone|ad)/.test(navigator.userAgent) ? "Option" : "Alt";
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose}>
      <dl>
        {SHORTCUTS.map(({ id, key, label }) => (
          <Row key={id} label={label} keys={[alt, "Shift", key]} />
        ))}
        <Row label="Send the message" keys={["Enter"]} />
        <Row label="Add a line" keys={["Shift", "Enter"]} />
        <Row label="Close a dialog or cancel an edit" keys={["Esc"]} />
      </dl>
    </Dialog>
  );
}
