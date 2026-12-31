import { beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"

import { signIn, signOut } from "./support/clerk"
import { api } from "./support/routes"

const ada = { id: "user_ada", email: "ada@example.com" }
const bea = { id: "user_bea", email: "bea@example.com" }

beforeEach(() => signIn(ada))

describe("GET /api/projects", () => {
  it("returns only the user's own projects, newest first", async () => {
    await prisma.project.createMany({
      data: [
        { id: "old", ownerId: ada.id, name: "Old", createdAt: new Date(1000) },
        { id: "new", ownerId: ada.id, name: "New", createdAt: new Date(2000) },
        { id: "beas", ownerId: bea.id, name: "Bea's" },
      ],
    })

    const response = await api.listProjects()

    expect(response.status).toBe(200)
    const { projects } = await response.json()
    expect(projects.map(({ id }: { id: string }) => id)).toEqual(["new", "old"])
  })
})

describe("POST /api/projects", () => {
  it("saves the project for the signed-in user", async () => {
    const response = await api.createProject({
      id: "orders-1",
      name: "  Orders ",
      ownerId: bea.id,
    })

    expect(response.status).toBe(201)
    const { project } = await response.json()
    expect(project).toMatchObject({
      id: "orders-1",
      name: "Orders",
      ownerId: ada.id,
      status: "DRAFT",
    })
    expect(await prisma.project.count({ where: { ownerId: ada.id } })).toBe(1)
  })

  it.each([undefined, {}, { name: "   " }, { name: null, id: null }])(
    "uses a default name and a generated ID for %j",
    async (body) => {
      const response = await api.createProject(body)
      expect(response.status).toBe(201)
      const { project } = await response.json()
      expect(project.name).toBe("Untitled Project")
      expect(project.id).toBeTruthy()
    }
  )

  it.each([
    "{",
    "[]",
    { name: 5 },
    { name: "One", id: "Not Valid" },
    { name: "One", id: "a".repeat(65) },
    { name: "One", id: 7 },
  ])("rejects %j", async (body) => {
    const response = await api.createProject(body)
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: expect.any(String) })
    expect(await prisma.project.count()).toBe(0)
  })

  it("returns the saved project when the same user retries a create", async () => {
    await api.createProject({ id: "orders-1", name: "Orders" })
    const retry = await api.createProject({ id: "orders-1", name: "Orders" })

    expect(retry.status).toBe(200)
    expect((await retry.json()).project.id).toBe("orders-1")
    expect(await prisma.project.count()).toBe(1)
  })

  it("saves one project when the same create arrives twice at once", async () => {
    const body = { id: "orders-1", name: "Orders" }
    const responses = await Promise.all([
      api.createProject(body),
      api.createProject(body),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 201])
    expect(await prisma.project.count()).toBe(1)
  })

  it("does not reveal another user's project that has the ID", async () => {
    await prisma.project.create({
      data: { id: "orders-1", ownerId: bea.id, name: "Secret" },
    })
    const response = await api.createProject({ id: "orders-1", name: "Mine" })

    expect(response.status).toBe(409)
    expect(await response.text()).not.toContain("Secret")
  })
})

describe("changing a project", () => {
  beforeEach(async () => {
    await prisma.project.createMany({
      data: [
        { id: "adas", ownerId: ada.id, name: "Ada's" },
        { id: "beas", ownerId: bea.id, name: "Bea's" },
      ],
    })
    await prisma.projectCollaborator.create({
      data: { projectId: "beas", email: ada.email },
    })
  })

  it("renames an owned project and trims the name", async () => {
    const response = await api.renameProject("adas", { name: " New " })
    expect(response.status).toBe(200)
    expect((await response.json()).project.name).toBe("New")
  })

  it.each(["{", {}, { name: " " }, { name: 5 }])(
    "does not rename with %j",
    async (body) => {
      expect((await api.renameProject("adas", body)).status).toBe(400)
      const project = await prisma.project.findUnique({ where: { id: "adas" } })
      expect(project?.name).toBe("Ada's")
    }
  )

  it("deletes an owned project and its collaborators", async () => {
    await prisma.projectCollaborator.create({
      data: { projectId: "adas", email: bea.email },
    })
    expect((await api.deleteProject("adas")).status).toBe(204)
    expect(await prisma.project.count({ where: { id: "adas" } })).toBe(0)
    expect(
      await prisma.projectCollaborator.count({ where: { projectId: "adas" } })
    ).toBe(0)
  })

  it("does not let a collaborator rename or delete", async () => {
    expect((await api.renameProject("beas", { name: "Hacked" })).status).toBe(403)
    expect((await api.deleteProject("beas")).status).toBe(403)
    const project = await prisma.project.findUnique({ where: { id: "beas" } })
    expect(project?.name).toBe("Bea's")
  })

  it("returns 404 for a missing project", async () => {
    expect((await api.renameProject("nope", { name: "X" })).status).toBe(404)
    expect((await api.deleteProject("nope")).status).toBe(404)
  })
})

// `proxy.ts` also rejects these requests; the handlers must not rely on it.
describe("signed out", () => {
  it.each([
    ["GET projects", () => api.listProjects()],
    ["POST projects", () => api.createProject({ name: "X" })],
    ["PATCH project", () => api.renameProject("adas", { name: "X" })],
    ["DELETE project", () => api.deleteProject("adas")],
    ["GET collaborators", () => api.listCollaborators("adas")],
    ["POST collaborators", () => api.invite("adas", { email: bea.email })],
    ["DELETE collaborator", () => api.removeCollaborator("adas", "1")],
  ])("%s returns 401", async (_, send) => {
    signOut()
    const response = await send()
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: "Unauthorized" })
  })
})
