"use client";

import { ArrowUp, Paperclip, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import {
  AttachmentError,
  IMAGE_TYPES,
  MAX_FILES,
  readAttachment,
  type Attachment,
} from "@/lib/attachments";
import { useChats, useCurrentChat } from "@/state/chats";
import { AttachmentList } from "./AttachmentList";
import { PromptInput } from "./PromptInput";
import { TokenUsage } from "./TokenUsage";

interface ComposerProps {
  model: string;
  allowImages: boolean;
  focusOnMount: boolean;
}

export function Composer({ model, allowImages, focusOnMount }: ComposerProps) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [problem, setProblem] = useState("");
  const { send, stop, currentId, streaming } = useChats();
  const usage = useCurrentChat()?.usage;
  const busy = currentId !== null && streaming.has(currentId);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusOnMount) input.current?.focus();
  }, [focusOnMount]);

  const hasImages = attachments.some(({ kind }) => kind === "image");
  const blocked = hasImages && !allowImages;
  const canSend = !busy && !blocked && (text.trim() !== "" || attachments.length > 0);

  const submit = () => {
    if (!canSend) return;
    send(text, attachments);
    setText("");
    setAttachments([]);
    setProblem("");
    input.current?.focus();
  };

  const attach = async (files: File[]) => {
    const room = MAX_FILES - attachments.length;
    const problems = files.length > room ? [`You can attach up to ${MAX_FILES} files.`] : [];
    const added: Attachment[] = [];
    for (const file of files.slice(0, room)) {
      try {
        added.push(await readAttachment(file, allowImages));
      } catch (error) {
        problems.push(
          error instanceof AttachmentError ? error.message : `“${file.name}” could not be read.`,
        );
      }
    }
    setAttachments((current) => [...current, ...added].slice(0, MAX_FILES));
    setProblem(problems.join(" "));
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- dropping files is an extra; the button does the same
    <form
      className="mx-auto w-full max-w-3xl px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        void attach([...event.dataTransfer.files]);
      }}
    >
      <p role="alert" className="text-sm text-danger not-empty:pb-2">
        {problem || (blocked && "This model does not accept images. Remove them or switch models.")}
      </p>
      <div className="rounded-[1.75rem] border border-line-strong bg-panel p-1.5 shadow-lift transition-[border-color,box-shadow] has-[textarea:focus-visible]:border-accent has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-accent/25">
        {attachments.length > 0 && (
          <div className="p-1.5">
            <AttachmentList
              attachments={attachments}
              onRemove={(id) => setAttachments((list) => list.filter((item) => item.id !== id))}
            />
          </div>
        )}
        <div className="flex items-end gap-1">
          <IconButton
            label={allowImages ? "Attach text files or images" : "Attach text files"}
            className="my-0.5 rounded-full!"
            onClick={() => picker.current?.click()}
          >
            <Paperclip aria-hidden />
          </IconButton>
          <input
            ref={picker}
            type="file"
            multiple
            aria-label="Files to attach"
            className="hidden"
            accept={
              allowImages ? undefined : "text/*,.md,.json,.csv,.log,.yaml,.yml,.toml,.xml,.svg"
            }
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              void attach(files);
            }}
          />
          <PromptInput
            ref={input}
            id="composer"
            aria-label={`Message ${model}`}
            placeholder="Write a message"
            className="outline-none"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onPaste={(event) => {
              const files = [...event.clipboardData.files].filter(({ type }) =>
                IMAGE_TYPES.includes(type),
              );
              // Copied text from some apps comes with a picture of itself. Prefer the text.
              if (!files.length || event.clipboardData.types.includes("text/plain")) return;
              event.preventDefault();
              void attach(files);
            }}
            onSubmit={submit}
          />
          {busy ? (
            // Separate keys: a reused element would turn into a submit button during the click.
            <Button key="stop" className="shrink-0 rounded-full!" onClick={() => stop(currentId)}>
              <Square aria-hidden className="size-3.5 fill-current" />
              Stop
            </Button>
          ) : (
            <Button
              key="send"
              type="submit"
              variant="primary"
              aria-label="Send"
              title="Send"
              className="size-11 shrink-0 rounded-full! p-0!"
              disabled={!canSend}
            >
              <ArrowUp aria-hidden className="size-5" />
            </Button>
          )}
        </div>
      </div>
      {usage && <TokenUsage usage={usage} />}
    </form>
  );
}
