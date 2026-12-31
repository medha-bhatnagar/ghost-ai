import { beforeEach, describe, expect, it, vi } from "vitest"

import { prisma } from "@/lib/prisma"

import { addUser, breakUserLookup, signIn } from "./support/clerk"
import { api } from "./support/routes"

const ada = { id: "user_ada", email: "ada@example.com" }
const bea = { id: "user_bea", email: "bea@example.com", name: "Bea Brown" }
const stranger = { id: "user_cal", email: "cal@example.com" }

beforeEach(async () => {
  await prisma.project.createMany({
    data: [
      { id: "orders", ownerId: ada.id, name: "Orders" },
      { id: "billing", ownerId: ada.id, name: "Billing" },
    ],
  })
  signIn(ada)
})

async function share(projectId: string, email: string) {
  return prisma.projectCollaborator.create({ data: { projectId, email } })
}

async function listCollaborators() {
  const response = await api.listCollaborators("orders")
  expect(response.status).toBe(200)
  return (await response.json()).collaborators
}

describe("inviting", () => {
  it("stores the email in lowercase, so the invited person gets access", async () => {
    const response = await api.invite("orders", { email: " BEA@Example.com " })
    expect(response.status).toBe(201)
    expect((await response.json()).collaborator.email).toBe("bea@example.com")

    signIn(bea)
    expect((await api.listCollaborators("orders")).status).toBe(200)
  })

  it("rejects a duplicate, also in another case", async () => {
    await api.invite("orders", { email: bea.email })
    const response = await api.invite("orders", { email: "Bea@example.com" })
    expect(response.status).toBe(409)
    expect(await prisma.projectCollaborator.count()).toBe(1)
  })

  it.each(["{", {}, { email: "nope" }, { email: ["a@b.co"] }])(
    "rejects %j",
    async (body) => {
      expect((await api.invite("orders", body)).status).toBe(400)
      expect(await prisma.projectCollaborator.count()).toBe(0)
    }
  )

  it("rejects the owner's own email", async () => {
    expect((await api.invite("orders", { email: ada.email })).status).toBe(400)
  })
})

describe("removing", () => {
  it("ends access, and succeeds again when repeated", async () => {
    const { id } = await share("orders", bea.email)
    expect((await api.removeCollaborator("orders", id)).status).toBe(204)
    expect((await api.removeCollaborator("orders", id)).status).toBe(204)

    signIn(bea)
    expect((await api.listCollaborators("orders")).status).toBe(404)
  })

  it("does not remove a collaborator of a different project", async () => {
    const { id } = await share("orders", bea.email)
    await api.removeCollaborator("billing", id)
    expect(await prisma.projectCollaborator.count({ where: { id } })).toBe(1)
  })
})

describe("who can do what", () => {
  it("lets a collaborator read the list but not change it", async () => {
    const { id } = await share("orders", bea.email)
    signIn(bea)

    expect((await api.listCollaborators("orders")).status).toBe(200)
    const invite = await api.invite("orders", { email: stranger.email })
    expect(invite.status).toBe(403)
    expect((await api.removeCollaborator("orders", id)).status).toBe(403)
    expect(await prisma.projectCollaborator.count()).toBe(1)
  })

  it("gives the same answer for a forbidden and a missing project", async () => {
    signIn(stranger)
    const forbidden = await api.listCollaborators("orders")
    const missing = await api.listCollaborators("nope")
    expect([forbidden.status, missing.status]).toEqual([404, 404])
    expect(await forbidden.text()).toBe(await missing.text())
  })

  it("does not accept an unverified email as proof of access", async () => {
    await share("orders", bea.email)
    signIn({ ...bea, isVerified: false })
    expect((await api.listCollaborators("orders")).status).toBe(404)
  })
})

describe("names and avatars from Clerk", () => {
  it("adds them by exact verified email, whatever its case", async () => {
    await share("orders", bea.email)
    addUser({ ...bea, email: "Bea@Example.com" })
    // Clerk's filter also returns this user, whose email contains Bea's.
    addUser({ id: "user_x", email: "xbea@example.com", name: "Wrong Person" })

    expect(await listCollaborators()).toEqual([
      {
        id: expect.any(String),
        email: "bea@example.com",
        name: "Bea Brown",
        imageUrl: "https://img.test/user_bea",
      },
    ])
  })

  it("shows only the email for unknown and unverified users", async () => {
    await share("orders", bea.email)
    await share("orders", "nobody@example.com")
    addUser({ ...bea, isVerified: false })

    expect(await listCollaborators()).toMatchObject([
      { email: "bea@example.com", name: null, imageUrl: null },
      { email: "nobody@example.com", name: null, imageUrl: null },
    ])
  })

  it("still returns the list when Clerk fails", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {})
    await share("orders", bea.email)
    breakUserLookup()

    expect(await listCollaborators()).toMatchObject([
      { email: "bea@example.com", name: null },
    ])
    expect(logError).toHaveBeenCalledOnce()
  })
})
