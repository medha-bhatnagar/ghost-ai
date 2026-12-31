import { prisma } from "@/lib/prisma"
import type { Identity } from "@/lib/project-access"

const projectListQuery = {
  select: { id: true, name: true },
  orderBy: { createdAt: "desc" },
} as const

/** Collaborator emails are stored in lowercase. */
export async function getProjectLists({ userId, email }: Identity) {
  const [ownedProjects, sharedProjects] = await Promise.all([
    prisma.project.findMany({ ...projectListQuery, where: { ownerId: userId } }),
    email
      ? prisma.project.findMany({
          ...projectListQuery,
          where: {
            ownerId: { not: userId },
            collaborators: { some: { email } },
          },
        })
      : [],
  ])
  return { ownedProjects, sharedProjects }
}
