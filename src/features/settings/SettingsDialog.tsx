"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ConnectionList } from "@/features/connections/ConnectionList";
import { setMotion, useMotionChoice } from "@/features/motion/motion";
import { ThemePicker } from "@/features/theme/ThemePicker";
import { DeleteData } from "./DeleteData";
import { TransferChats } from "./TransferChats";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-t border-line pt-6 first:border-t-0 first:pt-0">
      <h3 className="text-lg label">{title}</h3>
      {children}
    </section>
  );
}

function MotionChoice() {
  const on = useMotionChoice();
  return (
    <div>
      <label className="flex items-center gap-3 label">
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-accent"
          checked={on}
          onChange={(event) => setMotion(event.target.checked)}
        />
        Animations
      </label>
      <p className="ml-7 text-sm text-muted">
        They stay off while your system asks for less motion.
      </p>
    </div>
  );
}

function SupportLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-accent underline">
      {children}
    </a>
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
          <MotionChoice />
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
        <Section title="Support Own Chat">
          <p className="text-sm text-muted">
            Own Chat is free and open source, with no ads or tracking. If it is useful to you, you
            can help keep it going.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <SupportLink href="https://www.buymeacoffee.com/shahnawazhossan">
              Buy me a coffee
            </SupportLink>
            <SupportLink href="https://ko-fi.com/mdshahnawazhossan">
              Support me on Ko-fi
            </SupportLink>
            <SupportLink href="https://github.com/shahnawaz-pabon/own-chat">
              Star it on GitHub
            </SupportLink>
          </p>
        </Section>
      </div>
    </Dialog>
  );
}
