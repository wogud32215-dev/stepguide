import NextAuth from "next-auth";
import { getCloudflareContext } from "@opennextjs/cloudflare";

import type { AuthBindings } from "./auth-env";
import {
  authBindingsFromCloudflareEnv,
  authBindingsFromEnv,
} from "./auth-env";
import { createAuthConfig } from "./auth-config";

async function loadBindings(): Promise<AuthBindings> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return authBindingsFromCloudflareEnv(env);
  } catch {
    return authBindingsFromEnv(process.env);
  }
}

/** Server Components / route에서 세션 조회 */
export async function auth(
  ...args: Parameters<ReturnType<typeof NextAuth>["auth"]>
) {
  const bindings = await loadBindings();
  const { auth: authHandler } = NextAuth(createAuthConfig(bindings));
  return authHandler(...args);
}