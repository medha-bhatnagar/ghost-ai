"use client"

import { useState } from "react"

import { EditorHome } from "@/components/editor/editor-home"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { useProjectActions } from "@/hooks/use-project-actions"
import type { Project } from "@/types/project"

interface EditorShellProps {
  ownedProjects: Project[]
  sharedProjects: Project[]
}

export function EditorShell({
  ownedProjects,
  sharedProjects,
}: EditorShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const projectActions = useProjectActions()

  return (
    <div className="flex h-dvh flex-col">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        ownedProjects={ownedProjects}
        sharedProjects={sharedProjects}
        onClose={() => setIsSidebarOpen(false)}
        onCreateProject={projectActions.openCreate}
        onRenameProject={projectActions.openRename}
        onDeleteProject={projectActions.openDelete}
      />
      <main className="min-h-0 flex-1">
        <EditorHome onCreateProject={projectActions.openCreate} />
      </main>
      <ProjectDialogs
        dialog={projectActions.dialog}
        isOpen={projectActions.isOpen}
        name={projectActions.name}
        roomId={projectActions.roomId}
        error={projectActions.error}
        isLoading={projectActions.isLoading}
        canSubmit={projectActions.canSubmit}
        onNameChange={projectActions.setName}
        onClose={projectActions.close}
        onSubmit={projectActions.submit}
      />
    </div>
  )
}
