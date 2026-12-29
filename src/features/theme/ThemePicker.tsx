"use client";

import { useSyncExternalStore } from "react";
import { getTheme, setTheme, subscribeToTheme, type Theme } from "./theme";

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function ThemePicker() {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, (): Theme => "system");

  return (
    <fieldset>
      <legend className="mb-2 text-sm label">Theme</legend>
      <div className="flex w-fit rounded-2xl bg-surface p-1">
        {OPTIONS.map(({ value, label }) => (
          <label
            key={value}
            className="cursor-pointer rounded-xl px-4 py-2 text-sm label text-muted transition-colors has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="theme"
              className="sr-only"
              checked={theme === value}
              onChange={() => setTheme(value)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
