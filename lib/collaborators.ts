import { clerkClient, type User } from "@clerk/nextjs/server"

import { prisma } from "@/lib/prisma"
import { getVerifiedPrimaryEmail } from "@/lib/project-access"
import type { Collaborator } from "@/types/collaborator"

// Clerk's limits for one user list request.
const MAX_EMAILS_PER_REQUEST = 100
const MAX_USERS_PER_REQUEST = 500

const MAX_EMAIL_LENGTH = 254
const EMAIL_PATTERN =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/

/** Returns the email as it is stored, or null when it is not valid. */
export function parseEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  return email.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(email)
    ? email
    : null
}

async function getUsersByEmail(emails: string[]): Promise<Map<string, User>> {
  const usersByEmail = new Map<string, User>()
  try {
    const { users } = await clerkClient()
    for (let i = 0; i < emails.length; i += MAX_EMAILS_PER_REQUEST) {
      const { data } = await users.getUserList({
        emailAddress: emails.slice(i, i + MAX_EMAILS_PER_REQUEST),
        limit: MAX_USERS_PER_REQUEST,
      })
      // Clerk also returns partial matches; the lookup by exact email in
      // `getCollaborators` ignores them.
      for (const user of data) {
        const email = getVerifiedPrimaryEmail(user)
        if (email) usersByEmail.set(email, user)
      }
    }
  } catch (error) {
    // Names and avatars are optional, so the list still loads without them.
    console.error("Could not load collaborator profiles from Clerk", error)
  }
  return usersByEmail
}

export async function getCollaborators(
  projectId: string
): Promise<Collaborator[]> {
  const collaborators = await prisma.projectCollaborator.findMany({
    where: { projectId },
    select: { id: true, email: true },
    orderBy: { createdAt: "asc" },
  })
  const usersByEmail = await getUsersByEmail(
    collaborators.map(({ email }) => email)
  )

  return collaborators.map(({ id, email }) => {
    const user = usersByEmail.get(email)
    return {
      id,
      email,
      name: user?.fullName ?? null,
      imageUrl: user?.imageUrl ?? null,
    }
  })
}
