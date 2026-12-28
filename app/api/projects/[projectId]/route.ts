import { auth } from "@clerk/nextjs/server"

import { errorResponse, readJsonObject } from "@/lib/api"
import { prisma } from "@/lib/prisma"

type ProjectRouteContext = RouteContext<"/api/projects/[projectId]">

// Mutations filter on `ownerId`, so they change nothing for a non-owner.
// This explains why nothing changed.
async function notOwnedResponse(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  })
  return project
    ? errorResponse(403, "Forbidden")
    : errorResponse(404, "Project not found")
}

export async function PATCH(request: Request, { params }: ProjectRouteContext) {
  const { userId } = await auth()
  if (!userId) return errorResponse(401, "Unauthorized")

  const body = await readJsonObject(request)
  const name = typeof body?.name === "string" ? body.name.trim() : ""
  if (!name) return errorResponse(400, "Project name is required")

  const { projectId } = await params
  const [project] = await prisma.project.updateManyAndReturn({
    where: { id: projectId, ownerId: userId },
    data: { name },
  })
  return project ? Response.json({ project }) : notOwnedResponse(projectId)
}

export async function DELETE(
  _request: Request,
  { params }: ProjectRouteContext
) {
  const { userId } = await auth()
  if (!userId) return errorResponse(401, "Unauthorized")

  const { projectId } = await params
  const { count } = await prisma.project.deleteMany({
    where: { id: projectId, ownerId: userId },
  })
  return count > 0
    ? new Response(null, { status: 204 })
    : notOwnedResponse(projectId)
}
