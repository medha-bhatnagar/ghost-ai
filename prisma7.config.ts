import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// The Prisma CLI does not load env files itself. Like Next.js, prefer `.env.local`.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
