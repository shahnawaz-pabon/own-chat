"use client";

import { Pencil, RefreshCw } from "lucide-react";
import { memo, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { FailureNotice } from "@/components/ui/FailureNotice";
import { cableColor, Jack } from "@/components/ui/Jack";
import { Markdown } from "@/features/markdown/Markdown";
import type { Message } from "@/lib/chat";
import { useChats } from "@/state/chats";
import { Reasoning } from "./Reasoning";
import { AttachmentList } from "./AttachmentList";
import { PromptInput } from "./PromptInput";

interface MessageItemProps {
  chatId: string;
  message: Message;
  /** A reply is arriving somewhere in this chat, so nothing can be changed. */
  busy: boolean;
}

function Action({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-sm label hover:bg-ink/10 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

function UserMessage({ chatId, message, busy }: MessageItemProps) {
  const edit = useChats((state) => state.edit);
  const [draft, setDraft] = useState<string | null>(null);

  const canSend = !busy && (!!draft?.trim() || !!message.attachments);

  const submit = () => {
    if (draft === null || !canSend) return;
    edit(chatId, message.id, draft);
    setDraft(null);
  };

  if (draft !== null) {
    return (
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <PromptInput
          aria-label="Edit message"
          className="rounded-md border border-line-strong bg-surface!"
          value={draft}
          ref={(element) => element?.focus()}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && setDraft(null)}
          onSubmit={submit}
        />
        <p className="text-sm text-muted">Sending replaces everything after this message.</p>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!canSend}>
            Send
          </Button>
          <Button onClick={() => setDraft(null)}>Cancel</Button>
        </div>
      </form>
    );
  }

  return (
    <>
      {message.attachments && (
        <div className="mb-2">
          <AttachmentList attachments={message.attachments} />
        </div>
      )}
      {message.content && (
        <div className="w-fit max-w-full rounded-md border border-line bg-surface px-4 py-2.5 wrap-anywhere whitespace-pre-wrap">
          {message.content}
        </div>
      )}
      <div className="mt-1 -ml-2 flex">
        {message.content && <CopyButton text={message.content} />}
        {!busy && (
          <Action onClick={() => setDraft(message.content)}>
            <Pencil aria-hidden />
            Edit
          </Action>
        )}
      </div>
    </>
  );
}

function AssistantMessage({ chatId, message, busy }: MessageItemProps) {
  const regenerate = useChats((state) => state.regenerate);
  const live = message.status === "streaming";

  return (
    <div className="space-y-3">
      {message.reasoning && (
        <Reasoning text={message.reasoning} thinking={live && !message.content} />
      )}
      {message.content && <Markdown>{message.content}</Markdown>}
      {live && !message.content && !message.reasoning && (
        <p className="text-muted">Waiting for the first words…</p>
      )}
      {message.status === "stopped" && (
        <p className="text-sm text-muted">You stopped this reply.</p>
      )}
      {message.truncated && (
        <p className="text-sm text-muted">
          The reply reached the token limit. Raise “Max tokens” in the chat controls for longer
          replies.
        </p>
      )}
      {message.failure && <FailureNotice failure={message.failure} />}
      {!live && (
        <div className="-ml-2 flex">
          {message.content && <CopyButton text={message.content} />}
          {!busy && (
            <Action onClick={() => regenerate(chatId, message.id)}>
              <RefreshCw aria-hidden />
              {message.content ? "Regenerate" : "Try again"}
            </Action>
          )}
        </div>
      )}
    </div>
  );
}

/** One stop on the cable. Replies hang from a cable in the colour of the model that wrote them. */
export const MessageItem = memo(function MessageItem(props: MessageItemProps) {
  const { message } = props;
  const isUser = message.role === "user";
  const name = isUser ? "You" : (message.model ?? "Assistant");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React types lack custom properties
  const style = isUser ? undefined : ({ "--cable": cableColor(name) } as CSSProperties);

  return (
    <article aria-label={isUser ? "Your message" : `Reply from ${name}`} style={style}>
      <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 sm:gap-x-4">
        <div className="flex flex-col items-center" aria-hidden>
          <Jack color={isUser ? undefined : "var(--cable)"} />
          {!isUser && (
            <span
              className={`-mt-px w-1 flex-1 rounded-b-full bg-(--cable) ${message.status === "streaming" ? "cable-live" : ""}`}
            />
          )}
        </div>
        <div className="min-w-0 pb-6">
          <p className="mb-2 truncate text-sm label leading-5">{name}</p>
          {isUser ? <UserMessage {...props} /> : <AssistantMessage {...props} />}
        </div>
      </div>
    </article>
  );
});
