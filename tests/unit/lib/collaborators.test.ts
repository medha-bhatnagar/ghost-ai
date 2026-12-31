import { describe, expect, it, vi } from "vitest"

import { parseEmail } from "@/lib/collaborators"

// Importing the module would otherwise need a database and Clerk.
vi.mock("@/lib/prisma", () => ({ prisma: {} }))
vi.mock("@clerk/nextjs/server", () => ({}))

describe("parseEmail", () => {
  it("trims and lowercases, because sharing compares stored emails exactly", () => {
    expect(parseEmail("  Bea@Example.COM ")).toBe("bea@example.com")
  })

  it.each(["a+tag@example.com", "o'neil@sub.example.co.uk"])(
    "accepts %j",
    (email) => {
      expect(parseEmail(email)).toBe(email)
    }
  )

  it("accepts 254 characters and rejects 255", () => {
    const domain = "@example.com"
    expect(parseEmail("a".repeat(254 - domain.length) + domain)).not.toBeNull()
    expect(parseEmail("a".repeat(255 - domain.length) + domain)).toBeNull()
  })

  it.each([
    "",
    "bea",
    "bea@example",
    "@example.com",
    "a b@example.com",
    "a@example.com,b@example.com",
    "a\u0000@example.com",
    5,
    null,
    undefined,
    ["bea@example.com"],
  ])("rejects %j", (value) => {
    expect(parseEmail(value)).toBeNull()
  })
})
