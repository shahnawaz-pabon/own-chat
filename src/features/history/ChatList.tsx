"use client";

import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, inputClass, TextInput } from "@/components/ui/Field";
import type { Chat } from "@/lib/chat";
import { groupByDate } from "@/lib/chat-groups";
import { searchChats } from "@/lib/search";
import { useChats } from "@/state/chats";

type Task = { type: "rename" | "delete"; chat: Chat };

function RenameDialog({ chat, onClose }: { chat: Chat; onClose: () => void }) {
  const rename = useChats((state) => state.rename);
  const [title, setTitle] = useState(chat.title);
  return (
    <Dialog title="Rename chat" onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          rename(chat.id, title);
          onClose();
        }}
      >
        <Field label="Name">
          {(props) => (
            <TextInput
              {...props}
              data-autofocus
              value={title}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!title.trim()}>
            Rename
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ chat, onClose }: { chat: Chat; onClose: () => void }) {
  const remove = useChats((state) => state.remove);
  return (
    <Dialog title="Delete chat" onClose={onClose}>
      <p className="mb-5 break-words">“{chat.title}” will be deleted. This cannot be undone.</p>
      <div className="flex gap-2">
        <Button
          variant="danger"
          onClick={() => {
            remove(chat.id);
            onClose();
          }}
        >
          Delete chat
        </Button>
        <Button onClick={onClose}>Keep it</Button>
      </div>
    </Dialog>
  );
}

/** The saved chats, with search. `onOpen` runs after a chat is chosen. */
export function ChatList({ onOpen }: { onOpen?: () => void }) {
  const { chats, currentId, loaded, saveFailed, streaming, open } = useChats();
  const [query, setQuery] = useState("");
  const [task, setTask] = useState<Task | null>(null);
  const deferredQuery = useDeferredValue(query);
  const found = useMemo(() => searchChats(chats, deferredQuery), [chats, deferredQuery]);

  const show = (id: string | null) => {
    open(id);
    onOpen?.();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 p-3">
        <Button variant="primary" className="w-full" onClick={() => show(null)}>
          <Plus aria-hidden className="size-4" />
          New chat
        </Button>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            aria-label="Search chats"
            placeholder="Search chats"
            className={`${inputClass} bg-panel! pl-10!`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      {saveFailed && (
        <p role="alert" className="px-4 pb-2 text-sm text-danger">
          Your browser is not saving chats. They will be lost when you close this tab. Private
          windows and full storage can cause this.
        </p>
      )}

      <output className={loaded && !found.length ? "px-4 py-2 text-sm text-muted" : "sr-only"}>
        {loaded && !found.length && (query ? "No chats match your search." : "No chats yet.")}
        {query && found.length > 0 && `${found.length} found`}
      </output>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-3">
        {groupByDate(found).map(({ label, chats: group }) => (
          <div key={label}>
            <p aria-hidden className="px-3 pb-1 text-xs label text-muted">
              {label}
            </p>
            <ul aria-label={label} className="space-y-0.5">
              {group.map((chat) => (
                <li
                  key={chat.id}
                  className={`group relative flex items-center rounded-xl transition-colors ${chat.id === currentId ? "bg-panel shadow-lift" : "hover:bg-panel/60"}`}
                >
                  <button
                    type="button"
                    aria-current={chat.id === currentId ? "page" : undefined}
                    onClick={() => show(chat.id)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-left group-focus-within:pr-18 group-hover:pr-18 pointer-coarse:pr-18"
                  >
                    {streaming.has(chat.id) && (
                      <span
                        aria-hidden
                        className="size-2 shrink-0 animate-pulse rounded-full bg-brand"
                      />
                    )}
                    <span className="truncate text-[0.94rem]">{chat.title}</span>
                  </button>
                  <span className="absolute inset-y-0 right-1 flex items-center opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                    <IconButton
                      label={`Rename ${chat.title}`}
                      className="size-8! [&_svg]:size-4!"
                      onClick={() => setTask({ type: "rename", chat })}
                    >
                      <Pencil aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Delete ${chat.title}`}
                      className="size-8! [&_svg]:size-4!"
                      onClick={() => setTask({ type: "delete", chat })}
                    >
                      <Trash2 aria-hidden />
                    </IconButton>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {task?.type === "rename" && <RenameDialog chat={task.chat} onClose={() => setTask(null)} />}
      {task?.type === "delete" && <DeleteDialog chat={task.chat} onClose={() => setTask(null)} />}
    </div>
  );
}
