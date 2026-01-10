import { z } from "@hono/zod-openapi";

// User schema (for responses)
export const UserSchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().email(),
    username: z.string(),
    fullName: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    role: z.enum(["user", "admin"]).default("user"),
    isActive: z.boolean(),
    isVerified: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi("User");

// Auth schemas
export const RegisterSchema = z
  .object({
    email: z.string().email().openapi({ example: "user@example.com" }),
    username: z
      .string()
      .min(3)
      .max(100)
      .regex(/^[a-zA-Z0-9_]+$/)
      .openapi({ example: "john_doe" }),
    password: z.string().min(8).openapi({ example: "password123" }),
    fullName: z.string().optional().openapi({ example: "John Doe" }),
    // role: z.enum(["user", "admin"]).optional().default("user"), // Optional: Allow setting role on register? Maybe for seed only. keeping commented for now to enforce default user.
  })
  .openapi("RegisterInput");

export const LoginSchema = z
  .object({
    email: z.string().email().openapi({ example: "user@example.com" }),
    password: z.string().min(1).openapi({ example: "password123" }),
  })
  .openapi("LoginInput");

// Response schemas
export const AuthResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string(),
    data: z.object({
      user: UserSchema.omit({ isActive: true, updatedAt: true }),
      accessToken: z.string().openapi({
        description: "JWT access token",
        example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
      }),
      accessTokenExpiresIn: z.number().openapi({
        description: "Access token expiration time in seconds",
        example: 900
      }),
      refreshTokenExpiresIn: z.number().openapi({
        description: "Refresh token expiration time in seconds (stored in httpOnly cookie)",
        example: 604800
      }),
    }),
  })
  .openapi("AuthResponse");

export const TokenRefreshResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string(),
    data: z.object({
      accessToken: z.string().openapi({
        description: "New JWT access token",
        example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
      }),
      accessTokenExpiresIn: z.number().openapi({
        description: "Access token expiration time in seconds",
        example: 900
      }),
      refreshTokenExpiresIn: z.number().openapi({
        description: "New refresh token expiration time in seconds",
        example: 604800
      }),
    }),
  })
  .openapi("TokenRefreshResponse");

export const UserResponseSchema = z
  .object({
    success: z.boolean(),
    data: UserSchema,
  })
  .openapi("UserResponse");

export const ErrorResponseSchema = z
  .object({
    success: z.boolean().default(false),
    message: z.string(),
  })
  .openapi("ErrorResponse");

export const SuccessResponseSchema = z
  .object({
    success: z.boolean().default(true),
    message: z.string(),
  })
  .openapi("SuccessResponse");

export const HealthResponseSchema = z
  .object({
    success: z.boolean(),
    status: z.string(),
    timestamp: z.string().datetime(),
  })
  .openapi("HealthResponse");

export const WelcomeResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string(),
    version: z.string(),
  })
  .openapi("WelcomeResponse");
