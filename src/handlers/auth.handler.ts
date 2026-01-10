import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { z } from "@hono/zod-openapi";
import { RegisterSchema, LoginSchema } from "../schemas";
import {
  registerUser,
  loginUser,
  getUserById,
  logoutUser,
  logoutAllDevices,
  refreshUserTokens
} from "../services/auth.service";
import { getUser } from "../middleware/auth";
import { verifyRefreshToken } from "../lib/jwt";
import {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  internalError
} from "../lib/response";

const REFRESH_TOKEN_COOKIE = "refresh_token";
const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Set refresh token cookie
function setRefreshTokenCookie(c: Context, token: string, maxAge: number) {
  setCookie(c, REFRESH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "Strict",
    path: "/",
    maxAge,
  });
}

// Register handler
export async function register(c: Context) {
  try {
    const body = await c.req.json() as z.infer<typeof RegisterSchema>;
    const result = await registerUser(body);

    // Set refresh token in httpOnly cookie
    setRefreshTokenCookie(c, result.tokens.refreshToken, result.tokens.refreshTokenExpiresIn);

    return created(c, {
      user: result.user,
      accessToken: result.tokens.accessToken,
      accessTokenExpiresIn: result.tokens.accessTokenExpiresIn,
      refreshTokenExpiresIn: result.tokens.refreshTokenExpiresIn,
    }, "Registration successful");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Registration failed";

    if (message.includes("already")) {
      return badRequest(c, message);
    }

    throw error;
  }
}

// Login handler
export async function login(c: Context) {
  try {
    const body = await c.req.json() as z.infer<typeof LoginSchema>;
    const result = await loginUser(body);

    // Set refresh token in httpOnly cookie
    setRefreshTokenCookie(c, result.tokens.refreshToken, result.tokens.refreshTokenExpiresIn);

    return ok(c, {
      user: result.user,
      accessToken: result.tokens.accessToken,
      accessTokenExpiresIn: result.tokens.accessTokenExpiresIn,
      refreshTokenExpiresIn: result.tokens.refreshTokenExpiresIn,
    }, "Login successful");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed";

    if (message.includes("Invalid")) {
      return unauthorized(c, message);
    }

    if (message.includes("deactivated")) {
      return forbidden(c, message);
    }

    throw error;
  }
}

// Get me handler
export async function getMe(c: Context) {
  const payload = getUser(c);

  if (!payload) {
    return unauthorized(c);
  }

  const user = await getUserById(payload.userId);

  if (!user) {
    return notFound(c, "User not found");
  }

  return ok(c, user);
}

// Refresh token handler
export async function refresh(c: Context) {
  try {
    const refreshToken = getCookie(c, REFRESH_TOKEN_COOKIE);

    if (!refreshToken) {
      return unauthorized(c, "Refresh token not found");
    }

    const tokens = await refreshUserTokens(refreshToken);

    // Set new refresh token in httpOnly cookie
    setRefreshTokenCookie(c, tokens.refreshToken, tokens.refreshTokenExpiresIn);

    return ok(c, {
      accessToken: tokens.accessToken,
      accessTokenExpiresIn: tokens.accessTokenExpiresIn,
      refreshTokenExpiresIn: tokens.refreshTokenExpiresIn,
    }, "Token refreshed successfully");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Token refresh failed";

    // Clear invalid refresh token cookie
    deleteCookie(c, REFRESH_TOKEN_COOKIE);

    return unauthorized(c, message);
  }
}

// Logout handler
export async function logout(c: Context) {
  try {
    const payload = getUser(c);
    const refreshToken = getCookie(c, REFRESH_TOKEN_COOKIE);
    const authHeader = c.req.header("Authorization");
    const accessToken = authHeader?.replace("Bearer ", "") || "";

    if (payload && refreshToken) {
      // Verify refresh token to get jti
      try {
        const refreshPayload = await verifyRefreshToken(refreshToken);
        await logoutUser(accessToken, refreshPayload.jti, payload.userId);
      } catch {
        // Refresh token might be invalid, just clear cookies
      }
    }

    // Clear refresh token cookie
    deleteCookie(c, REFRESH_TOKEN_COOKIE);

    return ok(c, undefined, "Logged out successfully");
  } catch (error) {
    // Clear cookie even if error
    deleteCookie(c, REFRESH_TOKEN_COOKIE);

    return ok(c, undefined, "Logged out successfully");
  }
}

// Logout from all devices handler
export async function logoutAll(c: Context) {
  try {
    const payload = getUser(c);

    if (!payload) {
      return unauthorized(c);
    }

    await logoutAllDevices(payload.userId);

    // Clear refresh token cookie
    deleteCookie(c, REFRESH_TOKEN_COOKIE);

    return ok(c, undefined, "Logged out from all devices successfully");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Logout failed";
    return internalError(c, message);
  }
}
