import { PRESETS, type PresetId } from "./providers/presets";
import { ApiError, InterruptedError } from "./providers/types";

export type FailureKind =
  | "offline"
  | "mixed-content"
  | "local-network"
  | "cors"
  | "unreachable"
  | "interrupted"
  | "invalid-key"
  | "no-credit"
  | "forbidden"
  | "rate-limit"
  | "not-found"
  | "too-long"
  | "server"
  | "unknown";

/** A failure in words a user can act on. */
export interface Failure {
  kind: FailureKind;
  title: string;
  /** What to do next. */
  help: string;
  /** A command or setting to copy. */
  fix?: string;
  /** What the server said. */
  detail?: string;
  /** Seconds until it makes sense to try again. */
  retryAfter?: number;
}

export interface FailureContext {
  preset: PresetId;
  baseUrl: string;
}

/** Facts about the page and the network, separated so the rules can be tested. */
export interface NetworkFacts {
  online: boolean;
  pageOrigin: string;
  /** The server answers requests that skip the CORS check. */
  reachable: boolean;
  /** The user or a policy denied access to the local network. */
  localNetworkDenied: boolean;
}

export type NetworkScope = "loopback" | "local" | "public";

export function scopeOf(url: string): NetworkScope {
  const { hostname } = new URL(url);
  if (/^(localhost|.+\.localhost|127(\.\d+){3}|\[::1\])$/.test(hostname)) return "loopback";
  if (
    /^(10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|169\.254(\.\d+){2})$/.test(
      hostname,
    ) ||
    /^\[f[cde]/.test(hostname) ||
    hostname.endsWith(".local")
  ) {
    return "local";
  }
  return "public";
}

const originFix = (preset: PresetId, origin: string): Pick<Failure, "help" | "fix"> => {
  // Browsers call every page that is opened from disk "null".
  const fromDisk = origin === "null" || origin === "file://";
  if (preset === "ollama") {
    if (fromDisk) {
      return {
        help: "Ollama does not accept pages opened from a file. Run Own Chat on your own computer with this command instead:",
        fix: "npx own-chat",
      };
    }
    return {
      help: "Quit Ollama, then start it with this site allowed. On Mac and Windows, set OLLAMA_ORIGINS as an environment variable and reopen the app.",
      fix: `OLLAMA_ORIGINS=${origin} ollama serve`,
    };
  }
  if (preset === "lmstudio") {
    return {
      help: "In LM Studio, open the Developer tab, then Server Settings, and turn on CORS.",
    };
  }
  return {
    help: "Allow this site's address in the server's CORS settings. For vLLM, add this option when you start it:",
    fix: `--allowed-origins '["${fromDisk ? "null" : origin}"]'`,
  };
};

export function explainNetworkFailure(context: FailureContext, facts: NetworkFacts): Failure {
  const { preset, baseUrl } = context;
  const server = PRESETS[preset].name === "Custom server" ? "the server" : PRESETS[preset].name;
  const scope = scopeOf(baseUrl);
  const fromHttps = facts.pageOrigin.startsWith("https:");

  if (!facts.online && scope !== "loopback") {
    return {
      kind: "offline",
      title: "You are offline",
      help: "Check your internet connection, then try again.",
    };
  }
  if (facts.reachable) {
    return {
      kind: "cors",
      title: `${server === "the server" ? "The server" : server} is running, but it does not allow this site`,
      ...originFix(preset, facts.pageOrigin),
    };
  }
  if (fromHttps && baseUrl.startsWith("http:") && scope === "public") {
    return {
      kind: "mixed-content",
      title: "Your browser blocked an insecure address",
      help: "This site uses HTTPS, so it cannot reach a server over plain HTTP. Use an https:// address, or run Own Chat on your own computer with this command:",
      fix: "npx own-chat",
    };
  }
  if (fromHttps && scope !== "public") {
    return {
      kind: "local-network",
      title: facts.localNetworkDenied
        ? "Your browser is not allowed to reach your local network"
        : `Could not reach ${server} on your ${scope === "loopback" ? "computer" : "network"}`,
      help: facts.localNetworkDenied
        ? "Open the site settings beside the address bar, allow local network access, then try again."
        : "Check that the server is running and allow local network access if your browser asks. Some browsers block this completely. If so, run Own Chat on your own computer with this command:",
      fix: facts.localNetworkDenied ? undefined : "npx own-chat",
    };
  }
  return {
    kind: "unreachable",
    title: `Could not reach ${server}`,
    help:
      scope === "public"
        ? `Check that ${new URL(baseUrl).host} is correct and online, then try again.`
        : `Check that it is running at ${new URL(baseUrl).host}, then try again.`,
  };
}

export function explainApiError(error: ApiError, preset: PresetId): Failure {
  const detail = error.message;
  const provider = PRESETS[preset].name;

  if (error.status === 401) {
    return {
      kind: "invalid-key",
      title: "The API key is missing or was not accepted",
      help: "Open Settings, edit this connection and enter a valid key.",
      detail,
    };
  }
  if (error.status === 402) {
    return {
      kind: "no-credit",
      title: "Your account has no credit left",
      help: "Add credit with your provider, or switch to a free model.",
      detail,
    };
  }
  if (error.status === 403) {
    return {
      kind: "forbidden",
      title: "The provider refused this request",
      help: "Your key may not have access to this model, or the message was blocked. Try another model.",
      detail,
    };
  }
  if (error.status === 429) {
    return {
      kind: "rate-limit",
      title: "You have reached a rate limit",
      help: error.retryAfter
        ? `Try again in ${formatWait(error.retryAfter)}.`
        : "Wait a minute and try again, or switch models. Free models have low limits and are often busy.",
      detail,
      retryAfter: error.retryAfter,
    };
  }
  if (
    error.status === 413 ||
    /context.{0,20}(length|window)|too (long|many tokens)/i.test(detail)
  ) {
    return {
      kind: "too-long",
      title: "This chat is too long for the model",
      help: "Start a new chat, remove attachments, or choose a model with a larger context.",
      detail,
    };
  }
  if (error.status === 404) {
    return {
      kind: "not-found",
      title: "The model or address was not found",
      help:
        preset === "ollama"
          ? "Choose another model, or download this one with “ollama pull” first."
          : "Choose another model. If that does not help, check the server address in Settings.",
      detail,
    };
  }
  if (error.status >= 500) {
    return {
      kind: "server",
      title: `${provider === "Custom server" ? "The server" : provider} has a problem`,
      help: "This is not caused by your settings. Try again in a moment or switch models.",
      detail,
    };
  }
  return {
    kind: "unknown",
    title: "The request was not accepted",
    help: "Check the model and the chat controls, then try again.",
    detail,
  };
}

export function formatWait(seconds: number): string {
  const [count, unit] =
    seconds < 90
      ? [Math.ceil(seconds), "second"]
      : seconds < 90 * 60
        ? [Math.ceil(seconds / 60), "minute"]
        : [Math.ceil(seconds / 3600), "hour"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

async function isLocalNetworkDenied(): Promise<boolean> {
  // The permission has had several names, and browsers throw on the ones they do not know.
  const names = ["local-network-access", "local-network", "loopback-network"];
  const states = await Promise.all(
    names.map(async (name) => {
      try {
        const descriptor: { name: string } = { name };
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- newer than the type library
        return (await navigator.permissions.query(descriptor as PermissionDescriptor)).state;
      } catch {
        return null;
      }
    }),
  );
  return states.includes("denied");
}

/**
 * Browsers hide why a request failed. Asking again without the CORS check tells a server that
 * refuses this site from one that cannot be reached.
 */
async function isReachable(baseUrl: string): Promise<boolean> {
  try {
    await fetch(`${baseUrl}/models`, {
      mode: "no-cors",
      credentials: "omit",
      signal: AbortSignal.timeout(4000),
    });
    return true;
  } catch {
    return false;
  }
}

export async function explain(error: unknown, context: FailureContext): Promise<Failure> {
  if (error instanceof ApiError) return explainApiError(error, context.preset);
  if (error instanceof InterruptedError) {
    return {
      kind: "interrupted",
      title: "The connection dropped before the reply finished",
      help: "Any text that arrived is kept. Try again to get a complete reply.",
    };
  }
  if (error instanceof SyntaxError) {
    return {
      kind: "unknown",
      title: "This address did not answer like a chat API",
      help: "Check the server address. It usually ends in /v1.",
    };
  }
  const [reachable, localNetworkDenied] = await Promise.all([
    isReachable(context.baseUrl),
    isLocalNetworkDenied(),
  ]);
  return explainNetworkFailure(context, {
    online: navigator.onLine,
    pageOrigin: location.origin,
    reachable,
    localNetworkDenied,
  });
}
