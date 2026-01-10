import { sign, verify } from "hono/jwt";
import type { JWTPayload } from "hono/utils/jwt/types";
import {
  blacklistAccessToken,
  isAccessTokenBlacklisted,
  storeRefreshToken,
  validateRefreshToken,
  revokeRefreshToken,
  revokeAllUserSessions
} from "./redis";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const ACCESS_TOKEN_EXPIRES_IN = parseInt(process.env.JWT_ACCESS_EXPIRES_IN || "900"); // 15 minutes
const REFRESH_TOKEN_EXPIRES_IN = parseInt(process.env.JWT_REFRESH_EXPIRES_IN || "604800"); // 7 days

export interface TokenPayload extends JWTPayload {
  userId: string;
  email: string;
  username: string;
  role: "user" | "admin";
  jti: string;
  type: "access" | "refresh";
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}

// Generate unique token ID
function generateJti(): string {
  return crypto.randomUUID();
}

// Generate access token
export async function generateAccessToken(
  payload: Pick<TokenPayload, "userId" | "email" | "username" | "role">
): Promise<{ token: string; expiresIn: number; jti: string }> {
  const now = Math.floor(Date.now() / 1000);
  const jti = generateJti();

  const token = await sign(
    {
      ...payload,
      jti,
      type: "access",
      iat: now,
      exp: now + ACCESS_TOKEN_EXPIRES_IN,
    },
    JWT_SECRET
  );

  return { token, expiresIn: ACCESS_TOKEN_EXPIRES_IN, jti };
}

// Generate refresh token
export async function generateRefreshToken(
  payload: Pick<TokenPayload, "userId" | "email" | "username" | "role">
): Promise<{ token: string; expiresIn: number; jti: string }> {
  const now = Math.floor(Date.now() / 1000);
  const jti = generateJti();

  const token = await sign(
    {
      ...payload,
      jti,
      type: "refresh",
      iat: now,
      exp: now + REFRESH_TOKEN_EXPIRES_IN,
    },
    JWT_SECRET
  );

  // Store refresh token in Redis
  await storeRefreshToken(payload.userId, jti, REFRESH_TOKEN_EXPIRES_IN);

  return { token, expiresIn: REFRESH_TOKEN_EXPIRES_IN, jti };
}

// Generate both tokens
export async function generateTokenPair(
  payload: Pick<TokenPayload, "userId" | "email" | "username" | "role">
): Promise<TokenPair> {
  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken(payload),
    generateRefreshToken(payload),
  ]);

  return {
    accessToken: accessToken.token,
    refreshToken: refreshToken.token,
    accessTokenExpiresIn: accessToken.expiresIn,
    refreshTokenExpiresIn: refreshToken.expiresIn,
  };
}

// Verify token
export async function verifyToken(token: string): Promise<TokenPayload> {
  const payload = (await verify(token, JWT_SECRET)) as TokenPayload;

  // Check if access token is blacklisted
  if (payload.type === "access" && payload.jti) {
    const isBlacklisted = await isAccessTokenBlacklisted(payload.jti);
    if (isBlacklisted) {
      throw new Error("Token has been revoked");
    }
  }

  return payload;
}

// Verify refresh token
export async function verifyRefreshToken(token: string): Promise<TokenPayload> {
  const payload = (await verify(token, JWT_SECRET)) as TokenPayload;

  if (payload.type !== "refresh") {
    throw new Error("Invalid token type");
  }

  // Validate refresh token exists in Redis
  const userId = await validateRefreshToken(payload.jti);
  if (!userId) {
    throw new Error("Refresh token has been revoked");
  }

  return payload;
}

// Invalidate tokens (logout)
export async function invalidateTokens(
  accessToken: string,
  refreshTokenJti: string,
  userId: string
): Promise<void> {
  try {
    const accessPayload = (await verify(accessToken, JWT_SECRET)) as TokenPayload;

    // Calculate remaining TTL for access token
    const now = Math.floor(Date.now() / 1000);
    const remainingTtl = (accessPayload.exp as number) - now;

    if (remainingTtl > 0) {
      await blacklistAccessToken(accessPayload.jti, remainingTtl);
    }
  } catch {
    // Access token might be expired, that's fine
  }

  // Revoke refresh token
  await revokeRefreshToken(userId, refreshTokenJti);
}

// Invalidate all sessions
export async function invalidateAllSessions(userId: string): Promise<void> {
  await revokeAllUserSessions(userId);
}

// Refresh tokens
export async function refreshTokens(refreshToken: string): Promise<TokenPair> {
  const payload = await verifyRefreshToken(refreshToken);

  // Revoke old refresh token
  await revokeRefreshToken(payload.userId, payload.jti);

  // Generate new token pair
  return generateTokenPair({
    userId: payload.userId,
    email: payload.email,
    username: payload.username,
    role: payload.role,
  });
}

export { JWT_SECRET, ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN };
