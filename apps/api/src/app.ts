import { Hono } from "hono";
import { createEnv, type WorkerEnv } from "~/env";
import { authRoutes } from "~/routes/auth.routes";
import { dbRoutes } from "~/routes/db.routes";

const app = new Hono<{ Bindings: WorkerEnv }>();
app.route("/", authRoutes);
app.route("/", dbRoutes);

type App = typeof app;

globalThis.app = app;

declare global {
  var app: App;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
    const runtimeEnv = createEnv(env);
    globalThis.env = runtimeEnv;

    return app.fetch(request, runtimeEnv, ctx);
  },
};
