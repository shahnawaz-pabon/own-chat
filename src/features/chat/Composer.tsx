"use client";

import { ArrowUp, Square } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useChats } from "@/state/chats";
import { PromptInput } from "./PromptInput";

export function Composer({ model }: { model: string }) {
  const [text, setText] = useState("");
  const { send, stop, currentId, streaming } = useChats();
  const busy = currentId !== null && streaming.has(currentId);
  const input = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    if (busy || !text.trim()) return;
    send(text);
    setText("");
    input.current?.focus();
  };

  return (
    <form
      className="mx-auto w-full max-w-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2 rounded-lg border border-line-strong bg-surface p-1.5 has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-signal">
        <PromptInput
          ref={input}
          id="composer"
          aria-label={`Message ${model}`}
          placeholder="Write a message"
          className="outline-none"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onSubmit={submit}
        />
        {busy ? (
          // Separate keys: a reused element would turn into a submit button during the click.
          <Button key="stop" onClick={() => stop(currentId)}>
            <Square aria-hidden className="size-3.5 fill-current" />
            Stop
          </Button>
        ) : (
          <Button key="send" type="submit" variant="primary" disabled={!text.trim()}>
            <ArrowUp aria-hidden className="size-4" />
            Send
          </Button>
        )}
      </div>
    </form>
  );
}
