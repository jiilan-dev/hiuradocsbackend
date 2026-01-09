import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(redisUrl);

redis.on("connect", () => {
  console.log("✅ Redis connected");
});

redis.on("error", (err) => {
  console.error("❌ Redis error:", err.message);
});

// Token blacklist keys
const ACCESS_TOKEN_BLACKLIST_PREFIX = "blacklist:access:";
const REFRESH_TOKEN_PREFIX = "refresh:";
const USER_SESSIONS_PREFIX = "sessions:";

// Blacklist access token
export async function blacklistAccessToken(jti: string, expiresIn: number): Promise<void> {
  await redis.setex(`${ACCESS_TOKEN_BLACKLIST_PREFIX}${jti}`, expiresIn, "1");
}

// Check if access token is blacklisted
export async function isAccessTokenBlacklisted(jti: string): Promise<boolean> {
  const result = await redis.get(`${ACCESS_TOKEN_BLACKLIST_PREFIX}${jti}`);
  return result !== null;
}

// Store refresh token
export async function storeRefreshToken(
  userId: string,
  jti: string,
  expiresIn: number
): Promise<void> {
  const key = `${REFRESH_TOKEN_PREFIX}${jti}`;
  await redis.setex(key, expiresIn, userId);
  
  // Add to user's sessions set
  await redis.sadd(`${USER_SESSIONS_PREFIX}${userId}`, jti);
}

// Validate refresh token
export async function validateRefreshToken(jti: string): Promise<string | null> {
  return await redis.get(`${REFRESH_TOKEN_PREFIX}${jti}`);
}

// Revoke refresh token
export async function revokeRefreshToken(userId: string, jti: string): Promise<void> {
  await redis.del(`${REFRESH_TOKEN_PREFIX}${jti}`);
  await redis.srem(`${USER_SESSIONS_PREFIX}${userId}`, jti);
}

// Revoke all user sessions (logout from all devices)
export async function revokeAllUserSessions(userId: string): Promise<void> {
  const sessions = await redis.smembers(`${USER_SESSIONS_PREFIX}${userId}`);
  
  if (sessions.length > 0) {
    const pipeline = redis.pipeline();
    
    for (const jti of sessions) {
      pipeline.del(`${REFRESH_TOKEN_PREFIX}${jti}`);
    }
    
    pipeline.del(`${USER_SESSIONS_PREFIX}${userId}`);
    await pipeline.exec();
  }
}

export default redis;
