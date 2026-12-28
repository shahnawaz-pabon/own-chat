"use client";

import { useState } from "react";
import { OFFERED_PRESETS, type PresetId } from "@/lib/providers/presets";
import { ConnectionForm } from "./ConnectionForm";
import { PresetPicker } from "./PresetPicker";

export function SetupScreen({ onDone }: { onDone: () => void }) {
  const [preset, setPreset] = useState<PresetId>(OFFERED_PRESETS[0] ?? "custom");

  return (
    <div className="setup-screen mx-auto grid w-full max-w-5xl gap-x-14 gap-y-8 px-5 py-10 md:py-16 lg:grid-cols-2">
      <div>
        <h2 className="text-4xl label text-balance">Plug in a model to start chatting</h2>
        <p className="mt-3 mb-8 max-w-[46ch] text-muted">
          Use your own key or your own server. Your messages go straight from this browser to the
          provider you choose.
        </p>
        <PresetPicker value={preset} onChange={setPreset} />
      </div>
      <div className="border-t border-line pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-14">
        <ConnectionForm key={preset} preset={preset} onDone={onDone} />
      </div>
    </div>
  );
}
