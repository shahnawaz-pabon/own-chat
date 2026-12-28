"use client";

import { Button } from "@/components/ui/Button";

/** Shown when the app breaks, for example when an open tab asks for files of an older version. */
export default function ErrorPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 bg-panel p-6">
      <h1 className="text-3xl label">Something came unplugged</h1>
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
