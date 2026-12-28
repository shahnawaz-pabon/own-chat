"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Jack } from "@/components/ui/Jack";
import { OFFERED_PRESETS, type PresetId } from "@/lib/providers/presets";
import { useConnections } from "@/state/connections";
import { ConnectionForm } from "./ConnectionForm";
import { PresetPicker } from "./PresetPicker";

/** Lists the saved connections, with adding, editing, switching and removing. */
export function ConnectionList() {
  const { connections, activeId, activate, remove } = useConnections();
  const [editing, setEditing] = useState<string | null>(null);
  const [preset, setPreset] = useState<PresetId>(OFFERED_PRESETS[0] ?? "custom");
  const stop = () => setEditing(null);

  if (editing === "new") {
    return (
      <div className="space-y-6">
        <PresetPicker value={preset} onChange={setPreset} />
        <ConnectionForm key={preset} preset={preset} onDone={stop} onCancel={stop} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {connections.map((connection) => (
          <li key={connection.id} className="rounded-md border border-line-strong bg-surface p-3">
            {editing === connection.id ? (
              <ConnectionForm
                preset={connection.preset}
                connection={connection}
                onDone={stop}
                onCancel={stop}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Jack color={connection.id === activeId ? "var(--cable-1)" : undefined} />
                <div className="min-w-0 flex-1">
                  <p className="truncate label">
                    {connection.name}
                    {connection.id === activeId && <span className="text-muted"> (in use)</span>}
                  </p>
                  <p className="truncate text-sm text-muted">{connection.model}</p>
                </div>
                <div className="flex">
                  {connection.id !== activeId && (
                    <Button
                      variant="quiet"
                      aria-label={`Use ${connection.name}`}
                      onClick={() => activate(connection.id)}
                    >
                      Use
                    </Button>
                  )}
                  <Button
                    variant="quiet"
                    aria-label={`Edit ${connection.name}`}
                    onClick={() => setEditing(connection.id)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="quiet"
                    aria-label={`Remove ${connection.name}`}
                    onClick={() => remove(connection.id)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Button onClick={() => setEditing("new")}>Add a connection</Button>
    </div>
  );
}
