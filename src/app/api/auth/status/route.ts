import { getCloudflareContext } from "@opennextjs/cloudflare";

import type { AuthBindings } from "@/lib/auth/auth-env";
import {
  authBindingsFromCloudflareEnv,
  readAuthEnvString,
} from "@/lib/auth/auth-env";

export const dynamic = "force-dynamic";

/** 값은 노출하지 않고, Secret/바인딩이 Worker에 붙었는지만 확인. */
export async function GET() {
  let worker: AuthBindings = {};
  let hasDb = false;
  try {
    const { env } = await getCloudflareContext({ async: true });
    worker = authBindingsFromCloudflareEnv(env);
    hasDb = Boolean(env.DB);
  } catch {
    worker = {};
  }

  const process = {
    AUTH_SECRET: Boolean(readAuthEnvString("AUTH_SECRET")),
    AUTH_GOOGLE_ID: Boolean(readAuthEnvString("AUTH_GOOGLE_ID")),
    AUTH_GOOGLE_SECRET: Boolean(readAuthEnvString("AUTH_GOOGLE_SECRET")),
    AUTH_URL: Boolean(readAuthEnvString("AUTH_URL")),
  };

  return Response.json({
    ok: Boolean(
      (worker.AUTH_SECRET || process.AUTH_SECRET) &&
        (worker.AUTH_GOOGLE_ID || process.AUTH_GOOGLE_ID) &&
        (worker.AUTH_GOOGLE_SECRET || process.AUTH_GOOGLE_SECRET),
    ),
    workerEnv: {
      AUTH_SECRET: Boolean(worker.AUTH_SECRET),
      AUTH_GOOGLE_ID: Boolean(worker.AUTH_GOOGLE_ID),
      AUTH_GOOGLE_SECRET: Boolean(worker.AUTH_GOOGLE_SECRET),
      AUTH_URL: Boolean(worker.AUTH_URL),
      DB: hasDb,
    },
    processEnv: process,
    hint: "모두 false면 Cloudflare Settings → Variables and Secrets (Production) + 재배포, 또는 wrangler secret put",
  });
}