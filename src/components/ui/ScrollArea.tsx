import type { ReactNode } from "react";

interface ScrollAreaProps {
  children: ReactNode;
}

export function ScrollArea({ children }: ScrollAreaProps) {
  return <div className="flex-1 overflow-y-auto">{children}</div>;
}
