import { eq } from "drizzle-orm";
import { db } from "../db";
import { users, type User, type NewUser } from "../db/schema";
import { hashPassword, verifyPassword } from "../lib/password";
import {
  generateTokenPair,
  refreshTokens as refreshTokensPair,
  invalidateTokens,
  invalidateAllSessions,
  type TokenPair
} from "../lib/jwt";

export interface RegisterInput {
  email: string;
  username: string;
  password: string;
  fullName?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Omit<User, "password">;
  tokens: TokenPair;
}

// Register user
export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const { email, username, password, fullName } = input;

  // Check if email already exists
  const existingEmail = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existingEmail) {
    throw new Error("Email already registered");
  }

  // Check if username already exists
  const existingUsername = await db.query.users.findFirst({
    where: eq(users.username, username),
  });

  if (existingUsername) {
    throw new Error("Username already taken");
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user
  const result = await db
    .insert(users)
    .values({
      email,
      username,
      password: hashedPassword,
      fullName,
      role: "user", // Explicitly enforce user role, ignoring any input
    })
    .returning();

  const newUser = result[0]!;

  // Generate tokens
  const tokens = await generateTokenPair({
    userId: newUser.id,
    email: newUser.email,
    username: newUser.username,
    role: newUser.role,
  });

  // Return user without password
  const { password: _, ...userWithoutPassword } = newUser;

  return {
    user: userWithoutPassword,
    tokens,
  };
}

// Login user
export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const { email, password } = input;

  // Find user by email
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  // Check if user is active
  if (!user.isActive) {
    throw new Error("Account is deactivated");
  }

  // Verify password
  const isValidPassword = await verifyPassword(password, user.password);

  if (!isValidPassword) {
    throw new Error("Invalid email or password");
  }

  // Generate tokens
  const tokens = await generateTokenPair({
    userId: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  });

  // Return user without password
  const { password: _, ...userWithoutPassword } = user;

  return {
    user: userWithoutPassword,
    tokens,
  };
}

// Refresh tokens
export async function refreshUserTokens(refreshToken: string): Promise<TokenPair> {
  return await refreshTokensPair(refreshToken);
}

// Logout user
export async function logoutUser(
  accessToken: string,
  refreshTokenJti: string,
  userId: string
): Promise<void> {
  await invalidateTokens(accessToken, refreshTokenJti, userId);
}

// Logout from all devices
export async function logoutAllDevices(userId: string): Promise<void> {
  await invalidateAllSessions(userId);
}

// Get user by ID
export async function getUserById(userId: string): Promise<Omit<User, "password"> | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    return null;
  }

  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

// Get user by email
export async function getUserByEmail(email: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  return user ?? null;
}

// Get user by username
export async function getUserByUsername(username: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  return user ?? null;
}
