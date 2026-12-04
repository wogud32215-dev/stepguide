/** Next build가 `process.env.AUTH_*` 를 정적으로 치환하지 않도록 동적 접근. */
export function readAuthEnvString(key: string): string | undefined {
  const v = process.env[key];
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

export type AuthBindings = {
  AUTH_SECRET?: string;
  AUTH_GOOGLE_ID?: string;
  AUTH_GOOGLE_SECRET?: string;
  AUTH_URL?: string;
};

export function authBindingsFromCloudflareEnv(env: CloudflareEnv): AuthBindings {
  return authBindingsFromEnv({
    AUTH_SECRET: env.AUTH_SECRET,
    AUTH_GOOGLE_ID: env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: env.AUTH_GOOGLE_SECRET,
    AUTH_URL: env.AUTH_URL,
  });
}

export function authBindingsFromEnv(
  source: AuthBindings | NodeJS.ProcessEnv | undefined,
): AuthBindings {
  if (!source) return {};
  const record = source as Record<string, string | undefined>;
  const get = (k: keyof AuthBindings) => {
    const v = record[k];
    return typeof v === "string" && v.length > 0 ? v : undefined;
  };
  return {
    AUTH_SECRET: get("AUTH_SECRET"),
    AUTH_GOOGLE_ID: get("AUTH_GOOGLE_ID"),
    AUTH_GOOGLE_SECRET: get("AUTH_GOOGLE_SECRET"),
    AUTH_URL: get("AUTH_URL"),
  };
}

export function resolveAuthBindings(
  workerEnv?: AuthBindings,
): AuthBindings {
  const fromWorker = authBindingsFromEnv(workerEnv);
  return {
    AUTH_SECRET:
      fromWorker.AUTH_SECRET ?? readAuthEnvString("AUTH_SECRET"),
    AUTH_GOOGLE_ID:
      fromWorker.AUTH_GOOGLE_ID ?? readAuthEnvString("AUTH_GOOGLE_ID"),
    AUTH_GOOGLE_SECRET:
      fromWorker.AUTH_GOOGLE_SECRET ??
      readAuthEnvString("AUTH_GOOGLE_SECRET"),
    AUTH_URL: fromWorker.AUTH_URL ?? readAuthEnvString("AUTH_URL"),
  };
}