import { eq, desc, and, count, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema";
import { hashPassword } from "../../lib/password";
import type { User } from "../../db/schema";

export interface CreateUserInput {
    email: string;
    username: string;
    password: string;
    fullName?: string;
    role?: "user" | "admin";
}

// Create user (Admin only, allows setting role)
export async function createUser(input: CreateUserInput): Promise<Omit<User, "password">> {
    const { email, username, password, fullName, role = "user" } = input;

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

    const hashedPassword = await hashPassword(password);

    const result = await db
        .insert(users)
        .values({
            email,
            username,
            password: hashedPassword,
            fullName,
            role, // Admin can set role
            isActive: true,
        })
        .returning();

    const newUser = result[0]!;
    const { password: _, ...userWithoutPassword } = newUser;

    return userWithoutPassword;
}

export interface UserFilter {
    page: number;
    limit: number;
    email?: string;
    username?: string;
    role?: "user" | "admin";
    isActive?: boolean;
}

export interface PaginatedResult<T> {
    data: T[];
    total: number;
}

// Get all users with filter
export async function getAllUsers(filter: UserFilter): Promise<PaginatedResult<Omit<User, "password">>> {
    const { page, limit, email, username, role, isActive } = filter;
    const offset = (page - 1) * limit;

    // Build where conditions
    const filters: SQL[] = [];

    if (email) filters.push(eq(users.email, email));
    if (username) filters.push(eq(users.username, username));
    if (role) filters.push(eq(users.role, role));
    if (isActive !== undefined) filters.push(eq(users.isActive, isActive));

    const whereClause = filters.length > 0 ? and(...filters) : undefined;

    // Run queries in parallel for performance
    const [data, totalResult] = await Promise.all([
        db.query.users.findMany({
            where: whereClause,
            limit,
            offset,
            orderBy: [desc(users.createdAt)],
        }),
        db
            .select({ count: count() })
            .from(users)
            .where(whereClause),
    ]);

    const usersWithoutPassword = data.map((user) => {
        const { password: _, ...rest } = user;
        return rest;
    });

    // Explicitly handle count result (it returns an array with one object)
    const total = totalResult[0]?.count ?? 0;

    return {
        data: usersWithoutPassword,
        total,
    };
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

// Soft delete user (set isActive = false)
export async function softDeleteUser(userId: string): Promise<void> {
    const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
    });

    if (!user) {
        throw new Error("User not found");
    }

    await db
        .update(users)
        .set({ isActive: false })
        .where(eq(users.id, userId));
}

// Update user role
export async function updateUserRole(userId: string, role: "user" | "admin"): Promise<Omit<User, "password">> {
    const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
    });

    if (!user) {
        throw new Error("User not found");
    }

    const result = await db
        .update(users)
        .set({ role })
        .where(eq(users.id, userId))
        .returning();

    const updatedUser = result[0]!;
    const { password: _, ...userWithoutPassword } = updatedUser;

    return userWithoutPassword;
}
