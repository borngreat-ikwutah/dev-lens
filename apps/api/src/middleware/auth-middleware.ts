import { createMiddleware } from "hono/factory";
import { createAuth } from "~/lib/auth";

export const authMiddleware = createMiddleware(async (c, next) => {
  const auth = createAuth(c.env);

  // Better Auth reads headers/cookies to extract the active session context
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json({ error: { message: "Unauthorized. Please log in." } }, 401);
  }

  // Inject the validated session details into Hono's context variable
  c.set("user", session.user);
  c.set("session", session.session);

  await next();
});
