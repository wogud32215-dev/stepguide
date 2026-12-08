import { D1Adapter } from "@auth/d1-adapter";
import NextAuth from "next-auth";

import type { AuthBindings } from "./auth-env";
import { createAuthConfig } from "./auth-config";

type AuthD1 = CloudflareEnv["DB"];

let migratedDb: AuthD1 | null = null;

async function ensureAuthTables(db: AuthD1) {
  if (migratedDb === db) return;
  // 스키마는 migrations/0002_d1_adapter_schema.sql 로 맞춤. up()은 구형 IF NOT EXISTS라 기존 테이블을 고치지 못함.
  migratedDb = db;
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