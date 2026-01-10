import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { prettyJSON } from "hono/pretty-json";
import { secureHeaders } from "hono/secure-headers";

import auth from "./routes/auth.route";
import adminUserRoute from "./routes/admin/usermanagement.admin.route";
import { ok, notFound, internalError } from "./lib/response";
import { redis } from "./lib/redis";

const app = new OpenAPIHono();

// Middlewares
app.use("*", logger());
app.use("*", cors());
app.use("*", secureHeaders());
app.use("*", prettyJSON());

// Health check
app.get("/", (c) => {
  return ok(c, {
    message: "HiuraDocs API is running! 🚀",
    version: "1.0.0",
  });
});

app.get("/health", (c) => {
  return ok(c, {
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.route("/api/v1/auth", auth);
app.route("/api/v1/admin/users", adminUserRoute);

// OpenAPI Security Scheme
app.openAPIRegistry.registerComponent("securitySchemes", "Bearer", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
  description: "Enter your JWT token",
});

// OpenAPI documentation
app.doc("/api/v1/doc", {
  openapi: "3.0.0",
  info: {
    title: "HiuraDocs API",
    version: "1.0.0",
    description: "HiuraDocs Backend API Documentation",
  },
  servers: [
    {
      url: "http://localhost:4000",
      description: "Development server",
    },
  ],
  tags: [
    {
      name: "Auth",
      description: "Authentication endpoints",
    },
  ],
});

// Swagger UI
app.get("/api/v1/swagger", swaggerUI({ url: "/api/v1/doc" }));

// 404 handler
app.notFound((c) => {
  return notFound(c, "Route not found");
});

// Error handler
app.onError((err, c) => {
  console.error(`Error: ${err.message}`);
  const message = process.env.NODE_ENV === "production"
    ? "Internal server error"
    : err.message;
  return internalError(c, message);
});

const port = parseInt(process.env.PORT || "4000");
const isProduction = process.env.NODE_ENV === "production";

// Startup banner
function printBanner() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🚀 HIURADOCS BACKEND                                        ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║   🌐 Server:     http://localhost:${String(port).padEnd(26)}║
║   📖 Swagger:    http://localhost:${port}/api/v1/swagger         ║
║   📄 OpenAPI:    http://localhost:${port}/api/v1/doc             ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║   📦 Services:                                                ║
║      • PostgreSQL: localhost:5432                             ║
║      • Redis:      localhost:6379                             ║
║      • MinIO:      localhost:9000 (API) / 9001 (Console)      ║
║                                                               ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║   🔧 Mode: ${(isProduction ? "Production" : "Development").padEnd(51)}║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
`);
}

printBanner();

export default {
  port,
  fetch: app.fetch,
};