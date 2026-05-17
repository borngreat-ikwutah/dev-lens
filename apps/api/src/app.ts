import { Hono } from "hono";
import { createAuth } from "~/lib/auth";
import { createEnv } from "~/env";

const app = new Hono();

export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext) {
    const runtimeEnv = createEnv(env);
    globalThis.env = runtimeEnv;

    const auth = createAuth(runtimeEnv);

    if (new URL(request.url).pathname.startsWith("/api/auth")) {
      return auth.handler(request);
    }

    return app.fetch(request, env, ctx);
  },
};
