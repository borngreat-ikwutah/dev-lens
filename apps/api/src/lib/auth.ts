import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { createDb } from "~/db/client";
import type { WorkerEnv } from "~/env";
import { createAuthConfig } from "~/lib/auth.config";

export const auth = betterAuth({
  database: drizzleAdapter({} as ReturnType<typeof createDb>, {
    provider: "sqlite",
  }),
});

export const createAuth = (env: WorkerEnv) => createAuthConfig(env);

export type AuthSession = Awaited<
  ReturnType<ReturnType<typeof createAuth>["api"]["getSession"]>
>;
export type AuthUser = NonNullable<AuthSession>["user"];
export type AuthState = {
  user: AuthUser | null;
  session: AuthSession | null;
};

export const requireSession = async (
  auth: ReturnType<typeof createAuth>,
  request: Request,
) => {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  return session ?? null;
};
