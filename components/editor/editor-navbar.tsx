"use client"

import { UserButton } from "@clerk/nextjs"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"

interface EditorNavbarProps {
  isSidebarOpen: boolean
  onToggleSidebar: () => void
  projectName?: string
  actions?: ReactNode
}

export function EditorNavbar({
  isSidebarOpen,
  onToggleSidebar,
  projectName,
  actions,
}: EditorNavbarProps) {
  const ToggleIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen

  return (
    <header className="grid h-14 shrink-0 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3 border-b border-surface-border bg-surface px-3">
      <div className="flex items-center justify-self-start">
        <Button
          variant="ghost"
          size="icon"
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
          onClick={onToggleSidebar}
        >
          <ToggleIcon className="size-5" />
        </Button>
      </div>
      <div className="flex min-w-0 max-w-full items-center justify-self-center">
        {projectName && (
          <h1
            title={projectName}
            className="truncate text-sm font-medium text-copy-primary"
          >
            {projectName}
          </h1>
        )}
      </div>
      <div className="flex items-center gap-2 justify-self-end">
        {actions}
        <UserButton />
      </div>
    </header>
  )
}
