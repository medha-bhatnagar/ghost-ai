"use client"

import { useParams, useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { ApiError, sendRequest } from "@/lib/api-client"
import { buildRoomId, createRoomIdSuffix } from "@/lib/room-id"
import type { Project } from "@/types/project"

export type ProjectDialog =
  | { type: "create"; roomIdSuffix: string }
  | { type: "rename"; project: Project }
  | { type: "delete"; project: Project }

const ERROR_MESSAGES: Record<ProjectDialog["type"], string> = {
  create: "Could not create the project. Try again.",
  rename: "Could not rename the project. Try again.",
  delete: "Could not delete the project. Try again.",
}

const ID_CONFLICT_MESSAGE =
  "That room ID was already taken, so it has been changed. Try again."

export function useProjectActions() {
  const router = useRouter()
  const { roomId: activeProjectId } = useParams<{ roomId?: string }>()
  // Closing keeps `dialog`, so its content stays put during the exit animation.
  const [dialog, setDialog] = useState<ProjectDialog>({
    type: "create",
    roomIdSuffix: "",
  })
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, startTransition] = useTransition()

  const trimmedName = name.trim()
  const canSubmit = !isLoading && (dialog.type === "delete" || trimmedName !== "")
  const roomId =
    dialog.type === "create" && trimmedName
      ? buildRoomId(trimmedName, dialog.roomIdSuffix)
      : null

  function open(nextDialog: ProjectDialog) {
    setDialog(nextDialog)
    setName(nextDialog.type === "rename" ? nextDialog.project.name : "")
    setError(null)
    setIsOpen(true)
  }

  function close() {
    if (!isLoading) setIsOpen(false)
  }

  /** Saves the change. Returns the navigation to run next, if there is one. */
  async function save(): Promise<(() => void) | undefined> {
    switch (dialog.type) {
      case "create": {
        const id = buildRoomId(trimmedName, dialog.roomIdSuffix)
        await sendRequest("POST", "/api/projects", { id, name: trimmedName })
        return () => router.push(`/editor/${id}`)
      }
      case "rename":
        await sendRequest("PATCH", `/api/projects/${dialog.project.id}`, {
          name: trimmedName,
        })
        return
      case "delete":
        await sendRequest("DELETE", `/api/projects/${dialog.project.id}`)
        return dialog.project.id === activeProjectId
          ? () => router.replace("/editor")
          : undefined
    }
  }

  function submit() {
    if (!isOpen || !canSubmit) return

    setError(null)
    startTransition(async () => {
      try {
        const navigate = await save()
        // Keeps the dialog in its loading state until the new data is on screen.
        startTransition(() => {
          navigate?.()
          // Also needed after navigating, or going back shows the old list.
          router.refresh()
          setIsOpen(false)
        })
      } catch (error) {
        if (
          dialog.type === "create" &&
          error instanceof ApiError &&
          error.status === 409
        ) {
          // The same ID would fail again.
          setDialog({ type: "create", roomIdSuffix: createRoomIdSuffix() })
          setError(ID_CONFLICT_MESSAGE)
          return
        }
        setError(ERROR_MESSAGES[dialog.type])
      }
    })
  }

  return {
    dialog,
    isOpen,
    name,
    roomId,
    error,
    isLoading,
    canSubmit,
    setName,
    openCreate: () =>
      open({ type: "create", roomIdSuffix: createRoomIdSuffix() }),
    openRename: (project: Project) => open({ type: "rename", project }),
    openDelete: (project: Project) => open({ type: "delete", project }),
    close,
    submit,
  }
}
