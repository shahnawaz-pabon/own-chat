"use client";

import { useEffect } from "react";
import { useAcceptsImages, useModels } from "@/state/models";
import { useChats, useCurrentChat } from "@/state/chats";
import type { Connection } from "@/lib/storage/connections";
import { Composer } from "./Composer";
import { StartScreen } from "./StartScreen";
import { Transcript } from "./Transcript";

interface ChatViewProps {
  connection: Connection;
  focusOnMount: boolean;
}

export function ChatView({ connection, focusOnMount }: ChatViewProps) {
  const chat = useCurrentChat();
  const streaming = useChats((state) => state.streaming);
  const model = chat?.model ?? connection.model;
  const allowImages = useAcceptsImages(connection, model);
  const load = useModels((state) => state.load);
  const busy = chat !== undefined && streaming.has(chat.id);
  const last = chat?.messages.at(-1);

  useEffect(() => void load(connection), [connection, load]);

  return (
    <div className="grid h-full grid-cols-1 grid-rows-[minmax(0,1fr)_auto]">
      {chat ? (
        <Transcript key={chat.id} chat={chat} busy={busy} />
      ) : (
        <StartScreen model={model} connection={connection.name} />
      )}
      <Composer model={model} allowImages={allowImages} focusOnMount={focusOnMount} />
      <output className="sr-only">
        {busy
          ? "The reply is being written."
          : last?.role === "assistant" && "The reply has ended."}
      </output>
    </div>
  );
}
