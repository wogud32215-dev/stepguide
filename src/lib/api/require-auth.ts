import { getCloudflareContext } from "@opennextjs/cloudflare";

import { getSession } from "@/lib/auth";
import type { AuthBindings } from "@/lib/auth/auth-env";
import { authBindingsFromCloudflareEnv } from "@/lib/auth/auth-env";
import { resolveD1UserId } from "@/lib/auth/resolve-d1-user-id";

export type TutorialCloudEnv = {
  db: D1Database;
  media: R2Bucket;
  auth: AuthBindings;
  userId: string;
};

function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

function serviceUnavailable(message: string) {
  return Response.json({ error: message }, { status: 503 });
}

/** 로그인 세션 + D1 users.id; 실패 시 Response 반환. */
export async function requireTutorialCloudEnv(): Promise<
  TutorialCloudEnv | Response
> {
  const session = await getSession();
  const sessionUserId = session?.user?.id?.trim();
  if (!sessionUserId) return unauthorized();

  let env: CloudflareEnv;
  try {
    const ctx = await getCloudflareContext({ async: true });
    env = ctx.env;
  } catch {
    return serviceUnavailable("Cloudflare bindings unavailable");
  }

  if (!env.DB || !env.MEDIA) {
    return serviceUnavailable("DB or MEDIA binding missing");
  }

  const userId = await resolveD1UserId(env.DB, sessionUserId);
  if (!userId) return unauthorized();

  return {
    db: env.DB,
    media: env.MEDIA,
    auth: authBindingsFromCloudflareEnv(env),
    userId,
  };
}