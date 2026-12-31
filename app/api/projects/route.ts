import { auth } from "@clerk/nextjs/server"

import { errorResponse, readJsonObject } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { isRoomId } from "@/lib/room-id"

const DEFAULT_PROJECT_NAME = "Untitled Project"

export async function GET() {
  const { userId } = await auth()
  if (!userId) return errorResponse(401, "Unauthorized")

  const projects = await prisma.project.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
  })
  return Response.json({ projects })
}

export async function POST(request: Request) {
  const { userId } = await auth()
  if (!userId) return errorResponse(401, "Unauthorized")

  const body = await readJsonObject(request)
  if (!body) return errorResponse(400, "Request body must be a JSON object")

  const name = body.name ?? ""
  if (typeof name !== "string") {
    return errorResponse(400, "Project name must be a string")
  }

  // Optional: the schema generates an ID when the client does not send one.
  const id = body.id ?? undefined
  if (id !== undefined && !isRoomId(id)) {
    return errorResponse(400, "Project ID is invalid")
  }

  const [project] = await prisma.project.createManyAndReturn({
    data: { id, ownerId: userId, name: name.trim() || DEFAULT_PROJECT_NAME },
    skipDuplicates: true,
  })
  if (project) return Response.json({ project }, { status: 201 })

  // The user may be retrying a create whose response was lost.
  // Without the `id` check, Prisma would match any project they own.
  const existingProject =
    id !== undefined &&
    (await prisma.project.findFirst({ where: { id, ownerId: userId } }))
  return existingProject
    ? Response.json({ project: existingProject })
    : errorResponse(409, "Project ID is already in use")
}
