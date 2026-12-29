"use client";

import { CircleCheck, Info } from "lucide-react";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FailureNotice } from "@/components/ui/FailureNotice";
import { Field, TextInput } from "@/components/ui/Field";
import { success } from "@/features/motion/animations";
import { Lottie } from "@/features/motion/Lottie";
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

/** Brings a failure into view on screens that are too small to show everything. */
const reveal = (element: HTMLElement | null) => element?.scrollIntoView({ block: "nearest" });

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
    <form noValidate onSubmit={submit} className="@container flex grow flex-col gap-3 tall:gap-4">
      <div className="grid gap-x-4 gap-y-2.5 @min-[26rem]:grid-cols-2 tall:gap-y-3.5">
        {editableUrl && (
          <div className={keyRule === "none" ? "col-span-full" : ""}>
            <Field label="Server address" error={showErrors ? errors.url : undefined}>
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
          </div>
        )}

        {keyRule !== "none" && (
          <div className={editableUrl ? "" : "col-span-full"}>
            <Field
              label={keyRule === "optional" ? "API key (optional)" : "API key"}
              aside={
                keyUrl && (
                  <a
                    href={keyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-accent underline"
                  >
                    Create a key<span className="sr-only"> on {name}</span>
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
          </div>
        )}

        <div className="col-span-full">
          <Field
            label="Model"
            aside={
              <span aria-live="polite" className="min-w-0 text-sm text-ok">
                {test.state === "ok" && (
                  <span className="flex items-center gap-1.5">
                    <Lottie animation={success} loop={false} className="-my-1 size-7">
                      <CircleCheck className="size-5" />
                    </Lottie>
                    {models.length === 0
                      ? "Connected. Enter a model name."
                      : `Connected. ${models.length} ${models.length === 1 ? "model" : "models"} available.`}
                  </span>
                )}
              </span>
            }
            error={showErrors ? errors.model : undefined}
          >
            {(props) => (
              <>
                <TextInput
                  {...props}
                  list={`${props.id}-models`}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Test the connection for a list"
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
        </div>

        {keyRule !== "none" && (
          <div className={editableUrl ? "" : "col-span-full"}>
            <RememberKey checked={remember} onChange={setRemember} />
          </div>
        )}
        {editableUrl && (
          <label
            className={`flex items-start gap-3 text-[0.95rem] label ${keyRule === "none" ? "col-span-full" : ""}`}
          >
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-accent"
              checked={allowImages}
              onChange={(event) => setAllowImages(event.target.checked)}
            />
            <span>This server’s models accept images</span>
          </label>
        )}
      </div>

      {test.state === "failed" ? (
        <div ref={reveal}>
          <FailureNotice failure={test.failure} />
        </div>
      ) : (
        notice && (
          <p className="flex gap-2 text-sm leading-snug text-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
            {notice}
          </p>
        )
      )}

      <div className="mt-auto flex flex-wrap gap-2">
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
