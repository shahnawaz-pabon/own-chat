"use client";

import { useSyncExternalStore } from "react";
import { MOTION_KEY } from "@/features/theme/theme";

const REDUCED = "(prefers-reduced-motion: reduce)";
const listeners = new Set<() => void>();

/** Whether the user left animations on in the settings. The system setting is separate. */
export const isMotionOn = () => document.documentElement.dataset.motion !== "off";

export function setMotion(on: boolean) {
  if (on) delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = "off";
  try {
    if (on) localStorage.removeItem(MOTION_KEY);
    else localStorage.setItem(MOTION_KEY, "off");
  } catch {
    // Storage can be blocked. The choice still applies until the page is closed.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  const query = matchMedia(REDUCED);
  listeners.add(listener);
  query.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    query.removeEventListener("change", listener);
  };
}

/** The user's own choice, for the settings. */
export const useMotionChoice = () => useSyncExternalStore(subscribe, isMotionOn, () => true);

/** Whether things may move now, from the user's choice and the system setting together. */
export const useMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => isMotionOn() && !matchMedia(REDUCED).matches,
    () => false,
  );

/** Runs something decorative once the browser has nothing better to do. Returns a way to cancel. */
export function whenIdle(run: () => void): () => void {
  // Safari has no idle callback.
  if (typeof requestIdleCallback === "undefined") {
    const timer = setTimeout(run, 300);
    return () => clearTimeout(timer);
  }
  const id = requestIdleCallback(run, { timeout: 2000 });
  return () => cancelIdleCallback(id);
}
