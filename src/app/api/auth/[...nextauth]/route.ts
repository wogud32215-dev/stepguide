import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NextRequest } from "next/server";

import { getAuthHandlers } from "@/lib/auth/route-handlers";

export const dynamic = "force-dynamic";

async function resolveHandlers() {
  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.DB) {
      return getAuthHandlers(env.DB);
    }
  } catch {
    // `next dev` without bindings
  }
  return getAuthHandlers();
}

export async function GET(request: NextRequest) {
  const handlers = await resolveHandlers();
  return handlers.GET(request);
}

export async function POST(request: NextRequest) {
  const handlers = await resolveHandlers();
  return handlers.POST(request);
}