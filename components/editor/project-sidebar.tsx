"use client"

import { Plus, X } from "lucide-react"

import { ProjectList } from "@/components/editor/project-list"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/project"

interface ProjectSidebarProps {
  isOpen: boolean
  ownedProjects: Project[]
  sharedProjects: Project[]
  activeProjectId?: string
  onClose: () => void
  onCreateProject: () => void
  onRenameProject: (project: Project) => void
  onDeleteProject: (project: Project) => void
}

export function ProjectSidebar({
  isOpen,
  ownedProjects,
  sharedProjects,
  activeProjectId,
  onClose,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
}: ProjectSidebarProps) {
  const tabs = [
    {
      value: "my-projects",
      label: "My Projects",
      emptyMessage: "No projects yet",
      projects: ownedProjects,
      isOwned: true,
    },
    {
      value: "shared",
      label: "Shared",
      emptyMessage: "No shared projects yet",
      projects: sharedProjects,
      isOwned: false,
    },
  ]

  const isActiveShared = sharedProjects.some(
    (project) => project.id === activeProjectId
  )

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-30 bg-background/70 transition-opacity duration-200 ease-out motion-reduce:transition-none md:hidden",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      {/* `top-17` clears the h-14 EditorNavbar plus the same gap used on the other sides. */}
      <aside
        aria-label="Projects"
        inert={!isOpen}
        className={cn(
          "fixed top-17 bottom-3 left-3 z-40 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col rounded-2xl border border-surface-border bg-surface/95 shadow-xl backdrop-blur-md transition-transform duration-200 ease-out motion-reduce:transition-none",
          isOpen ? "translate-x-0" : "-translate-x-[calc(100%+1.5rem)]"
        )}
      >
        <div className="flex items-center justify-between border-b border-surface-border py-3 pr-3 pl-4">
          <h2 className="text-sm font-semibold text-copy-primary">Projects</h2>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close sidebar"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>

        <Tabs
          defaultValue={isActiveShared ? "shared" : "my-projects"}
          className="min-h-0 flex-1 p-3"
        >
          <TabsList className="w-full">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent
              key={tab.value}
              value={tab.value}
              className="min-h-0 overflow-y-auto"
            >
              {tab.projects.length > 0 ? (
                <ProjectList
                  projects={tab.projects}
                  isOwned={tab.isOwned}
                  activeProjectId={activeProjectId}
                  onRename={onRenameProject}
                  onDelete={onDeleteProject}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-copy-muted">
                  {tab.emptyMessage}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>

        <div className="border-t border-surface-border p-3">
          <Button className="w-full" onClick={onCreateProject}>
            <Plus data-icon="inline-start" />
            New Project
          </Button>
        </div>
      </aside>
    </>
  )
}
