"use client";

import { Laptop, MonitorCog, Route, Server, Sparkles } from "lucide-react";
import { OFFERED_PRESETS, PRESETS, type PresetId } from "@/lib/providers/presets";

const ICONS = {
  demo: Sparkles,
  openrouter: Route,
  ollama: Laptop,
  lmstudio: MonitorCog,
  custom: Server,
} satisfies Record<PresetId, unknown>;

interface PresetPickerProps {
  value: PresetId;
  onChange: (preset: PresetId) => void;
}

export function PresetPicker({ value, onChange }: PresetPickerProps) {
  return (
    <fieldset>
      <legend className="sr-only">Provider</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {OFFERED_PRESETS.map((id) => {
          const Icon = ICONS[id];
          return (
            <label
              key={id}
              className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-1 py-2.5 text-center transition-colors hover:border-accent has-checked:border-accent has-checked:bg-accent-soft has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="preset"
                className="sr-only"
                checked={id === value}
                onChange={() => onChange(id)}
              />
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-panel text-accent transition-colors group-has-checked:bg-brand group-has-checked:text-white">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex min-w-0 grow items-center text-[clamp(0.7rem,3.2vw,0.8rem)] label">
                {PRESETS[id].name}
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-2.5 hidden text-sm text-muted tall:block">{PRESETS[value].summary}</p>
    </fieldset>
  );
}
