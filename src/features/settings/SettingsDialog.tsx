"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ConnectionList } from "@/features/connections/ConnectionList";
import { ThemePicker } from "@/features/theme/ThemePicker";
import { DeleteData } from "./DeleteData";
import { TransferChats } from "./TransferChats";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-lg label">{title}</h3>
      {children}
    </section>
  );
}

interface SettingsDialogProps {
  onClose: () => void;
  onShowShortcuts: () => void;
}

export function SettingsDialog({ onClose, onShowShortcuts }: SettingsDialogProps) {
  return (
    <Dialog title="Settings" onClose={onClose}>
      <div className="space-y-6">
        <Section title="Connections">
          <ConnectionList />
        </Section>
        <Section title="Appearance">
          <ThemePicker />
        </Section>
        <Section title="Keyboard">
          <Button onClick={onShowShortcuts}>Show keyboard shortcuts</Button>
        </Section>
        <Section title="Your data">
          <p className="text-sm text-muted">
            Chats, connections and keys are stored only in this browser. Messages go straight from
            here to the provider you connect.
          </p>
          <TransferChats />
          <DeleteData />
        </Section>
      </div>
    </Dialog>
  );
}
