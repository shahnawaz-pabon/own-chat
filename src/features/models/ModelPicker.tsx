"use client";

import { Check } from "lucide-react";
import { useDeferredValue, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FailureNotice } from "@/components/ui/FailureNotice";
import { Field, inputClass, TextInput } from "@/components/ui/Field";
import { ModelBadge } from "@/components/ui/ModelBadge";
import type { ModelInfo } from "@/lib/providers/types";
import type { Connection } from "@/lib/storage/connections";
import { useChats } from "@/state/chats";
import { useConnections } from "@/state/connections";
import { useModels } from "@/state/models";

/** Long lists are cut here. Searching narrows them down. */
const SHOWN = 80;

function describe({ contextLength, images }: ModelInfo): string {
  const facts = [
    contextLength &&
      `${Intl.NumberFormat("en", { notation: "compact" }).format(contextLength)} context`,
    images && "accepts images",
  ];
  return facts.filter(Boolean).join(", ");
}

interface ModelPickerProps {
  connection: Connection;
  model: string;
  onClose: () => void;
}

export function ModelPicker({ connection, model, onClose }: ModelPickerProps) {
  const { connections, activate } = useConnections();
  const chooseModel = useChats((state) => state.chooseModel);
  const list = useModels((state) => state.lists[connection.id]);
  const load = useModels((state) => state.load);
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => void load(connection), [connection, load]);

  const choose = (id: string) => {
    chooseModel(id);
    onClose();
  };

  const models = list?.state === "ready" ? list.models : [];
  const found = models.filter(({ id, name }) => `${id} ${name}`.toLowerCase().includes(search));
  const typed = query.trim();
  const canEnter = typed !== "" && !models.some(({ id }) => id === typed);

  return (
    <Dialog title="Choose a model" onClose={onClose}>
      <div className="space-y-4">
        {connections.length > 1 && (
          <Field label="Connection">
            {(props) => (
              <select
                {...props}
                className={inputClass}
                value={connection.id}
                onChange={(event) => activate(event.target.value)}
              >
                {connections.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}

        <Field label="Search or enter a model name">
          {(props) => (
            <TextInput
              {...props}
              data-autofocus
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
        </Field>

        {list?.state === "failed" && (
          <FailureNotice failure={list.failure}>
            <Button onClick={() => void load(connection, true)}>Try again</Button>
          </FailureNotice>
        )}

        {canEnter && (
          <Button className="max-w-full" onClick={() => choose(typed)}>
            <span className="truncate">Use “{typed}”</span>
          </Button>
        )}

        <output className="block text-sm text-muted">
          {list?.state === "loading" && "Loading models…"}
          {list?.state === "ready" &&
            (found.length > SHOWN
              ? `Showing ${SHOWN} of ${found.length} models. Search to narrow the list.`
              : `${found.length} ${found.length === 1 ? "model" : "models"}`)}
        </output>

        <ul>
          {found.slice(0, SHOWN).map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === model ? "true" : undefined}
                onClick={() => choose(item.id)}
                className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-surface aria-current:bg-accent-soft"
              >
                <ModelBadge model={item.id} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate label">{item.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {[item.name !== item.id && item.id, describe(item)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {item.id === model && (
                  <Check aria-hidden className="mr-1 size-5 shrink-0 text-accent" />
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
