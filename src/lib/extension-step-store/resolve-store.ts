import { getCloudflareContext } from "@opennextjs/cloudflare";

import { getExtensionStepStore } from "./index";
import type { ExtensionStepStore } from "./types";

export async function resolveExtensionStepStore(): Promise<ExtensionStepStore> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const kv = env.EXTENSION_RELAY;
    if (kv) return getExtensionStepStore(kv);
  } catch {
    // `next dev` without OpenNext Cloudflare init → in-memory relay
  }
  return getExtensionStepStore();
}