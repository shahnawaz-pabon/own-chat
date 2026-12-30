"use client";

import { useSyncExternalStore } from "react";
import { local, write } from "@/lib/storage/browser";

/**
 * Whether the chat list beside the chat is hidden. The start script sets the same attribute before
 * the first paint, so the list never flashes. Small screens ignore it and open the list as a dialog.
 */
const listeners = new Set<() => void>();

const isHidden = () => document.documentElement.dataset.sidebar === "hidden";

export function setSidebarHidden(hidden: boolean) {
  if (hidden) document.documentElement.dataset.sidebar = "hidden";
  else delete document.documentElement.dataset.sidebar;
  // Blocked storage only means that the choice lasts until the page is closed.
  write(local, "sidebar", hidden ? "hidden" : null);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSidebarHidden = () => useSyncExternalStore(subscribe, isHidden, () => false);

/** The width at which the list fits beside the chat. It matches the `md` styles. */
export const hasSidebar = () => matchMedia("(min-width: 48rem)").matches;
