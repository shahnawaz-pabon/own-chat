"use client";

import { EyeOff, KeyRound, UserRoundX } from "lucide-react";
import { useState } from "react";
import { Mascot } from "@/components/ui/Mascot";
import { hello } from "@/features/motion/animations";
import { Lottie } from "@/features/motion/Lottie";
import { OFFERED_PRESETS, type PresetId } from "@/lib/providers/presets";
import { ConnectionForm } from "./ConnectionForm";
import { LocalServers } from "./LocalServers";
import { PresetPicker } from "./PresetPicker";

const PROMISES = [
  { Icon: KeyRound, text: "Your key stays in this browser" },
  { Icon: UserRoundX, text: "No account" },
  { Icon: EyeOff, text: "No tracking" },
];

export function SetupScreen({ onDone }: { onDone: () => void }) {
  const [preset, setPreset] = useState<PresetId>(OFFERED_PRESETS[0] ?? "custom");

  // Everything fits on one screen. The picture shrinks and the extra text goes when there is less room.
  return (
    <div className="setup-screen @container grid min-h-full content-center">
      <div className="mx-auto grid w-full max-w-xl items-center gap-x-10 gap-y-2 px-3 pb-3 sm:px-8 @min-[56rem]:max-w-6xl @min-[56rem]:grid-cols-[1fr_30rem] tall:gap-y-5">
        <div className="@max-[56rem]:text-center">
          <Lottie
            animation={hello}
            className="hidden size-[clamp(5rem,14dvh,11rem)] @max-[56rem]:mx-auto @min-[56rem]:-ml-3 @min-[56rem]:grid @min-[56rem]:size-[clamp(8rem,30dvh,16rem)] tall:grid"
          >
            <Mascot className="size-3/5" />
          </Lottie>
          <h2 className="text-[clamp(1.3rem,6.2vw,2.25rem)] leading-[1.12] font-bold tracking-tight text-balance @min-[56rem]:text-5xl">
            Connect a model, <span className="brand-text">start chatting</span>
          </h2>
          <p className="mt-4 hidden max-w-[44ch] text-lg text-muted @min-[56rem]:block">
            Use your own key or your own server. Your messages go straight from this browser to the
            provider you choose.
          </p>
          <ul className="mt-5 hidden flex-wrap gap-x-5 gap-y-2 text-sm label @min-[56rem]:flex">
            {PROMISES.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon aria-hidden className="size-4 text-accent" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        {/* As tall as the longest form, so the box keeps its size when the provider changes. */}
        <div className="flex min-h-[32.5rem] flex-col gap-3 rounded-3xl border border-line bg-panel p-3.5 shadow-lift sm:p-5 @min-[33rem]:min-h-[27.5rem] tall:min-h-[35rem] tall:gap-4 tall:p-4 @min-[33rem]:tall:min-h-[30rem]">
          <LocalServers onDone={onDone} />
          <PresetPicker value={preset} onChange={setPreset} />
          <ConnectionForm key={preset} preset={preset} onDone={onDone} />
        </div>
      </div>
    </div>
  );
}
