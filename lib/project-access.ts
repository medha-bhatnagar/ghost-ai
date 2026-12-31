import { auth, currentUser, type User } from "@clerk/nextjs/server"

import { errorResponse } from "@/lib/api"
import { prisma } from "@/lib/prisma"

export interface Identity {
  userId: string
  /** Verified primary email in lowercase, or null when there is none. */
  email: string | null
}

/**
 * Sharing goes by this address, so an unverified one must not count.
 * Returns it in lowercase, or null.
 */
export function getVerifiedPrimaryEmail(user: User | null): string | null {
  const primaryEmail = user?.primaryEmailAddress
  return primaryEmail?.verification?.status === "verified"
    ? primaryEmail.emailAddress.toLowerCase()
    : null
}

/** Returns null when signed out. */
export async function getCurrentIdentity(): Promise<Identity | null> {
  const { userId } = await auth()
  if (!userId) return null

  return { userId, email: getVerifiedPrimaryEmail(await currentUser()) }
}

/** Returns null when the project is missing or the user cannot open it. */
export async function getAccessibleProject(
  projectId: string,
  { userId, email }: Identity
) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: userId },
        ...(email ? [{ collaborators: { some: { email } } }] : []),
      ],
    },
    select: { id: true, name: true, ownerId: true },
  })
  if (!project) return null

  const { ownerId, ...rest } = project
  return { ...rest, isOwner: ownerId === userId }
}

export async function isProjectOwner(projectId: string, userId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, ownerId: userId },
    select: { id: true },
  })
  return project !== null
}

/** Explains why an owner-only change did nothing: 403 or 404. */
export async function notOwnedResponse(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  })
  return project
    ? errorResponse(403, "Forbidden")
    : errorResponse(404, "Project not found")
}
