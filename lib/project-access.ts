import { auth, currentUser } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"

export interface Identity {
  userId: string
  /** Verified primary email in lowercase, or null when there is none. */
  email: string | null
}

/** Returns null when signed out. */
export async function getCurrentIdentity(): Promise<Identity | null> {
  const { userId } = await auth()
  if (!userId) return null

  const primaryEmail = (await currentUser())?.primaryEmailAddress
  // Sharing goes by email, so an unverified address must not grant access.
  const isVerified = primaryEmail?.verification?.status === "verified"
  return {
    userId,
    email: isVerified ? primaryEmail.emailAddress.toLowerCase() : null,
  }
}

/** Returns null when the project is missing or the user cannot open it. */
export async function getAccessibleProject(
  projectId: string,
  { userId, email }: Identity
) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: userId },
        ...(email ? [{ collaborators: { some: { email } } }] : []),
      ],
    },
    select: { id: true, name: true },
  })
}
