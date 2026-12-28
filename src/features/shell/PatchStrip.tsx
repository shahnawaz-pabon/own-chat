"use client";

import { ChevronDown } from "lucide-react";
import type { CSSProperties } from "react";
import { cableColor, Jack } from "@/components/ui/Jack";
import type { Connection } from "@/lib/storage/connections";

interface PatchStripProps {
  connection: Connection;
  model: string;
  onChooseModel: () => void;
}

/** Shows what this chat is plugged into: the connection, a cable, and the model. */
export function PatchStrip({ connection, model, onChooseModel }: PatchStripProps) {
  const color = cableColor(model);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React types lack custom properties
  const style = { "--cable": color } as CSSProperties;

  return (
    <div className="flex min-w-0 items-center" style={style}>
      <span className="hidden min-w-0 items-center gap-2 pl-2 sm:flex">
        <span className="truncate text-[0.95rem] label text-muted">{connection.name}</span>
        <Jack color={color} />
      </span>
      <span aria-hidden className="hidden h-1 w-10 shrink-0 bg-(--cable) sm:block" />
      <button
        type="button"
        onClick={onChooseModel}
        aria-label={`Model: ${model}. Change model`}
        className="flex min-h-10 min-w-0 items-center gap-2 rounded-md pr-2 hover:bg-ink/10 sm:-ml-0.5"
      >
        <Jack color={color} />
        <span className="truncate text-base label">{model}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0" />
      </button>
    </div>
  );
}
