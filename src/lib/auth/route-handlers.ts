import { D1Adapter, up } from "@auth/d1-adapter";
import NextAuth from "next-auth";

import type { AuthBindings } from "./auth-env";
import { createAuthConfig } from "./auth-config";

type AuthD1 = CloudflareEnv["DB"];

let migratedDb: AuthD1 | null = null;

async function ensureAuthTables(db: AuthD1) {
  if (migratedDb === db) return;
  try {
    await up(db);
    migratedDb = db;
  } catch (err) {
    console.warn("[stepguide] auth D1 up()", err);
  }
}

export async function getAuthHandlers(bindings?: AuthBindings, db?: AuthD1) {
  const config = createAuthConfig(bindings);
  if (!config.secret) {
    console.error(
      "[stepguide] AUTH_SECRET missing — set Cloudflare Secret and redeploy",
    );
  }

  if (db) {
    await ensureAuthTables(db);
    return NextAuth({
      ...config,
      adapter: D1Adapter(db),
    }).handlers;
  }
  return NextAuth(config).handlers;
}