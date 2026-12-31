"use client"

import { PanelRightClose, PanelRightOpen } from "lucide-react"
import { useState } from "react"

import { EditorFrame } from "@/components/editor/editor-frame"
import { ShareDialog } from "@/components/editor/share-dialog"
import { Button } from "@/components/ui/button"
import { useProjectActions } from "@/hooks/use-project-actions"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/project"

interface WorkspaceShellProps {
  project: Project
  isOwner: boolean
  ownedProjects: Project[]
  sharedProjects: Project[]
}

export function WorkspaceShell({
  project,
  isOwner,
  ...projectLists
}: WorkspaceShellProps) {
  const projectActions = useProjectActions()
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(false)
  const AiToggleIcon = isAiSidebarOpen ? PanelRightClose : PanelRightOpen

  return (
    <EditorFrame
      {...projectLists}
      projectActions={projectActions}
      activeProject={project}
      navbarActions={
        <>
          <ShareDialog key={project.id} project={project} isOwner={isOwner} />
          <Button
            variant="ghost"
            size="icon"
            aria-label={isAiSidebarOpen ? "Close AI sidebar" : "Open AI sidebar"}
            onClick={() => setIsAiSidebarOpen((isOpen) => !isOpen)}
          >
            <AiToggleIcon className="size-5" />
          </Button>
        </>
      }
    >
      <main className="flex min-h-0 flex-1 items-center justify-center bg-base px-6 text-center text-sm text-copy-muted">
        The canvas will appear here.
      </main>
      <aside
        aria-label="AI chat"
        inert={!isAiSidebarOpen}
        className={cn(
          "fixed top-17 right-3 bottom-3 z-20 flex w-80 max-w-[calc(100vw-1.5rem)] items-center justify-center rounded-2xl border border-surface-border bg-base/95 p-4 text-center text-sm text-copy-muted shadow-xl backdrop-blur-md transition-transform duration-200 ease-out motion-reduce:transition-none",
          isAiSidebarOpen
            ? "translate-x-0"
            : "translate-x-[calc(100%+1.5rem)]"
        )}
      >
        AI chat will appear here.
      </aside>
    </EditorFrame>
  )
}
