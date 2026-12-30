export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "own-chat:theme";
export const MOTION_KEY = "own-chat:motion";

/**
 * Runs before the first paint. It applies the saved theme, motion and sidebar choices, and marks returning users so the setup
 * screen, which is part of the page's HTML, never flashes for them.
 */
export const startScript = `try{var d=document.documentElement.dataset,t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")d.theme=t;if(localStorage.getItem("${MOTION_KEY}")==="off")d.motion="off";if(localStorage.getItem("own-chat:sidebar")==="hidden")d.sidebar="hidden";if(localStorage.getItem("own-chat:connections"))d.returning=""}catch{}`;

const listeners = new Set<() => void>();

export function getTheme(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

const DARK = "(prefers-color-scheme: dark)";

/** What is on screen, with "system" resolved. */
export function isDark(): boolean {
  const theme = getTheme();
  return theme === "system" ? matchMedia(DARK).matches : theme === "dark";
}

export function setTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked. The theme still applies until the page is closed.
  }
  for (const listener of listeners) listener();
}

export function subscribeToTheme(listener: () => void) {
  const query = matchMedia(DARK);
  listeners.add(listener);
  query.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    query.removeEventListener("change", listener);
  };
}
