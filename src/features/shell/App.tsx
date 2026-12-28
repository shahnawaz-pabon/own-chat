"use client";

import { Menu, Settings2 } from "lucide-react";
import { useEffect, useState } from "react";
import { IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Jack } from "@/components/ui/Jack";
import { SetupScreen } from "@/features/connections/SetupScreen";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { useActiveConnection, useConnections } from "@/state/connections";

function Rack() {
  return <p className="p-5 text-sm text-muted">Your chats will be listed here.</p>;
}

export function App() {
  const [panel, setPanel] = useState<"rack" | "settings" | null>(null);
  const close = () => setPanel(null);
  const { ready, load } = useConnections();
  const connection = useActiveConnection();

  useEffect(load, [load]);

  return (
    <div className="grid h-dvh grid-cols-1 md:grid-cols-[17rem_1fr]">
      <nav aria-label="Chats" className="hidden min-h-0 border-r border-line md:block">
        <Rack />
      </nav>

      <div className="grid min-h-0 min-w-0 grid-rows-[auto_1fr] bg-panel">
        <header className="flex h-14 items-center gap-2 border-b border-line px-3">
          <IconButton label="Open chat list" className="md:hidden" onClick={() => setPanel("rack")}>
            <Menu aria-hidden />
          </IconButton>
          <h1 className="flex items-center gap-2 px-2 text-lg label">
            <Jack color="var(--cable-1)" />
            Own Chat
          </h1>
          <IconButton label="Settings" className="ml-auto" onClick={() => setPanel("settings")}>
            <Settings2 aria-hidden />
          </IconButton>
        </header>
        <main className="min-h-0 overflow-y-auto">
          {ready && !connection && <SetupScreen />}
          {connection && (
            <p className="p-6">
              {connection.name} is ready with {connection.model}.
            </p>
          )}
        </main>
      </div>

      {panel === "rack" && (
        <Dialog title="Chats" placement="side" onClose={close}>
          <Rack />
        </Dialog>
      )}
      {panel === "settings" && <SettingsDialog onClose={close} />}
    </div>
  );
}
