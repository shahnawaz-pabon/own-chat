import { openAICompatible, openRouter } from "./openai-compatible";
import type { ProviderAdapter } from "./types";

export interface ProviderPreset {
  name: string;
  summary: string;
  baseUrl: string;
  /** Whether the server needs an API key. */
  key: "required" | "optional" | "none";
  /** Where to create a key. */
  keyUrl?: string;
  /** What the user should know before sending anything. */
  notice?: string;
  /** The user can change the address. */
  editableUrl: boolean;
  adapter: ProviderAdapter;
}

/** The address of the demo Worker. Without it, the build has no demo. */
const DEMO_URL = process.env.NEXT_PUBLIC_DEMO_URL ?? "";

export const PRESET_IDS = ["demo", "openrouter", "ollama", "lmstudio", "custom"] as const;

export type PresetId = (typeof PRESET_IDS)[number];

/** Add a provider here. The setup screen and connection settings read this list. */
export const PRESETS: Record<PresetId, ProviderPreset> = {
  demo: {
    name: "Demo",
    summary: "Free models with a small daily limit. No key needed.",
    baseUrl: DEMO_URL,
    key: "none",
    notice: "Free models may store your messages or train on them. Do not share anything private.",
    editableUrl: false,
    adapter: openAICompatible,
  },
  openrouter: {
    name: "OpenRouter",
    summary: "Hundreds of models with one key, including free ones.",
    baseUrl: "https://openrouter.ai/api/v1",
    key: "required",
    keyUrl: "https://openrouter.ai/settings/keys",
    notice:
      "Free models may store your messages or train on them. You can change this in your OpenRouter privacy settings.",
    editableUrl: false,
    adapter: openRouter,
  },
  ollama: {
    name: "Ollama",
    summary: "Models running on your own computer.",
    baseUrl: "http://localhost:11434/v1",
    key: "none",
    notice: "Start Ollama first, with at least one model downloaded.",
    editableUrl: true,
    adapter: openAICompatible,
  },
  lmstudio: {
    name: "LM Studio",
    summary: "Models loaded in the LM Studio app.",
    baseUrl: "http://localhost:1234/v1",
    key: "none",
    notice: "In LM Studio, open the Developer tab, start the server and turn on CORS.",
    editableUrl: true,
    adapter: openAICompatible,
  },
  custom: {
    name: "Custom server",
    summary: "DeepSeek, vLLM or any OpenAI-compatible address.",
    baseUrl: "",
    key: "optional",
    editableUrl: true,
    adapter: openAICompatible,
  },
};

/** The presets this build offers. */
export const OFFERED_PRESETS = PRESET_IDS.filter((id) => id !== "demo" || DEMO_URL !== "");

export const isPresetId = (value: unknown): value is PresetId =>
  typeof value === "string" && Object.hasOwn(PRESETS, value);
