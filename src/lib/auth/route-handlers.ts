import { D1Adapter, up } from "@auth/d1-adapter";
import NextAuth from "next-auth";

import { authConfig } from "./auth-config";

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

export async function getAuthHandlers(db?: AuthD1) {
  if (db) {
    await ensureAuthTables(db);
    return NextAuth({
      ...authConfig,
      adapter: D1Adapter(db),
    }).handlers;
  }
  return NextAuth(authConfig).handlers;
}