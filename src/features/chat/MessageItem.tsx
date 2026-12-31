"use client";

import { Pencil, RefreshCw } from "lucide-react";
import { memo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { FailureNotice } from "@/components/ui/FailureNotice";
import { Mascot } from "@/components/ui/Mascot";
import { Markdown } from "@/features/markdown/Markdown";
import { typing } from "@/features/motion/animations";
import { Lottie } from "@/features/motion/Lottie";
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
      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-sm label text-muted transition-colors hover:bg-accent-soft hover:text-ink [&_svg]:size-4"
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
          className="rounded-2xl border border-line-strong bg-surface! px-4!"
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
        <div className="mb-2 flex justify-end">
          <AttachmentList attachments={message.attachments} />
        </div>
      )}
      {message.content && (
        <div className="ml-auto w-fit max-w-[min(100%,34rem)] rounded-3xl rounded-br-lg bg-brand px-5 py-3 wrap-anywhere whitespace-pre-wrap text-white shadow-lift">
          {message.content}
        </div>
      )}
      <div className="mt-1 flex justify-end">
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
        <div>
          <span className="sr-only">Waiting for the first words…</span>
          <Lottie animation={typing} className="h-8 w-16">
            <span className="flex gap-2">
              <span className="size-2.5 rounded-full bg-[#ec62b8]" />
              <span className="size-2.5 rounded-full bg-[#b52fc0]" />
              <span className="size-2.5 rounded-full bg-[#6d28d9]" />
            </span>
          </Lottie>
        </div>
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
      {message.filtered && (
        <p className="text-sm text-muted">
          The provider’s content filter stopped this reply. Rephrase your message or switch models.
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

/** The user's messages are bubbles on the right. Replies use the full width, beside the mascot. */
export const MessageItem = memo(function MessageItem(props: MessageItemProps) {
  const { message } = props;

  if (message.role === "user") {
    return (
      <article aria-label="Your message" className="animate-rise pb-6 pl-6 sm:pl-16">
        <UserMessage {...props} />
      </article>
    );
  }

  const name = message.model ?? "Assistant";
  return (
    <article aria-label={`Reply from ${name}`} className="animate-rise pb-8">
      <div className="mb-2 flex items-center gap-3">
        <Mascot className={`size-8 ${message.status === "streaming" ? "animate-pulse" : ""}`} />
        <p className="truncate text-sm label text-muted">{name}</p>
      </div>
      <div className="min-w-0 sm:pl-11">
        <AssistantMessage {...props} />
      </div>
    </article>
  );
});
