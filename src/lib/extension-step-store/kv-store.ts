import { appendStepToList, listStepsAfter } from "./logic";
import type {
  ExtensionRelayKv,
  ExtensionStepPayload,
  ExtensionStepStore,
} from "./types";

export const RELAY_KEY_PREFIX = "relay:";
export const RELAY_TTL_SECONDS = 86_400;

function relayKey(sessionId: string): string {
  return `${RELAY_KEY_PREFIX}${sessionId}`;
}

function parseList(raw: string | null): ExtensionStepPayload[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data as ExtensionStepPayload[];
  } catch {
    return [];
  }
}

export function createKvExtensionStepStore(kv: ExtensionRelayKv): ExtensionStepStore {
  return {
    async appendExtensionStep(sessionId, step) {
      const key = relayKey(sessionId);
      const list = parseList(await kv.get(key));
      const { list: next, entry, deduped } = appendStepToList(list, step);
      await kv.put(key, JSON.stringify(next), {
        expirationTtl: RELAY_TTL_SECONDS,
      });
      return { entry, deduped };
    },

    async listExtensionSteps(sessionId, after) {
      const list = parseList(await kv.get(relayKey(sessionId)));
      return listStepsAfter(list, after);
    },
  };
}