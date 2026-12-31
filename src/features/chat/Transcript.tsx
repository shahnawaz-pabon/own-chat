"use client";

import { ArrowDown } from "lucide-react";
import { useLayoutEffect, useRef, useState, type WheelEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { Chat } from "@/lib/chat";
import { MessageItem } from "./MessageItem";

/** Within this many pixels of the end, the view follows new text. */
const FOLLOW_DISTANCE = 60;

/** Leaves the view alone when it is already at the end. Returns the new position. */
function scrollToEnd(element: HTMLElement) {
  const end = element.scrollHeight - element.clientHeight;
  if (Math.abs(end - element.scrollTop) >= 1) element.scrollTop = element.scrollHeight;
  return element.scrollTop;
}

/** Text that gets shorter also moves the view up, but leaves it at the end. */
function hasScrolledUp(element: HTMLElement, lastTop: number) {
  const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
  return element.scrollTop < lastTop - 1 && distance >= 2;
}

export function Transcript({ chat, busy }: { chat: Chat; busy: boolean }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);
  /** Same as `following`, but current even before React has rendered a scroll. */
  const follow = useRef(true);
  const lastTop = useRef(0);
  const { messages } = chat;
  const count = messages.length;

  const change = (next: boolean) => {
    follow.current = next;
    setFollowing(next);
  };

  const onScroll = () => {
    const element = scroller.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    // Growing text also widens the distance, so only an upward scroll stops following.
    if (element.scrollTop < lastTop.current - 1) change(distance < 2);
    else if (element.scrollTop > lastTop.current && distance < FOLLOW_DISTANCE) change(true);
    lastTop.current = element.scrollTop;
  };

  // Safari animates the wheel, and moving the view cancels that before any scroll is reported.
  const onWheel = (event: WheelEvent) => {
    if (event.deltaY < 0 && !event.ctrlKey && event.currentTarget.scrollTop > 0) change(false);
  };

  // Sending a message returns to the end, wherever the reader was.
  const [seenCount, setSeenCount] = useState(count);
  const followedCount = useRef(count);
  if (count !== seenCount) {
    setSeenCount(count);
    setFollowing(true);
  }

  // Runs after every render, because any change can make the conversation taller.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const sent = followedCount.current !== count;
    if (sent) {
      followedCount.current = count;
      follow.current = true;
    }
    const scrolledUp = hasScrolledUp(element, lastTop.current);
    if (follow.current && (sent || !scrolledUp)) lastTop.current = scrollToEnd(element);
  });

  // Formulas, highlighted code and images can also grow after they were rendered.
  useLayoutEffect(() => {
    const element = scroller.current;
    const content = element?.firstElementChild;
    if (!element || !content) return;
    const observer = new ResizeObserver(() => {
      // The reader may have just scrolled up, before the browser has reported it.
      const scrolledUp = hasScrolledUp(element, lastTop.current);
      if (follow.current && !scrolledUp) lastTop.current = scrollToEnd(element);
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative min-h-0">
      <section
        ref={scroller}
        onScroll={onScroll}
        onWheel={onWheel}
        aria-label="Conversation"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- lets the keyboard scroll it
        tabIndex={0}
        className="h-full overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
          <h2 className="sr-only">{chat.title}</h2>
          {messages.map((message) => (
            <MessageItem key={message.id} chatId={chat.id} message={message} busy={busy} />
          ))}
        </div>
      </section>
      {!following && (
        <Button
          className="absolute bottom-4 left-1/2 -translate-x-1/2 animate-rise rounded-full! shadow-lift"
          onClick={() => change(true)}
        >
          <ArrowDown aria-hidden className="size-4" />
          Latest
        </Button>
      )}
    </div>
  );
}
