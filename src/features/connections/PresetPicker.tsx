"use client";

import { Jack } from "@/components/ui/Jack";
import { OFFERED_PRESETS, PRESETS, type PresetId } from "@/lib/providers/presets";

const ROW = 72;
const HEIGHT = ROW * OFFERED_PRESETS.length;

interface PresetPickerProps {
  value: PresetId;
  onChange: (preset: PresetId) => void;
}

/** A patch panel: a cable runs from "You" to the chosen provider. */
export function PresetPicker({ value, onChange }: PresetPickerProps) {
  const index = OFFERED_PRESETS.indexOf(value);
  const end = ROW * (index + 0.5);
  const color = `var(--cable-${index + 1})`;

  return (
    <fieldset>
      <legend className="sr-only">Provider</legend>
      <div className="flex">
        <div aria-hidden className="hidden items-center gap-2 sm:flex">
          <span className="text-base label">You</span>
          <Jack color={color} />
        </div>
        <svg
          aria-hidden
          viewBox={`0 0 96 ${HEIGHT}`}
          className="hidden w-24 shrink-0 sm:block"
          height={HEIGHT}
        >
          <path
            key={value}
            d={`M0 ${HEIGHT / 2} C 60 ${HEIGHT / 2 + 28}, 36 ${end + 28}, 96 ${end}`}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth={5}
            className="cable-draw"
          />
        </svg>
        <div className="min-w-0 flex-1">
          {OFFERED_PRESETS.map((id, row) => (
            <label
              key={id}
              className="flex h-18 cursor-pointer items-center gap-3 rounded-md pr-3 hover:bg-ink/5 has-focus-visible:outline-2 has-focus-visible:outline-signal"
            >
              <input
                type="radio"
                name="preset"
                className="sr-only"
                checked={id === value}
                onChange={() => onChange(id)}
              />
              <Jack color={id === value ? `var(--cable-${row + 1})` : undefined} />
              <span className="min-w-0">
                <span className={`block text-lg label ${id === value ? "text-signal-text" : ""}`}>
                  {PRESETS[id].name}
                </span>
                <span className="block text-sm leading-snug text-muted">{PRESETS[id].summary}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
