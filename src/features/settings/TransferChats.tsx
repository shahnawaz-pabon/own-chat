"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { exportChats, ImportError, mergeChats, parseImport } from "@/lib/transfer";
import { useChats } from "@/state/chats";

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function TransferChats() {
  const chats = useChats((state) => state.chats);
  const busy = useChats((state) => state.streaming.size > 0);
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const importFile = async (file: File) => {
    try {
      const imported = parseImport(await file.text());
      const { chats: merged, added } = mergeChats(useChats.getState().chats, imported);
      useChats.setState({ chats: merged });
      const skipped = imported.length - added;
      setResult({
        ok: true,
        text: `Imported ${added} ${added === 1 ? "chat" : "chats"}.${skipped ? ` ${skipped} already up to date.` : ""}`,
      });
    } catch (error) {
      setResult({
        ok: false,
        text: error instanceof ImportError ? error.message : "This file could not be read.",
      });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!chats.length || busy}
          onClick={() =>
            download(`own-chat-${new Date().toISOString().slice(0, 10)}.json`, exportChats(chats))
          }
        >
          <Download aria-hidden className="size-4" />
          Export chats
        </Button>
        <Button disabled={busy} onClick={() => input.current?.click()}>
          <Upload aria-hidden className="size-4" />
          Import chats
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          aria-label="Chat file to import"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }}
        />
      </div>
      <p className="text-sm text-muted">
        The file contains your messages as plain text. It never contains keys.
      </p>
      <output className={`block text-sm ${result?.ok === false ? "text-danger" : "text-ok"}`}>
        {result?.text}
      </output>
    </div>
  );
}
