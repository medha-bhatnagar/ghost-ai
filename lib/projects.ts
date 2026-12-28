import { prisma } from "@/lib/prisma"

interface ProjectMember {
  userId: string
  /** The user's verified email, or null when they have none. */
  email: string | null
}

const projectListQuery = {
  select: { id: true, name: true },
  orderBy: { createdAt: "desc" },
} as const

/** Collaborator emails are stored in lowercase. */
export async function getProjectLists({ userId, email }: ProjectMember) {
  const [ownedProjects, sharedProjects] = await Promise.all([
    prisma.project.findMany({ ...projectListQuery, where: { ownerId: userId } }),
    email
      ? prisma.project.findMany({
          ...projectListQuery,
          where: {
            ownerId: { not: userId },
            collaborators: { some: { email: email.toLowerCase() } },
          },
        })
      : [],
  ])
  return { ownedProjects, sharedProjects }
}
