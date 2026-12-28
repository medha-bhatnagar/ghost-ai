"use client"

import { Pencil, Trash2 } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/project"

interface ProjectListProps {
  projects: Project[]
  isOwned: boolean
  activeProjectId?: string
  onRename: (project: Project) => void
  onDelete: (project: Project) => void
}

export function ProjectList({
  projects,
  isOwned,
  activeProjectId,
  onRename,
  onDelete,
}: ProjectListProps) {
  return (
    <ul className="flex flex-col gap-1">
      {projects.map((project) => (
        <li
          key={project.id}
          className={cn(
            "flex h-9 items-center gap-1 rounded-xl pr-1",
            project.id === activeProjectId ? "bg-accent-dim" : "hover:bg-subtle"
          )}
        >
          <Link
            href={`/editor/${project.id}`}
            title={project.name}
            aria-current={project.id === activeProjectId ? "page" : undefined}
            className="min-w-0 flex-1 truncate rounded-xl py-2 pl-3 text-copy-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:text-brand"
          >
            {project.name}
          </Link>
          {isOwned && (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Rename ${project.name}`}
                onClick={() => onRename(project)}
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${project.name}`}
                onClick={() => onDelete(project)}
              >
                <Trash2 />
              </Button>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
