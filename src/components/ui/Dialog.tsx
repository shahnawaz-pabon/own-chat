"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "./Button";

interface DialogProps {
  id?: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** `side` slides in from the left edge, for the chat list on small screens. */
  placement?: "center" | "side";
}

/** A modal built on the native dialog element. Render it only while it should be open. */
export function Dialog({ id, title, onClose, children, placement = "center" }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    // On touch screens this would open the keyboard over the dialog.
    if (matchMedia("(pointer: fine)").matches) {
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- backdrop click; Escape and the close button do the same
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={
        placement === "side"
          ? "m-0 h-dvh max-h-none w-[min(20rem,88vw)] max-w-none animate-drawer rounded-r-3xl bg-canvas text-ink"
          : // A sheet at the bottom edge on phones, within reach of a thumb.
            "mx-0 mt-auto mb-0 max-h-[88dvh] w-full max-w-none animate-sheet rounded-t-3xl bg-panel text-ink shadow-lift sm:m-auto sm:max-h-[min(46rem,calc(100dvh-2rem))] sm:w-[min(36rem,calc(100vw-2rem))] sm:rounded-3xl"
      }
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex items-center justify-between gap-4 py-3.5 pr-3.5 pl-6">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X aria-hidden />
          </IconButton>
        </header>
        <div
          className={`min-h-0 flex-1 overflow-y-auto ${placement === "side" ? "" : "px-6 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]"}`}
        >
          {children}
        </div>
      </div>
    </dialog>
  );
}
