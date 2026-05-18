import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { createDb } from "~/db/client";
import type { WorkerEnv } from "~/env";

export const createAuthConfig = (env: WorkerEnv) =>
	betterAuth({
		database: drizzleAdapter(createDb(env.DB), { provider: "sqlite" }),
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
		experimental: {
			joins: true,
		},
		advanced: {
			crossSubDomainCookies: {
				enabled: true,
			},
		},
	});
