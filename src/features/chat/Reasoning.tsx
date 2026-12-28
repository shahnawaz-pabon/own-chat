"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";

/** The model's reasoning. It is open while the model is still thinking, unless the user chose. */
export function Reasoning({ text, thinking }: { text: string; thinking: boolean }) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? thinking;

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setChoice(!open)}
        className="-ml-1 inline-flex min-h-8 items-center gap-1 pr-2 text-[0.95rem] label text-muted hover:text-ink"
      >
        <ChevronRight
          aria-hidden
          className={`size-4 transition-transform duration-150 ${open ? "rotate-90" : ""}`}
        />
        {thinking ? "Thinking…" : "Reasoning"}
      </button>
      {open && (
        <div className="mt-1 rounded-md border border-dashed border-line px-4 py-3 text-[0.94rem] break-words whitespace-pre-wrap text-muted">
          {text}
        </div>
      )}
    </div>
  );
}
