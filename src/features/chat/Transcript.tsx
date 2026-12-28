"use client";

import { ArrowDown } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Chat } from "@/lib/chat";
import { MessageItem } from "./MessageItem";

/** Within this many pixels of the end, the view follows new text. */
const FOLLOW_DISTANCE = 60;

export function Transcript({ chat, busy }: { chat: Chat; busy: boolean }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);
  const lastTop = useRef(0);
  const { messages } = chat;
  const count = messages.length;

  const onScroll = () => {
    const element = scroller.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    // Growing text also widens the distance, so only an upward scroll stops following.
    if (element.scrollTop < lastTop.current - 1) setFollowing(distance < 2);
    else if (distance < FOLLOW_DISTANCE) setFollowing(true);
    lastTop.current = element.scrollTop;
  };

  // Sending a message returns to the end, wherever the reader was.
  const [seenCount, setSeenCount] = useState(count);
  if (count !== seenCount) {
    setSeenCount(count);
    setFollowing(true);
  }

  // Runs after every render, because any change can make the conversation taller.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (following && element) element.scrollTop = element.scrollHeight;
  });

  return (
    <div className="relative min-h-0">
      <section
        ref={scroller}
        onScroll={onScroll}
        aria-label="Conversation"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- lets the keyboard scroll it
        tabIndex={0}
        className="h-full overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto max-w-3xl px-4 pt-8">
          {messages.map((message) => (
            <MessageItem key={message.id} chatId={chat.id} message={message} busy={busy} />
          ))}
        </div>
      </section>
      {!following && (
        <Button
          className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-md"
          onClick={() => setFollowing(true)}
        >
          <ArrowDown aria-hidden className="size-4" />
          Latest
        </Button>
      )}
    </div>
  );
}
