"use client";

import { useEffect, useRef } from "react";

export type ShortcutId =
  "new" | "chats" | "sidebar" | "models" | "controls" | "message" | "settings" | "help";

/**
 * All shortcuts use Alt+Shift, so plain typing never triggers one, and neither browsers nor screen
 * readers use these combinations. `code` is the physical key, because Alt changes the character.
 */
export const SHORTCUTS: { id: ShortcutId; code: string; key: string; label: string }[] = [
  { id: "new", code: "KeyN", key: "N", label: "New chat" },
  { id: "chats", code: "KeyF", key: "F", label: "Find a chat" },
  { id: "sidebar", code: "KeyB", key: "B", label: "Show or hide chats" },
  { id: "models", code: "KeyM", key: "M", label: "Choose a model" },
  { id: "controls", code: "KeyC", key: "C", label: "Chat controls" },
  { id: "message", code: "KeyL", key: "L", label: "Go to the message box" },
  { id: "settings", code: "KeyS", key: "S", label: "Settings" },
  { id: "help", code: "KeyH", key: "H", label: "Keyboard shortcuts" },
];

export function useShortcuts(run: (id: ShortcutId) => void) {
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat)
        return;
      const shortcut = SHORTCUTS.find(({ code }) => code === event.code);
      // A dialog has to be closed first, so its unsaved input is not lost.
      if (!shortcut || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      latest.current(shortcut.id);
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, []);
}
