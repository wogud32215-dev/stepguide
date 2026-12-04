import { D1Adapter, up } from "@auth/d1-adapter";
import NextAuth from "next-auth";
import type { D1Database } from "@cloudflare/workers-types";

import { authConfig } from "./auth-config";

let migratedDb: D1Database | null = null;

async function ensureAuthTables(db: D1Database) {
  if (migratedDb === db) return;
  try {
    await up(db);
    migratedDb = db;
  } catch (err) {
    console.warn("[stepguide] auth D1 up()", err);
  }
}

export async function getAuthHandlers(db?: D1Database) {
  if (db) {
    await ensureAuthTables(db);
    return NextAuth({
      ...authConfig,
      adapter: D1Adapter(db),
    }).handlers;
  }
  return NextAuth(authConfig).handlers;
}