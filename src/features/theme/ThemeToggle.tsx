"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui/Button";
import { isDark, setTheme, subscribeToTheme } from "./theme";

/** Switches between light and dark. "System" stays available in the settings. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeToTheme, isDark, () => false);
  const Icon = dark ? Sun : Moon;
  return (
    <IconButton
      label={dark ? "Use the light theme" : "Use the dark theme"}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <Icon key={String(dark)} aria-hidden className="animate-rise" />
    </IconButton>
  );
}
