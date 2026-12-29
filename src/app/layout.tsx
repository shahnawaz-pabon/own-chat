import "@/styles/globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { startScript } from "@/features/theme/theme";

export const metadata: Metadata = {
  title: "Own Chat",
  description:
    "An open-source chat app for any OpenAI-compatible API. Bring your own key or run your own server.",
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Keeps the message box above the on-screen keyboard.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#16121e" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* oxlint-disable-next-line react/no-danger -- a constant string, never user content */}
        <script dangerouslySetInnerHTML={{ __html: startScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
