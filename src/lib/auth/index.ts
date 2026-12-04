import NextAuth from "next-auth";

import { authConfig } from "./auth-config";

/** Session read / signIn helpers (JWT, no D1 required per request). */
export const { auth, signIn, signOut } = NextAuth(authConfig);