import Link from "next/link";
import { Mascot } from "@/components/ui/Mascot";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-3 bg-panel glow p-6">
      <Mascot className="size-20" />
      <h1 className="text-3xl font-bold">There is nothing here</h1>
      <p className="text-muted">This page does not exist.</p>
      <Link href="/" className="text-accent underline">
        Go to Own Chat
      </Link>
    </main>
  );
}
