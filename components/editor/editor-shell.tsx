"use client"

import { useState } from "react"

import { EditorHome } from "@/components/editor/editor-home"
import { EditorNavbar } from "@/components/editor/editor-navbar"
import { ProjectDialogs } from "@/components/editor/project-dialogs"
import { ProjectSidebar } from "@/components/editor/project-sidebar"
import { useProjectDialogs } from "@/hooks/use-project-dialogs"

export function EditorShell() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const projectDialogs = useProjectDialogs()

  return (
    <div className="flex h-dvh flex-col">
      <EditorNavbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)}
      />
      <ProjectSidebar
        isOpen={isSidebarOpen}
        projects={projectDialogs.projects}
        onClose={() => setIsSidebarOpen(false)}
        onCreateProject={projectDialogs.openCreate}
        onRenameProject={projectDialogs.openRename}
        onDeleteProject={projectDialogs.openDelete}
      />
      <main className="min-h-0 flex-1">
        <EditorHome onCreateProject={projectDialogs.openCreate} />
      </main>
      <ProjectDialogs
        dialog={projectDialogs.dialog}
        isOpen={projectDialogs.isOpen}
        name={projectDialogs.name}
        isLoading={projectDialogs.isLoading}
        canSubmit={projectDialogs.canSubmit}
        onNameChange={projectDialogs.setName}
        onClose={projectDialogs.close}
        onSubmit={projectDialogs.submit}
      />
    </div>
  )
}
