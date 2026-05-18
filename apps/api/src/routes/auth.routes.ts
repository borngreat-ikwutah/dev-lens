import { Hono } from "hono";
import { createAuth } from "~/lib/auth";
import type { WorkerEnv } from "~/env";

export const authRoutes = new Hono<{ Bindings: WorkerEnv }>();

authRoutes.on(["GET", "POST"], "/api/auth/*", (c) => {
  const auth = createAuth(c.env);
  return auth.handler(c.req.raw);
});
