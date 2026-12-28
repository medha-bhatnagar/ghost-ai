"use client"

import { EditorFrame } from "@/components/editor/editor-frame"
import { EditorHome } from "@/components/editor/editor-home"
import { useProjectActions } from "@/hooks/use-project-actions"
import type { Project } from "@/types/project"

interface EditorShellProps {
  ownedProjects: Project[]
  sharedProjects: Project[]
}

export function EditorShell(projectLists: EditorShellProps) {
  const projectActions = useProjectActions()

  return (
    <EditorFrame {...projectLists} projectActions={projectActions}>
      <main className="min-h-0 flex-1">
        <EditorHome onCreateProject={projectActions.openCreate} />
      </main>
    </EditorFrame>
  )
}
