import { createMiddleware } from "hono/factory";
import { jwt } from "hono/jwt";
import { JWT_SECRET, type TokenPayload } from "../lib/jwt";

export const authMiddleware = jwt({
  secret: JWT_SECRET,
});

export const optionalAuth = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const token = authHeader.slice(7);
      const { verify } = await import("hono/jwt");
      const payload = await verify(token, JWT_SECRET);
      c.set("jwtPayload", payload);
    } catch {
      // Token invalid, continue without auth
    }
  }
  
  await next();
});

// Helper to get user from context
export function getUser(c: any): TokenPayload | null {
  try {
    return c.get("jwtPayload") as TokenPayload;
  } catch {
    return null;
  }
}
