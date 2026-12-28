"use client"

import { useState } from "react"

import { MOCK_PROJECTS } from "@/lib/mock-projects"
import type { Project } from "@/types/project"

export type ProjectDialog =
  | { type: "create" }
  | { type: "rename"; project: Project }
  | { type: "delete"; project: Project }

const MOCK_REQUEST_MS = 400

function applyDialog(
  projects: Project[],
  dialog: ProjectDialog,
  name: string
): Project[] {
  switch (dialog.type) {
    case "create":
      return [{ id: crypto.randomUUID(), name, role: "owner" }, ...projects]
    case "rename":
      return projects.map((project) =>
        project.id === dialog.project.id ? { ...project, name } : project
      )
    case "delete":
      return projects.filter((project) => project.id !== dialog.project.id)
  }
}

export function useProjectDialogs() {
  const [projects, setProjects] = useState(MOCK_PROJECTS)
  // Closing keeps `dialog`, so its content stays put during the exit animation.
  const [dialog, setDialog] = useState<ProjectDialog>({ type: "create" })
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const canSubmit =
    !isLoading && (dialog.type === "delete" || name.trim() !== "")

  function open(nextDialog: ProjectDialog) {
    setDialog(nextDialog)
    setName(nextDialog.type === "rename" ? nextDialog.project.name : "")
    setIsOpen(true)
  }

  function close() {
    if (!isLoading) setIsOpen(false)
  }

  async function submit() {
    if (!isOpen || !canSubmit) return

    setIsLoading(true)
    // Stands in for the project API; changes live in memory until reload.
    await new Promise((resolve) => setTimeout(resolve, MOCK_REQUEST_MS))
    setProjects((current) => applyDialog(current, dialog, name.trim()))
    setIsLoading(false)
    setIsOpen(false)
  }

  return {
    projects,
    dialog,
    isOpen,
    name,
    isLoading,
    canSubmit,
    setName,
    openCreate: () => open({ type: "create" }),
    openRename: (project: Project) => open({ type: "rename", project }),
    openDelete: (project: Project) => open({ type: "delete", project }),
    close,
    submit,
  }
}
