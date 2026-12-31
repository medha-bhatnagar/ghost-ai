import { beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { getAccessibleProject, getCurrentIdentity } from "@/lib/project-access"
import { getProjectLists } from "@/lib/projects"

import { signIn } from "./support/clerk"

const ada = { userId: "user_ada", email: "ada@example.com" }
const bea = { userId: "user_bea", email: "bea@example.com" }

beforeEach(async () => {
  await prisma.project.create({
    data: {
      id: "orders",
      ownerId: ada.userId,
      name: "Orders",
      // Ada is also listed on her own project, which must not list it twice.
      collaborators: { create: [{ email: bea.email }, { email: ada.email }] },
    },
  })
})

describe("getCurrentIdentity", () => {
  it("is null when signed out", async () => {
    expect(await getCurrentIdentity()).toBeNull()
  })

  it("returns a verified email in lowercase and hides an unverified one", async () => {
    signIn({ id: "user_ada", email: "Ada@Example.com" })
    expect(await getCurrentIdentity()).toEqual(ada)

    signIn({ id: "user_ada", email: "Ada@Example.com", isVerified: false })
    expect(await getCurrentIdentity()).toEqual({ ...ada, email: null })
  })
})

describe("getAccessibleProject", () => {
  it("tells the owner from a collaborator and does not return the owner ID", async () => {
    const project = { id: "orders", name: "Orders" }
    expect(await getAccessibleProject("orders", ada)).toEqual({
      ...project,
      isOwner: true,
    })
    expect(await getAccessibleProject("orders", bea)).toEqual({
      ...project,
      isOwner: false,
    })
  })

  it.each([
    { userId: "user_cal", email: "cal@example.com" },
    { userId: bea.userId, email: null },
  ])("is null for %j", async (identity) => {
    expect(await getAccessibleProject("orders", identity)).toBeNull()
  })
})

describe("getProjectLists", () => {
  it("lists each project once, as owned or as shared", async () => {
    const orders = { id: "orders", name: "Orders" }
    expect(await getProjectLists(ada)).toEqual({
      ownedProjects: [orders],
      sharedProjects: [],
    })
    expect(await getProjectLists(bea)).toEqual({
      ownedProjects: [],
      sharedProjects: [orders],
    })
  })

  it("shares nothing with a user who has no verified email", async () => {
    expect(await getProjectLists({ ...bea, email: null })).toEqual({
      ownedProjects: [],
      sharedProjects: [],
    })
  })
})
