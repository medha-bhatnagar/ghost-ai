"use client"

import { useId } from "react"

import { EditorDialog } from "@/components/editor/editor-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ProjectDialog } from "@/hooks/use-project-actions"

interface ProjectDialogsProps {
  dialog: ProjectDialog
  isOpen: boolean
  name: string
  roomId: string | null
  error: string | null
  isLoading: boolean
  canSubmit: boolean
  onNameChange: (name: string) => void
  onClose: () => void
  onSubmit: () => void
}

function getDialogCopy(dialog: ProjectDialog) {
  switch (dialog.type) {
    case "create":
      return {
        title: "Create Project",
        description: "Name your new architecture workspace.",
        submitLabel: "Create Project",
        loadingLabel: "Creating…",
      }
    case "rename":
      return {
        title: "Rename Project",
        description: `Current name: ${dialog.project.name}`,
        submitLabel: "Rename",
        loadingLabel: "Renaming…",
      }
    case "delete":
      return {
        title: "Delete Project",
        description: `Delete “${dialog.project.name}”? This action cannot be undone.`,
        submitLabel: "Delete Project",
        loadingLabel: "Deleting…",
      }
  }
}

export function ProjectDialogs({
  dialog,
  isOpen,
  name,
  roomId,
  error,
  isLoading,
  canSubmit,
  onNameChange,
  onClose,
  onSubmit,
}: ProjectDialogsProps) {
  const id = useId()
  const formId = `${id}-form`
  const nameId = `${id}-name`
  const copy = getDialogCopy(dialog)
  const isDelete = dialog.type === "delete"

  return (
    <EditorDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      // `true` focuses the name input on touch too, where the default would not.
      initialFocus={isDelete ? undefined : true}
      title={copy.title}
      description={
        <span className="wrap-anywhere">{copy.description}</span>
      }
      footer={
        <>
          <Button variant="outline" disabled={isLoading} onClick={onClose}>
            Cancel
          </Button>
          {isDelete ? (
            <Button
              variant="destructive"
              disabled={!canSubmit}
              onClick={onSubmit}
            >
              {isLoading ? copy.loadingLabel : copy.submitLabel}
            </Button>
          ) : (
            <Button type="submit" form={formId} disabled={!canSubmit}>
              {isLoading ? copy.loadingLabel : copy.submitLabel}
            </Button>
          )}
        </>
      }
    >
      {!isDelete && (
        <form
          id={formId}
          className="flex min-w-0 flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          <label htmlFor={nameId} className="font-medium text-copy-secondary">
            Project name
          </label>
          <Input
            id={nameId}
            value={name}
            readOnly={isLoading}
            autoComplete="off"
            onChange={(event) => onNameChange(event.target.value)}
          />
          {dialog.type === "create" && (
            <p className="text-xs wrap-anywhere text-copy-muted">
              Room ID:{" "}
              <span className="font-mono text-copy-secondary">
                {roomId ?? "—"}
              </span>
            </p>
          )}
        </form>
      )}
      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}
    </EditorDialog>
  )
}
