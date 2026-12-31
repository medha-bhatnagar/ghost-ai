import { afterAll, beforeEach, inject, vi } from "vitest"

import { resetClerk } from "./clerk"

// `lib/prisma.ts` reads this when it is first imported, which is after this file.
process.env.DATABASE_URL = inject("databaseUrl")

vi.mock("@clerk/nextjs/server", async () => {
  return (await import("./clerk")).clerkServerMock
})

beforeEach(async () => {
  resetClerk()
  const { prisma } = await import("@/lib/prisma")
  // Collaborators go with their projects.
  await prisma.project.deleteMany()
})

afterAll(async () => {
  const { prisma } = await import("@/lib/prisma")
  await prisma.$disconnect()
})
