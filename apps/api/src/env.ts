import { z } from "zod";

export const envSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;
export type WorkerEnv = Env;

export const createEnv = (rawEnv: unknown) => envSchema.parse(rawEnv);

declare global {
  var env: WorkerEnv | undefined;
}

export {};
