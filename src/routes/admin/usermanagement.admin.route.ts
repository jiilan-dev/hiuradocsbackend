import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import { z } from "@hono/zod-openapi";
import { CreateUserSchema, UserListResponseSchema, UpdateUserRoleSchema, UserFilterSchema } from "../../schemas/admin.schema";
import { UserResponseSchema, ErrorResponseSchema, SuccessResponseSchema } from "../../schemas";
import { create, list, remove, updateRole, get } from "../../handlers/admin/usermanagement.admin.handler";
import { requireRole } from "../../middleware/auth";

const adminUserRoute = new OpenAPIHono();

// Apply admin role check to all routes in this instance
adminUserRoute.use("*", requireRole("admin"));

// Create User Route
const createUserRoute = createRoute({
    method: "post",
    path: "/",
    tags: ["Admin User Management"],
    summary: "Create a new user (Admin)",
    description: "Create a new user with specific role (admin only)",
    security: [{ Bearer: [] }],
    request: {
        body: {
            content: {
                "application/json": {
                    schema: CreateUserSchema,
                },
            },
        },
    },
    responses: {
        201: {
            content: {
                "application/json": {
                    schema: UserResponseSchema,
                },
            },
            description: "User created successfully",
        },
        400: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Validation error",
        },
        401: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Unauthorized",
        },
        403: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Forbidden",
        }
    },
});

// List Users Route
const listUsersRoute = createRoute({
    method: "get",
    path: "/",
    tags: ["Admin User Management"],
    summary: "List all users",
    description: "Get a list of all users with pagination and filtering",
    security: [{ Bearer: [] }],
    request: {
        query: UserFilterSchema,
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: UserListResponseSchema,
                },
            },
            description: "List of users",
        },
        401: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Unauthorized",
        },
        403: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Forbidden",
        },
    },
});

// Get User By ID Route
const getUserByIdRoute = createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Admin User Management"],
    summary: "Get user by ID",
    description: "Get details of a specific user",
    security: [{ Bearer: [] }],
    request: {
        params: z.object({
            id: z.string().uuid().openapi({ param: { name: "id", in: "path" } }),
        }),
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: UserResponseSchema,
                },
            },
            description: "User details",
        },
        404: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "User not found",
        },
        401: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Unauthorized",
        },
        403: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Forbidden",
        },
    },
});

// Soft Delete User Route
const deleteUserRoute = createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Admin User Management"],
    summary: "Soft delete user",
    description: "Deactivate a user account (soft delete)",
    security: [{ Bearer: [] }],
    request: {
        params: z.object({
            id: z.string().uuid().openapi({ param: { name: "id", in: "path" } }),
        }),
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: SuccessResponseSchema,
                },
            },
            description: "User deactivated successfully",
        },
        404: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "User not found",
        },
        401: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Unauthorized",
        },
        403: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Forbidden",
        },
    },
});

// Update User Role Route
const updateRoleRoute = createRoute({
    method: "patch",
    path: "/{id}/role",
    tags: ["Admin User Management"],
    summary: "Update user role",
    description: "Update the role of a user (restricted to role updates only)",
    security: [{ Bearer: [] }],
    request: {
        params: z.object({
            id: z.string().uuid().openapi({ param: { name: "id", in: "path" } }),
        }),
        body: {
            content: {
                "application/json": {
                    schema: UpdateUserRoleSchema,
                },
            },
        },
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: UserResponseSchema,
                },
            },
            description: "User role updated successfully",
        },
        400: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Validation error",
        },
        404: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "User not found",
        },
        401: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Unauthorized",
        },
        403: {
            content: {
                "application/json": {
                    schema: ErrorResponseSchema,
                },
            },
            description: "Forbidden",
        },
    },
});

adminUserRoute.openapi(createUserRoute, create as any);
adminUserRoute.openapi(listUsersRoute, list as any);
adminUserRoute.openapi(getUserByIdRoute, get as any);
adminUserRoute.openapi(deleteUserRoute, remove as any);
adminUserRoute.openapi(updateRoleRoute, updateRole as any);

export default adminUserRoute;
