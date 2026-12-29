import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { Failure } from "@/lib/errors";
import { CopyButton } from "./CopyButton";

/** Explains a failure and what to do about it. `children` holds actions such as "Try again". */
export function FailureNotice({ failure, children }: { failure: Failure; children?: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-danger/50 bg-danger/8 p-4">
      <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-base label">{failure.title}</p>
        <p className="text-sm">{failure.help}</p>
        {failure.fix && (
          <div className="flex items-center gap-2 rounded-xl bg-panel py-1 pr-1 pl-3">
            <code className="min-w-0 flex-1 font-mono text-sm break-all">{failure.fix}</code>
            <CopyButton text={failure.fix} />
          </div>
        )}
        {failure.detail && (
          <p className="text-sm break-words text-muted">The server said: {failure.detail}</p>
        )}
        {children}
      </div>
    </div>
  );
}
