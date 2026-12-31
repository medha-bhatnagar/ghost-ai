"use client"

import { Share2 } from "lucide-react"
import { useId, useRef, useState } from "react"

import { CollaboratorList } from "@/components/editor/collaborator-list"
import { CopyLinkButton } from "@/components/editor/copy-link-button"
import { EditorDialog } from "@/components/editor/editor-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCollaborators } from "@/hooks/use-collaborators"
import type { Project } from "@/types/project"

interface ShareDialogProps {
  project: Project
  isOwner: boolean
}

/** The navbar's Share button and the dialog it opens. */
export function ShareDialog({ project, isOwner }: ShareDialogProps) {
  const id = useId()
  const emailId = `${id}-email`
  const errorId = `${id}-error`
  const emailRef = useRef<HTMLInputElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [copyFailed, setCopyFailed] = useState(false)
  const {
    collaborators,
    hasLoadError,
    error,
    pendingAction,
    load,
    clearError,
    invite,
    remove,
  } = useCollaborators(project.id)

  function open() {
    setEmail("")
    setCopyFailed(false)
    clearError()
    setIsOpen(true)
    void load()
  }

  return (
    <>
      <Button variant="outline" onClick={open}>
        <Share2 data-icon="inline-start" />
        Share
      </Button>
      <EditorDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        initialFocus={isOwner ? emailRef : undefined}
        title="Share Project"
        description={
          <span className="wrap-anywhere">
            {isOwner
              ? `Invite people to “${project.name}” by email, then send them the link.`
              : `People with access to “${project.name}”. Only the owner can make changes.`}
          </span>
        }
        footer={
          isOwner && (
            <CopyLinkButton
              path={`/editor/${project.id}`}
              onError={() => setCopyFailed(true)}
            />
          )
        }
      >
        {isOwner && (
          <form
            noValidate
            className="flex min-w-0 flex-col gap-2"
            onSubmit={async (event) => {
              event.preventDefault()
              if (await invite(email)) setEmail("")
            }}
          >
            <label htmlFor={emailId} className="font-medium text-copy-secondary">
              Email address
            </label>
            <div className="flex gap-2">
              <Input
                ref={emailRef}
                id={emailId}
                type="email"
                value={email}
                placeholder="name@example.com"
                autoComplete="off"
                readOnly={pendingAction?.type === "invite"}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => {
                  setEmail(event.target.value)
                  clearError()
                }}
              />
              <Button
                type="submit"
                disabled={pendingAction !== null || email.trim() === ""}
              >
                {pendingAction?.type === "invite" ? "Inviting…" : "Invite"}
              </Button>
            </div>
          </form>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-error">
            {error}
          </p>
        )}
        {copyFailed && (
          <p role="alert" className="text-error">
            Could not copy the link. Copy it from the address bar.
          </p>
        )}
        <section className="flex min-w-0 flex-col gap-2">
          <h3 className="font-medium text-copy-secondary">Collaborators</h3>
          {hasLoadError && (
            <div role="alert" className="flex items-center gap-3 text-error">
              Could not load collaborators.
              <Button variant="outline" size="sm" onClick={load}>
                Try again
              </Button>
            </div>
          )}
          {collaborators === null && !hasLoadError && (
            <p role="status" className="text-copy-muted">
              Loading…
            </p>
          )}
          {collaborators?.length === 0 && (
            <p className="text-copy-muted">No collaborators yet.</p>
          )}
          {collaborators && collaborators.length > 0 && (
            <div className="max-h-64 overflow-y-auto">
              <CollaboratorList
                collaborators={collaborators}
                removingId={
                  pendingAction?.type === "remove" ? pendingAction.id : null
                }
                isDisabled={pendingAction !== null}
                onRemove={
                  isOwner
                    ? async ({ id: collaboratorId }) => {
                        // The clicked button is gone, so keep focus in the dialog.
                        if (await remove(collaboratorId)) {
                          emailRef.current?.focus()
                        }
                      }
                    : undefined
                }
              />
            </div>
          )}
        </section>
      </EditorDialog>
    </>
  )
}
