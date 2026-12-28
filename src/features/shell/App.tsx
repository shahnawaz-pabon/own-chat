"use client";

import { Menu, Settings2, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Jack } from "@/components/ui/Jack";
import { ChatControls } from "@/features/chat/ChatControls";
import { ChatView } from "@/features/chat/ChatView";
import { SetupScreen } from "@/features/connections/SetupScreen";
import { ChatList } from "@/features/history/ChatList";
import { ModelPicker } from "@/features/models/ModelPicker";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useCurrentChat } from "@/state/chats";
import { useActiveConnection, useConnections } from "@/state/connections";
import { startPersistence } from "@/state/persistence";
import { PatchStrip } from "./PatchStrip";

type Panel = "chats" | "models" | "controls" | "settings";

export function App() {
  const [panel, setPanel] = useState<Panel | null>(null);
  const close = () => setPanel(null);
  const { ready, load } = useConnections();
  const connection = useActiveConnection();
  const model = useCurrentChat()?.model ?? connection?.model ?? "";

  useEffect(load, [load]);
  useEffect(startPersistence, []);

  return (
    <div className="grid h-dvh grid-cols-1 md:grid-cols-[17rem_minmax(0,1fr)]">
      <nav
        aria-label="Chats"
        className="hidden min-h-0 grid-rows-[auto_minmax(0,1fr)] border-r border-line md:grid"
      >
        <p className="flex h-14 items-center gap-2.5 px-4 text-lg label">
          <Jack color="var(--cable-1)" />
          Own Chat
        </p>
        <ChatList />
      </nav>

      <div className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] bg-panel">
        <header className="flex h-14 items-center gap-1 border-b border-line px-2">
          <h1 className="sr-only">Own Chat</h1>
          <IconButton
            label="Open chat list"
            className="md:hidden"
            onClick={() => setPanel("chats")}
          >
            <Menu aria-hidden />
          </IconButton>
          {connection && (
            <PatchStrip
              connection={connection}
              model={model}
              onChooseModel={() => setPanel("models")}
            />
          )}
          <span className="ml-auto flex shrink-0">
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
          {ready && !connection && <SetupScreen />}
          {connection && <ChatView connection={connection} />}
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
      {panel === "settings" && <SettingsDialog onClose={close} />}
    </div>
  );
}
