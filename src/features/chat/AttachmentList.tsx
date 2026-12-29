import { FileText, X } from "lucide-react";
import type { Attachment } from "@/lib/attachments";

interface AttachmentListProps {
  attachments: Attachment[];
  onRemove?: (id: string) => void;
}

export function AttachmentList({ attachments, onRemove }: AttachmentListProps) {
  return (
    <ul aria-label="Attached files" className="flex flex-wrap gap-2">
      {attachments.map((attachment) => (
        <li
          key={attachment.id}
          className="flex max-w-full items-center gap-2 rounded-xl border border-line bg-panel p-1.5 text-ink"
        >
          {attachment.kind === "image" ? (
            // oxlint-disable-next-line nextjs/no-img-element -- a local data URL cannot be optimized
            <img
              src={attachment.url}
              alt={attachment.name}
              className="max-h-20 max-w-32 rounded-lg object-contain"
            />
          ) : (
            <>
              <FileText aria-hidden className="ml-1 size-4 shrink-0" />
              <span className="truncate text-sm">{attachment.name}</span>
            </>
          )}
          {onRemove && (
            <button
              type="button"
              aria-label={`Remove ${attachment.name}`}
              onClick={() => onRemove(attachment.id)}
              className="grid size-7 shrink-0 place-items-center rounded-lg hover:bg-accent-soft"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
