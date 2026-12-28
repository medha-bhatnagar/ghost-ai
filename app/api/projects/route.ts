import { auth } from "@clerk/nextjs/server"

import { errorResponse, readJsonObject } from "@/lib/api"
import { prisma } from "@/lib/prisma"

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

  const project = await prisma.project.create({
    data: { ownerId: userId, name: name.trim() || DEFAULT_PROJECT_NAME },
  })
  return Response.json({ project }, { status: 201 })
}
