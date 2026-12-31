import { auth } from "@clerk/nextjs/server"

import { errorResponse } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { isProjectOwner, notOwnedResponse } from "@/lib/project-access"

export async function DELETE(
  _request: Request,
  {
    params,
  }: RouteContext<"/api/projects/[projectId]/collaborators/[collaboratorId]">
) {
  const { userId } = await auth()
  if (!userId) return errorResponse(401, "Unauthorized")

  const { projectId, collaboratorId } = await params
  if (!(await isProjectOwner(projectId, userId))) {
    return notOwnedResponse(projectId)
  }

  // Removing someone who is already gone also succeeds.
  await prisma.projectCollaborator.deleteMany({
    where: { id: collaboratorId, projectId },
  })
  return new Response(null, { status: 204 })
}
