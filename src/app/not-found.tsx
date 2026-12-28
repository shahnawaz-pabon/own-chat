import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-3 p-6">
      <h1 className="text-3xl label">Nothing is plugged in here</h1>
      <p className="text-muted">This page does not exist.</p>
      <Link href="/" className="text-signal-text underline">
        Go to Own Chat
      </Link>
    </main>
  );
}
