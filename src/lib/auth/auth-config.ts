import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

import type { AuthBindings } from "./auth-env";
import { resolveAuthBindings } from "./auth-env";

export function createAuthConfig(bindings?: AuthBindings): NextAuthConfig {
  const env = resolveAuthBindings(bindings);
  const secret = env.AUTH_SECRET;
  const clientId = env.AUTH_GOOGLE_ID ?? "";
  const clientSecret = env.AUTH_GOOGLE_SECRET ?? "";

  return {
    providers: [
      Google({
        clientId,
        clientSecret,
        // Google은 이메일 검증됨. 이전 실패 로그인으로 email만 남은 D1 row가 있으면 연동 허용.
        allowDangerousEmailAccountLinking: true,
      }),
    ],
    trustHost: true,
    secret,
    session: { strategy: "jwt" },
    callbacks: {
      jwt({ token, account, profile }) {
        if (account && profile) {
          if (typeof profile.sub === "string") token.sub = profile.sub;
          if (typeof profile.name === "string") token.name = profile.name;
          if (typeof profile.email === "string") token.email = profile.email;
          if (typeof profile.picture === "string") {
            token.picture = profile.picture;
          }
        }
        return token;
      },
      session({ session, token }) {
        if (session.user) {
          session.user.id = token.sub ?? "";
          if (typeof token.name === "string") session.user.name = token.name;
          if (typeof token.email === "string") session.user.email = token.email;
          if (typeof token.picture === "string") {
            session.user.image = token.picture;
          }
        }
        return session;
      },
    },
  };
}

/** @deprecated 호출 시점에 createAuthConfig() 사용 */
export const authConfig = createAuthConfig();