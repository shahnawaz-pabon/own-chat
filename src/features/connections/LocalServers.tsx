"use client";

import { Radar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FailureNotice } from "@/components/ui/FailureNotice";
import { newId } from "@/lib/id";
import {
  detectLocalServers,
  isLocalPage,
  suggestLocalModel,
  type Detected,
} from "@/lib/providers/detect";
import { useConnections } from "@/state/connections";

/** Servers on this computer answer at once. */
const QUICK = 2000;
/** Leaves time to answer the browser's permission request. */
const PATIENT = 20_000;

type Ready = Extract<Detected, { state: "ready" }>;

function Offer({ server, onDone }: { server: Ready; onDone: () => void }) {
  const save = useConnections((state) => state.save);
  const [model, setModel] = useState(() => suggestLocalModel(server.models));

  return (
    <fieldset
      aria-label={server.name}
      className="grid min-w-0 gap-2 rounded-2xl border border-accent bg-accent-soft p-3"
    >
      <p className="flex items-center gap-2 text-[0.95rem] label">
        <span aria-hidden className="size-2 shrink-0 rounded-full bg-ok" />
        {server.name} is running on this computer
      </p>
      <div className="flex gap-2">
        <select
          aria-label={`Model from ${server.name}`}
          value={model}
          onChange={(event) => setModel(event.target.value)}
          className="min-h-11 min-w-0 flex-1 truncate rounded-2xl border border-line-strong bg-panel px-3 text-ink"
        >
          {server.models.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <Button
          variant="primary"
          aria-label={`Use ${server.name}`}
          onClick={() => {
            const { preset, name, baseUrl } = server;
            save({ id: newId(), preset, name, baseUrl, model }, "", false);
            onDone();
          }}
        >
          Use
        </Button>
      </div>
    </fieldset>
  );
}

/** Offers the servers that already run on this computer. */
export function LocalServers({ onDone }: { onDone: () => void }) {
  // Until the saved connections are loaded, this may be a returning user who needs no check.
  const ready = useConnections((state) => state.ready);
  const [found, setFound] = useState<Detected[] | null>(null);
  const [searching, setSearching] = useState(false);
  const request = useRef<AbortController>(null);

  useEffect(() => {
    if (!ready || !isLocalPage(location)) return;
    const controller = new AbortController();
    void detectLocalServers(controller.signal, QUICK).then((result) => {
      if (!controller.signal.aborted) setFound(result);
    });
    return () => controller.abort();
  }, [ready]);
  useEffect(() => () => request.current?.abort(), []);

  const search = async () => {
    const controller = new AbortController();
    request.current = controller;
    setSearching(true);
    const result = await detectLocalServers(controller.signal, PATIENT);
    if (controller.signal.aborted) return;
    setFound(result);
    setSearching(false);
  };

  if (!ready) return null;
  const automatic = isLocalPage(location);
  const searchButton = (label: string) => (
    <Button disabled={searching} onClick={() => void search()}>
      <Radar aria-hidden className="size-4" />
      {searching ? "Looking…" : label}
    </Button>
  );

  return (
    <>
      <output className="sr-only">
        {found?.some(({ state }) => state === "ready") && "Found a server on this computer."}
      </output>
      {found?.map((server) =>
        server.state === "ready" ? (
          <Offer key={server.baseUrl} server={server} onDone={onDone} />
        ) : (
          <FailureNotice key={server.baseUrl} failure={server.failure}>
            {searchButton("Check again")}
          </FailureNotice>
        ),
      )}
      {!automatic && !found?.length && (
        // Phones and tablets do not run these servers.
        <div className="grid gap-1.5 pointer-coarse:hidden">
          {searchButton("Find local servers")}
          <output className={found && !searching ? "text-sm text-muted" : "sr-only"}>
            {found &&
              !searching &&
              "No server answered. Start Ollama, LM Studio or vLLM, and allow local network access if your browser asks. Some browsers, such as Safari, can block this completely. If so, run “npx own-chat” on this computer instead."}
          </output>
        </div>
      )}
    </>
  );
}
