import { db } from ".";
import { users } from "./schema";
import { hashPassword } from "../lib/password";
import { eq } from "drizzle-orm";

async function main() {
    console.log("🌱 Seeding database...");

    const adminEmail = "admin@example.com";
    const existingAdmin = await db.query.users.findFirst({
        where: eq(users.email, adminEmail),
    });

    if (existingAdmin) {
        console.log("Admin user already exists");
        return;
    }

    const hashedPassword = await hashPassword("admin123");

    await db.insert(users).values({
        email: adminEmail,
        username: "admin",
        password: hashedPassword,
        fullName: "System Admin",
        role: "admin",
        isVerified: true,
    });

    console.log("✅ Admin user created: admin@example.com / admin123");
    process.exit(0);
}

main().catch((err) => {
    console.error("Failed to seed:", err);
    process.exit(1);
});
