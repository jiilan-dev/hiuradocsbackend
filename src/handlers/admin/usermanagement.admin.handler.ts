import type { Context } from "hono";
import type { z } from "@hono/zod-openapi";
import { CreateUserSchema, UpdateUserRoleSchema } from "../../schemas/admin.schema";
import { createUser, getAllUsers, softDeleteUser, updateUserRole, getUserById } from "../../services/admin/usermanagement.admin.service";
import { created, ok, badRequest, internalError, notFound, paginated } from "../../lib/response";

// Create user
export async function create(c: Context) {
    try {
        const body = await c.req.json() as z.infer<typeof CreateUserSchema>;
        const user = await createUser(body);
        return created(c, user, "User created successfully");
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create user";
        return badRequest(c, message);
    }
}

// Get all users
export async function list(c: Context) {
    try {
        const page = parseInt(c.req.query("page") || "1");
        const limit = parseInt(c.req.query("limit") || "10");
        const email = c.req.query("email");
        const username = c.req.query("username");
        const role = c.req.query("role") as "user" | "admin" | undefined;
        const isActive = c.req.query("isActive") === "true" ? true : c.req.query("isActive") === "false" ? false : undefined;

        const result = await getAllUsers({ page, limit, email, username, role, isActive });

        return paginated(c, result.data, result.total, "Users fetched successfully");

    } catch (error) {
        return internalError(c, "Failed to fetch users");
    }
}

// Get user by ID
export async function get(c: Context) {
    try {
        const userId = c.req.param("id");
        const user = await getUserById(userId);

        if (!user) {
            return notFound(c, "User not found");
        }

        return ok(c, user);
    } catch (error) {
        return internalError(c, "Failed to fetch user");
    }
}

// Soft delete user
export async function remove(c: Context) {
    try {
        const userId = c.req.param("id");
        await softDeleteUser(userId);
        return ok(c, undefined, "User deactivated successfully");
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete user";
        if (message === "User not found") {
            return notFound(c, message);
        }
        return internalError(c, message);
    }
}

// Update user role
export async function updateRole(c: Context) {
    try {
        const userId = c.req.param("id");
        const body = await c.req.json() as z.infer<typeof UpdateUserRoleSchema>;
        const updatedUser = await updateUserRole(userId, body.role);
        return ok(c, updatedUser, "User role updated successfully");
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update user role";
        if (message === "User not found") {
            return notFound(c, message);
        }
        return badRequest(c, message);
    }
}
