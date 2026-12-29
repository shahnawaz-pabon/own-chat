"use client";

import { Button } from "@/components/ui/Button";
import { Mascot } from "@/components/ui/Mascot";

/** Shown when the app breaks, for example when an open tab asks for files of an older version. */
export default function ErrorPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 bg-panel glow p-6">
      <Mascot className="size-20" />
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="max-w-[46ch] text-muted">
        Own Chat could not load completely. It may have been updated, or you may be offline. Your
        chats are safe in this browser.
      </p>
      <div>
        <Button variant="primary" onClick={() => location.reload()}>
          Reload
        </Button>
      </div>
    </main>
  );
}
