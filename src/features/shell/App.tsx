"use client";

import { ChevronDown, Menu, Settings2, SlidersHorizontal } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ModelBadge } from "@/components/ui/ModelBadge";
import { Wordmark } from "@/components/ui/Wordmark";
import { SetupScreen } from "@/features/connections/SetupScreen";
import { ChatList } from "@/features/history/ChatList";
import { useAnimatedFavicon } from "@/features/motion/favicon";
import { useShortcuts } from "@/features/shortcuts/shortcuts";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useChats, useCurrentChat } from "@/state/chats";
import { useActiveConnection, useConnections } from "@/state/connections";
import { startPersistence } from "@/state/persistence";

// Loaded after the first screen is visible, so that it appears sooner.
const loadChat = () => import("@/features/chat/ChatView");
const loadControls = () => import("@/features/chat/ChatControls");
const loadModels = () => import("@/features/models/ModelPicker");
const loadSettings = () => import("@/features/settings/SettingsDialog");
const loadShortcuts = () => import("@/features/shortcuts/ShortcutsDialog");

const ChatView = dynamic(() => loadChat().then((module) => module.ChatView));
const ChatControls = dynamic(() => loadControls().then((module) => module.ChatControls));
const ModelPicker = dynamic(() => loadModels().then((module) => module.ModelPicker));
const SettingsDialog = dynamic(() => loadSettings().then((module) => module.SettingsDialog));
const ShortcutsDialog = dynamic(() => loadShortcuts().then((module) => module.ShortcutsDialog));

/** Fetches the rest while nothing else is happening, so it also works without a connection. */
function preload() {
  const timer = setTimeout(() => {
    const parts = [loadChat(), loadControls(), loadModels(), loadSettings(), loadShortcuts()];
    void Promise.allSettled(parts);
  }, 1500);
  return () => clearTimeout(timer);
}

type Panel = "chats" | "models" | "controls" | "settings" | "shortcuts";

export function App() {
  const [panel, setPanel] = useState<Panel | null>(null);
  /** The setup form just disappeared, so the keyboard focus needs a new place. */
  const [justConnected, setJustConnected] = useState(false);
  const close = () => setPanel(null);
  const load = useConnections((state) => state.load);
  const connection = useActiveConnection();
  const open = useChats((state) => state.open);
  const model = useCurrentChat()?.model ?? connection?.model ?? "";

  useShortcuts((id) => {
    if (id === "settings") setPanel("settings");
    else if (id === "help") setPanel("shortcuts");
    else if (id === "chats") {
      const search = document.querySelector<HTMLElement>("nav input[type=search]");
      // The list beside the chat is hidden on small screens, where it opens as a dialog.
      if (search?.checkVisibility()) search.focus();
      else setPanel("chats");
    } else if (!connection) return;
    else if (id === "models" || id === "controls") setPanel(id);
    else {
      if (id === "new") open(null);
      document.querySelector<HTMLElement>("#composer")?.focus();
    }
  });

  useAnimatedFavicon();
  useEffect(load, [load]);
  useEffect(startPersistence, []);
  useEffect(preload, []);

  return (
    <div className="grid h-dvh grid-cols-1 md:grid-cols-[18rem_minmax(0,1fr)]">
      <nav
        aria-label="Chats"
        className="hidden min-h-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] md:grid"
      >
        <p className="flex h-17 items-center px-5 pt-2">
          <Wordmark />
        </p>
        <ChatList />
      </nav>

      <div className="grid min-h-0 min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-panel glow md:my-2.5 md:mr-2.5 md:rounded-3xl md:shadow-lift">
        <header className="flex h-15 items-center gap-1 px-2 sm:px-3">
          <h1 className="sr-only">Own Chat</h1>
          <IconButton
            label="Open chat list"
            className="md:hidden"
            onClick={() => setPanel("chats")}
          >
            <Menu aria-hidden />
          </IconButton>
          {!connection && <Wordmark className="ml-1 md:hidden" />}
          {connection && (
            <button
              type="button"
              onClick={() => setPanel("models")}
              aria-label={`Model: ${model}. Change model`}
              className="flex min-h-10 min-w-0 items-center gap-2 rounded-2xl bg-surface pr-3 pl-1.5 transition-colors hover:bg-accent-soft"
            >
              <ModelBadge model={model} className="size-7! rounded-lg! text-sm!" />
              <span className="truncate text-[0.95rem] label">{model}</span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
            </button>
          )}
          <span className="ml-auto flex shrink-0">
            <ThemeToggle />
            {connection && (
              <IconButton label="Chat controls" onClick={() => setPanel("controls")}>
                <SlidersHorizontal aria-hidden />
              </IconButton>
            )}
            <IconButton label="Settings" onClick={() => setPanel("settings")}>
              <Settings2 aria-hidden />
            </IconButton>
          </span>
        </header>
        <main className="min-h-0 overflow-y-auto">
          {!connection && <SetupScreen onDone={() => setJustConnected(true)} />}
          {connection && <ChatView connection={connection} focusOnMount={justConnected} />}
        </main>
      </div>

      {panel === "chats" && (
        <Dialog title="Chats" placement="side" onClose={close}>
          <ChatList onOpen={close} />
        </Dialog>
      )}
      {panel === "models" && connection && (
        <ModelPicker connection={connection} model={model} onClose={close} />
      )}
      {panel === "controls" && <ChatControls onClose={close} />}
      {panel === "settings" && (
        <SettingsDialog onClose={close} onShowShortcuts={() => setPanel("shortcuts")} />
      )}
      {panel === "shortcuts" && <ShortcutsDialog onClose={close} />}
    </div>
  );
}
