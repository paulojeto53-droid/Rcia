import { defineConfig } from "drizzle-kit";

// Aplica as migrações de drizzle/ no banco apontado por DATABASE_URL.
export default defineConfig({
  schema: "./server/src/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "file:./.data/rci.db",
  },
});
