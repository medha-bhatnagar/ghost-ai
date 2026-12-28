"use client"

import { Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Project } from "@/types/project"

interface ProjectListProps {
  projects: Project[]
  isOwned: boolean
  onRename: (project: Project) => void
  onDelete: (project: Project) => void
}

export function ProjectList({
  projects,
  isOwned,
  onRename,
  onDelete,
}: ProjectListProps) {
  return (
    <ul className="flex flex-col gap-1">
      {projects.map((project) => (
        <li
          key={project.id}
          className="flex h-9 items-center gap-1 rounded-xl pr-1 pl-3 hover:bg-subtle"
        >
          <span
            title={project.name}
            className="min-w-0 flex-1 truncate text-copy-secondary"
          >
            {project.name}
          </span>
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
