"use client"

import { useState, type ReactNode } from "react"

import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import type { useProjectActions } from "@/hooks/use-project-actions"
import type { Project } from "@/types/project"

interface EditorFrameProps {
  ownedProjects: Project[]
  sharedProjects: Project[]
  projectActions: ReturnType<typeof useProjectActions>
  activeProject?: Project
  navbarActions?: ReactNode
  children: ReactNode
}

/** The navbar, project sidebar, and project dialogs around every editor page. */
export function EditorFrame({
  ownedProjects,
  sharedProjects,
  projectActions,
  activeProject,
  navbarActions,
  children,
}: EditorFrameProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="flex h-dvh flex-col">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)}
        projectName={activeProject?.name}
        actions={navbarActions}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        ownedProjects={ownedProjects}
        sharedProjects={sharedProjects}
        activeProjectId={activeProject?.id}
        onClose={() => setIsSidebarOpen(false)}
        onCreateProject={projectActions.openCreate}
        onRenameProject={projectActions.openRename}
        onDeleteProject={projectActions.openDelete}
      />
      {children}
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
