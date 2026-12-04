import { createKvExtensionStepStore } from "./kv-store";
import { memoryExtensionStepStore } from "./memory-store";
import type { ExtensionRelayKv, ExtensionStepStore } from "./types";

export type { ExtensionStepPayload, ExtensionStepStore } from "./types";
export { RELAY_KEY_PREFIX, RELAY_TTL_SECONDS } from "./kv-store";

export function getExtensionStepStore(kv?: ExtensionRelayKv): ExtensionStepStore {
  if (kv) return createKvExtensionStepStore(kv);
  return memoryExtensionStepStore;
}