import { z } from "@hono/zod-openapi";
import { UserSchema } from "./index";

export const CreateUserSchema = z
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
        role: z.enum(["user", "admin"]).default("user").openapi({ example: "user" }),
    })
    .openapi("CreateUserInput");

// Filter schema
export const UserFilterSchema = z.object({
    page: z.string().optional().default("1").openapi({ example: "1" }),
    limit: z.string().optional().default("10").openapi({ example: "10" }),
    email: z.string().optional().openapi({ example: "user@example.com" }),
    username: z.string().optional().openapi({ example: "john" }),
    role: z.enum(["user", "admin"]).optional().openapi({ example: "user" }),
    isActive: z.enum(["true", "false"]).optional().openapi({ example: "true" }),
});

export const UserListResponseSchema = z
    .object({
        success: z.boolean(),
        data: z.array(UserSchema),
        meta: z.object({
            page: z.number(),
            limit: z.number(),
            totalItems: z.number(),
            totalPages: z.number(),
            hasNextPage: z.boolean(),
            hasPrevPage: z.boolean(),
        }),
    })
    .openapi("UserListResponse");

export const UpdateUserRoleSchema = z
    .object({
        role: z.enum(["user", "admin"]).openapi({ example: "admin" }),
    })
    .openapi("UpdateUserRoleInput");
