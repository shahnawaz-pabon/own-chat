"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FailureNotice } from "@/components/ui/FailureNotice";
import { Field, TextInput } from "@/components/ui/Field";
import { explain, type Failure } from "@/lib/errors";
import { newId } from "@/lib/id";
import { normalizeBaseUrl } from "@/lib/providers/openai-compatible";
import { PRESETS, type PresetId } from "@/lib/providers/presets";
import type { ModelInfo } from "@/lib/providers/types";
import type { Connection } from "@/lib/storage/connections";
import { isKeyRemembered, loadKey } from "@/lib/storage/keys";
import { useConnections } from "@/state/connections";
import { RememberKey } from "./RememberKey";

type TestResult =
  | { state: "idle" }
  | { state: "testing" }
  | { state: "ok"; models: ModelInfo[] }
  | { state: "failed"; failure: Failure };

interface ConnectionFormProps {
  preset: PresetId;
  /** The connection to edit. Leave it out to add one. */
  connection?: Connection;
  onDone: () => void;
  onCancel?: () => void;
}

function parseUrl(value: string): string | null {
  try {
    return normalizeBaseUrl(value);
  } catch {
    return null;
  }
}

/** Free models first, so a new user's first message does not fail for lack of credit. */
const suggestModel = (models: ModelInfo[]) =>
  (models.find(({ id }) => id.endsWith(":free")) ?? models[0])?.id ?? "";

export function ConnectionForm({ preset, connection, onDone, onCancel }: ConnectionFormProps) {
  const { name, baseUrl, key: keyRule, keyUrl, editableUrl, adapter, notice } = PRESETS[preset];
  const save = useConnections((state) => state.save);

  const [url, setUrl] = useState(connection?.baseUrl ?? baseUrl);
  const [key, setKey] = useState(() => (connection && loadKey(connection.id)) ?? "");
  const [remember, setRemember] = useState(() => !!connection && isKeyRemembered(connection.id));
  const [model, setModel] = useState(connection?.model ?? "");
  const [allowImages, setAllowImages] = useState(connection?.allowImages ?? false);
  const [test, setTest] = useState<TestResult>({ state: "idle" });
  const [showErrors, setShowErrors] = useState(false);
  const request = useRef<AbortController>(null);

  useEffect(() => () => request.current?.abort(), []);

  const cleanUrl = parseUrl(url);
  const errors = {
    url: cleanUrl ? undefined : "Enter an address such as https://api.example.com/v1.",
    key: keyRule === "required" && !key.trim() ? `Enter your ${name} key.` : undefined,
    model: model.trim() ? undefined : "Enter a model name, or test the connection to see a list.",
  };

  const change = (update: () => void) => {
    request.current?.abort();
    setTest({ state: "idle" });
    update();
  };

  const runTest = async () => {
    if (!cleanUrl || errors.key) return setShowErrors(true);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setTest({ state: "testing" });
    const endpoint = { baseUrl: cleanUrl, apiKey: key.trim() || undefined };
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]);
    try {
      await adapter.checkKey?.(endpoint, signal);
      const models = await adapter.listModels(endpoint, signal);
      if (controller.signal.aborted) return;
      setTest({ state: "ok", models });
      setModel((current) => current || suggestModel(models));
    } catch (error) {
      if (controller.signal.aborted) return;
      const failure = await explain(error, { preset, baseUrl: cleanUrl });
      if (!controller.signal.aborted) setTest({ state: "failed", failure });
    }
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!cleanUrl || errors.key || errors.model) return setShowErrors(true);
    save(
      {
        id: connection?.id ?? newId(),
        preset,
        name: preset === "custom" ? new URL(cleanUrl).host : name,
        baseUrl: cleanUrl,
        model: model.trim(),
        allowImages: allowImages || undefined,
      },
      key,
      remember,
    );
    onDone();
  };

  const models = test.state === "ok" ? test.models : [];

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      {editableUrl && (
        <Field
          label="Server address"
          hint={preset === "custom" ? "The base URL, which usually ends in /v1." : undefined}
          error={showErrors ? errors.url : undefined}
        >
          {(props) => (
            <TextInput
              {...props}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://api.example.com/v1"
              value={url}
              onChange={(event) => change(() => setUrl(event.target.value))}
            />
          )}
        </Field>
      )}

      {keyRule !== "none" && (
        <>
          <Field
            label={keyRule === "optional" ? "API key (optional)" : "API key"}
            hint={
              keyUrl && (
                <a
                  href={keyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-signal-text underline"
                >
                  Create a key on {name}
                </a>
              )
            }
            error={showErrors ? errors.key : undefined}
          >
            {(props) => (
              <TextInput
                {...props}
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={key}
                onChange={(event) => change(() => setKey(event.target.value))}
              />
            )}
          </Field>
          <RememberKey checked={remember} onChange={setRemember} />
        </>
      )}

      {notice && <p className="rounded-md border border-line p-3 text-sm">{notice}</p>}

      <Field
        label="Model"
        hint="New chats start with this model. You can switch at any time."
        error={showErrors ? errors.model : undefined}
      >
        {(props) => (
          <>
            <TextInput
              {...props}
              list={`${props.id}-models`}
              autoComplete="off"
              spellCheck={false}
              value={model}
              onChange={(event) => setModel(event.target.value)}
            />
            <datalist id={`${props.id}-models`}>
              {models.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </datalist>
          </>
        )}
      </Field>

      {editableUrl && (
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-signal"
            checked={allowImages}
            onChange={(event) => setAllowImages(event.target.checked)}
          />
          <span>This server’s models accept images</span>
        </label>
      )}

      <div aria-live="polite">
        {test.state === "ok" && (
          <p className="flex items-center gap-2 text-ok">
            <CircleCheck aria-hidden className="size-5 shrink-0" />
            {models.length === 0
              ? "Connected, but the server lists no models. Enter a model name."
              : `Connected. ${models.length} ${models.length === 1 ? "model" : "models"} available.`}
          </p>
        )}
      </div>
      {test.state === "failed" && <FailureNotice failure={test.failure} />}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary">
          {connection ? "Save changes" : "Connect"}
        </Button>
        <Button disabled={test.state === "testing"} onClick={() => void runTest()}>
          {test.state === "testing" ? "Testing…" : "Test connection"}
        </Button>
        {onCancel && (
          <Button variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
