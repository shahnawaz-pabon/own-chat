"use client";

import { Code, Lightbulb, PenLine, Utensils } from "lucide-react";
import { Mascot } from "@/components/ui/Mascot";
import { hello } from "@/features/motion/animations";
import { Lottie } from "@/features/motion/Lottie";
import { useChats } from "@/state/chats";

const SUGGESTIONS = [
  { Icon: Lightbulb, title: "Explain", prompt: "Explain how HTTPS works, with a simple analogy." },
  { Icon: PenLine, title: "Write", prompt: "Write a friendly note to thank a colleague for help." },
  { Icon: Code, title: "Code", prompt: "Write a Python function that finds duplicate files." },
  { Icon: Utensils, title: "Plan", prompt: "Suggest three quick dinners with chickpeas." },
];

/** An empty chat. A suggestion is sent as soon as it is chosen. */
export function StartScreen({ model, connection }: { model: string; connection: string }) {
  const send = useChats((state) => state.send);
  return (
    <div className="grid min-h-0 overflow-y-auto">
      <div className="m-auto w-full max-w-3xl px-4 py-2 text-center sm:px-6">
        <Lottie animation={hello} className="mx-auto size-[clamp(4.5rem,21dvh,11rem)]">
          <Mascot className="size-3/5" />
        </Lottie>
        <h2 className="text-[clamp(1.6rem,min(8vw,6dvh),3rem)] leading-tight font-bold tracking-tight text-balance">
          What’s on <span className="brand-text">your mind?</span>
        </h2>
        <p className="mt-2 wrap-anywhere text-muted">
          You are chatting with <span className="label text-ink">{model}</span> through {connection}
          .
        </p>
        <ul
          aria-label="Suggestions"
          className="mt-[clamp(0.75rem,3dvh,1.75rem)] grid grid-cols-2 gap-2.5 text-left sm:gap-3"
        >
          {SUGGESTIONS.map(({ Icon, title, prompt }) => (
            <li key={title}>
              <button
                type="button"
                onClick={() => send(prompt, [])}
                className="flex h-full w-full flex-col rounded-2xl border border-line bg-panel p-3 text-left transition-[border-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-lift sm:p-4"
              >
                <span className="mb-1 flex items-center gap-2 label">
                  <Icon aria-hidden className="size-4.5 text-accent" />
                  {title}
                </span>
                <span className="block text-sm leading-snug text-muted">{prompt}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
