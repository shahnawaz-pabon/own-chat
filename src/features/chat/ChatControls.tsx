"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, inputClass, TextInput } from "@/components/ui/Field";
import type { ChatOptions } from "@/lib/chat";
import { useChats, useCurrentChat } from "@/state/chats";

/** Reads a number field. Undefined means empty, and null means not valid. */
function parse(value: string, min: number, max: number, whole: boolean): number | undefined | null {
  if (!value.trim()) return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) return null;
  return whole && !Number.isInteger(number) ? null : number;
}

/** Settings that apply to one chat only. */
export function ChatControls({ onClose }: { onClose: () => void }) {
  const chat = useCurrentChat();
  const { draft, setOptions } = useChats();
  const options: ChatOptions = chat ?? draft;
  const [systemPrompt, setSystemPrompt] = useState(options.systemPrompt ?? "");
  const [temperature, setTemperature] = useState(options.temperature?.toString() ?? "");
  const [maxTokens, setMaxTokens] = useState(options.maxTokens?.toString() ?? "");

  const parsed = {
    temperature: parse(temperature, 0, 2, false),
    maxTokens: parse(maxTokens, 1, 1_000_000, true),
  };

  return (
    <Dialog title="Chat controls" onClose={onClose}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (parsed.temperature === null || parsed.maxTokens === null) return;
          setOptions({
            systemPrompt: systemPrompt.trim() || undefined,
            temperature: parsed.temperature,
            maxTokens: parsed.maxTokens,
          });
          onClose();
        }}
      >
        <p className="text-sm text-muted">
          These apply to this chat only. Leave a field empty to use the provider’s default.
        </p>
        <Field label="System prompt" hint="Instructions the model follows in every reply.">
          {(props) => (
            <textarea
              {...props}
              rows={5}
              className={`${inputClass} field-sizing-content max-h-72 min-h-28`}
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
            />
          )}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Temperature"
            hint="Lower is more predictable, higher is more varied."
            error={parsed.temperature === null ? "Enter a number from 0 to 2." : undefined}
          >
            {(props) => (
              <TextInput
                {...props}
                inputMode="decimal"
                placeholder="Default"
                value={temperature}
                onChange={(event) => setTemperature(event.target.value)}
              />
            )}
          </Field>
          <Field
            label="Max tokens"
            hint="The longest reply allowed. A token is about four letters."
            error={parsed.maxTokens === null ? "Enter a whole number above 0." : undefined}
          >
            {(props) => (
              <TextInput
                {...props}
                inputMode="numeric"
                placeholder="Default"
                value={maxTokens}
                onChange={(event) => setMaxTokens(event.target.value)}
              />
            )}
          </Field>
        </div>
        <div className="flex gap-2">
          <Button type="submit" variant="primary">
            Apply
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}
