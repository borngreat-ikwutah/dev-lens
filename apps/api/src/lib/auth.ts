import { betterAuth } from "better-auth";
import type { Env } from "~/env";

export const createAuth = (env: Env) =>
  betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    emailAndPassword: {
      enabled: true,
    },
    socialProviders: {
      github: {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
      },
    },
    advanced: {
      crossSubDomainCookies: {
        enabled: true,
      },
    },
  });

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
