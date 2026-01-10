import { createMiddleware } from "hono/factory";
import { jwt } from "hono/jwt";
import { JWT_SECRET, type TokenPayload } from "../lib/jwt";
import { forbidden, unauthorized } from "../lib/response";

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

// Role based middleware
export const requireRole = (role: "admin" | "user") => createMiddleware(async (c, next) => {
  const payload = getUser(c);

  if (!payload) {
    return unauthorized(c);
  }

  if (payload.role !== role && payload.role !== "admin") {
    // Admin can access everything usually, or strictly check? 
    // Let's allow admin to access 'user' routes if we assume hierarchy.
    // But for now, if I require 'user', admin is also a user.
    // If I require 'admin', only admin.
    return forbidden(c, "Insufficient permissions");
  }

  await next();
});
