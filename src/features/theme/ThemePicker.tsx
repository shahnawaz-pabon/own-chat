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
    <fieldset className="flex">
      <legend className="mb-1.5 text-sm label">Theme</legend>
      {OPTIONS.map(({ value, label }) => (
        <label
          key={value}
          className="-ml-px cursor-pointer border border-line-strong px-4 py-2 text-sm label first-of-type:ml-0 first-of-type:rounded-l-md last-of-type:rounded-r-md has-checked:bg-ink has-checked:text-panel has-focus-visible:z-10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal"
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
    </fieldset>
  );
}
