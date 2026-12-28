"use client";

import type { ComponentProps, KeyboardEvent } from "react";

interface PromptInputProps extends Omit<ComponentProps<"textarea">, "onSubmit"> {
  onSubmit: () => void;
}

/** Enter sends, Shift+Enter adds a line. On touch screens Enter always adds a line. */
export function PromptInput({ onSubmit, onKeyDown, className = "", ...props }: PromptInputProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    // While text is being composed, Enter picks a candidate. Safari reports this only as code 229.
    const composing = event.nativeEvent.isComposing || event.keyCode === 229;
    if (event.key !== "Enter" || event.shiftKey || composing || event.defaultPrevented) return;
    if (matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    onSubmit();
  };

  return (
    <textarea
      rows={1}
      className={`field-sizing-content max-h-[40dvh] min-h-11 w-full resize-none bg-transparent px-3 py-2.5 leading-normal ${className}`}
      onKeyDown={handleKeyDown}
      {...props}
    />
  );
}
