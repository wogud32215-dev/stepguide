import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NextRequest } from "next/server";

import type { AuthBindings } from "@/lib/auth/auth-env";
import {
  authBindingsFromCloudflareEnv,
  authBindingsFromEnv,
} from "@/lib/auth/auth-env";
import { getAuthHandlers } from "@/lib/auth/route-handlers";

export const dynamic = "force-dynamic";

async function resolveAuthContext(): Promise<{
  bindings: AuthBindings;
  db?: CloudflareEnv["DB"];
}> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const bindings = authBindingsFromCloudflareEnv(env);
    return { bindings, db: env.DB };
  } catch {
    return { bindings: authBindingsFromEnv(process.env) };
  }
}

export async function GET(request: NextRequest) {
  const { bindings, db } = await resolveAuthContext();
  const handlers = await getAuthHandlers(bindings, db);
  return handlers.GET(request);
}

export async function POST(request: NextRequest) {
  const { bindings, db } = await resolveAuthContext();
  const handlers = await getAuthHandlers(bindings, db);
  return handlers.POST(request);
}