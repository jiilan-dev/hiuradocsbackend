import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import {
  RegisterSchema,
  LoginSchema,
  AuthResponseSchema,
  UserResponseSchema,
  ErrorResponseSchema,
  TokenRefreshResponseSchema,
  SuccessResponseSchema,
} from "../schemas";
import { register, login, getMe, refresh, logout, logoutAll } from "../handlers/auth.handler";
import { authMiddleware, optionalAuth } from "../middleware/auth";

const auth = new OpenAPIHono();

// Register route
const registerRoute = createRoute({
  method: "post",
  path: "/register",
  tags: ["Auth"],
  summary: "Register a new user",
  description: "Create a new user account with email, username, and password",
  request: {
    body: {
      content: {
        "application/json": {
          schema: RegisterSchema,
        },
      },
    },
  },
  responses: {
    201: {
      content: {
        "application/json": {
          schema: AuthResponseSchema,
        },
      },
      description: "User registered successfully",
    },
    400: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "Validation error or user already exists",
    },
  },
});

// Login route
const loginRoute = createRoute({
  method: "post",
  path: "/login",
  tags: ["Auth"],
  summary: "Login user",
  description: "Authenticate user with email and password",
  request: {
    body: {
      content: {
        "application/json": {
          schema: LoginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        "application/json": {
          schema: AuthResponseSchema,
        },
      },
      description: "Login successful",
    },
    401: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "Invalid credentials",
    },
    403: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "Account deactivated",
    },
  },
});

// Get me route
const getMeRoute = createRoute({
  method: "get",
  path: "/me",
  tags: ["Auth"],
  summary: "Get current user",
  description: "Get the currently authenticated user's profile",
  security: [{ Bearer: [] }],
  responses: {
    200: {
      content: {
        "application/json": {
          schema: UserResponseSchema,
        },
      },
      description: "User profile retrieved successfully",
    },
    401: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "Unauthorized - Invalid or missing token",
    },
    404: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "User not found",
    },
  },
});

// Refresh token route
const refreshRoute = createRoute({
  method: "post",
  path: "/refresh",
  tags: ["Auth"],
  summary: "Refresh access token",
  description: "Get a new access token using the refresh token stored in httpOnly cookie",
  responses: {
    200: {
      content: {
        "application/json": {
          schema: TokenRefreshResponseSchema,
        },
      },
      description: "Token refreshed successfully",
    },
    401: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "Invalid or expired refresh token",
    },
  },
});

// Logout route
const logoutRoute = createRoute({
  method: "post",
  path: "/logout",
  tags: ["Auth"],
  summary: "Logout user",
  description: "Invalidate current access token and refresh token",
  security: [{ Bearer: [] }],
  responses: {
    200: {
      content: {
        "application/json": {
          schema: SuccessResponseSchema,
        },
      },
      description: "Logged out successfully",
    },
  },
});

// Logout all devices route
const logoutAllRoute = createRoute({
  method: "post",
  path: "/logout-all",
  tags: ["Auth"],
  summary: "Logout from all devices",
  description: "Invalidate all refresh tokens for the current user",
  security: [{ Bearer: [] }],
  responses: {
    200: {
      content: {
        "application/json": {
          schema: SuccessResponseSchema,
        },
      },
      description: "Logged out from all devices successfully",
    },
    401: {
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
      description: "Unauthorized",
    },
  },
});

// Register handlers
auth.openapi(registerRoute, register as any);
auth.openapi(loginRoute, login as any);
auth.openapi(refreshRoute, refresh as any);

auth.use("/me", authMiddleware);
auth.openapi(getMeRoute, getMe as any);

auth.use("/logout", optionalAuth);
auth.openapi(logoutRoute, logout as any);

auth.use("/logout-all", authMiddleware);
auth.openapi(logoutAllRoute, logoutAll as any);

export default auth;
