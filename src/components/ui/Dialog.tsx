"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "./Button";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** `side` slides in from the left edge, for the chat list on small screens. */
  placement?: "center" | "side";
}

/** A modal built on the native dialog element. Render it only while it should be open. */
export function Dialog({ title, onClose, children, placement = "center" }: DialogProps) {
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
          ? "m-0 h-dvh max-h-none w-[min(20rem,88vw)] max-w-none bg-rack text-ink"
          : "m-auto max-h-[min(46rem,calc(100dvh-2rem))] w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-line-strong bg-panel text-ink"
      }
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
          <h2 id={titleId} className="text-xl label">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X aria-hidden />
          </IconButton>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto ${placement === "side" ? "" : "p-5"}`}>
          {children}
        </div>
      </div>
    </dialog>
  );
}
