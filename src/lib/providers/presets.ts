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
  /** The user can change the address. */
  editableUrl: boolean;
  adapter: ProviderAdapter;
}

export const PRESET_IDS = ["openrouter", "ollama", "lmstudio", "custom"] as const;

export type PresetId = (typeof PRESET_IDS)[number];

/** Add a provider here. The setup screen and connection settings read this list. */
export const PRESETS: Record<PresetId, ProviderPreset> = {
  openrouter: {
    name: "OpenRouter",
    summary: "Hundreds of models with one key, including free ones.",
    baseUrl: "https://openrouter.ai/api/v1",
    key: "required",
    keyUrl: "https://openrouter.ai/settings/keys",
    editableUrl: false,
    adapter: openRouter,
  },
  ollama: {
    name: "Ollama",
    summary: "Models running on your own computer.",
    baseUrl: "http://localhost:11434/v1",
    key: "none",
    editableUrl: true,
    adapter: openAICompatible,
  },
  lmstudio: {
    name: "LM Studio",
    summary: "Models loaded in the LM Studio app.",
    baseUrl: "http://localhost:1234/v1",
    key: "none",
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

export const isPresetId = (value: unknown): value is PresetId =>
  typeof value === "string" && Object.hasOwn(PRESETS, value);
