import { errorResponse, readJsonObject } from "@/lib/api"
import { getCollaborators, parseEmail } from "@/lib/collaborators"
import { prisma } from "@/lib/prisma"
import {
  getAccessibleProject,
  getCurrentIdentity,
  isProjectOwner,
  notOwnedResponse,
} from "@/lib/project-access"

type CollaboratorsRouteContext =
  RouteContext<"/api/projects/[projectId]/collaborators">

export async function GET(
  _request: Request,
  { params }: CollaboratorsRouteContext
) {
  const identity = await getCurrentIdentity()
  if (!identity) return errorResponse(401, "Unauthorized")

  const { projectId } = await params
  const project = await getAccessibleProject(projectId, identity)
  if (!project) return errorResponse(404, "Project not found")

  return Response.json({ collaborators: await getCollaborators(projectId) })
}

export async function POST(
  request: Request,
  { params }: CollaboratorsRouteContext
) {
  const identity = await getCurrentIdentity()
  if (!identity) return errorResponse(401, "Unauthorized")

  const body = await readJsonObject(request)
  const email = parseEmail(body?.email)
  if (!email) return errorResponse(400, "Enter a valid email address")

  const { projectId } = await params
  if (!(await isProjectOwner(projectId, identity.userId))) {
    return notOwnedResponse(projectId)
  }
  if (email === identity.email) {
    return errorResponse(400, "You already own this project")
  }

  const [collaborator] = await prisma.projectCollaborator.createManyAndReturn({
    data: { projectId, email },
    select: { id: true, email: true },
    skipDuplicates: true,
  })
  return collaborator
    ? Response.json({ collaborator }, { status: 201 })
    : errorResponse(409, "This person already has access")
}
