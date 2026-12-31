import { X } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import type { Collaborator } from "@/types/collaborator"

interface CollaboratorListProps {
  collaborators: Collaborator[]
  removingId: string | null
  isDisabled: boolean
  /** Leave out for a read-only list. */
  onRemove?: (collaborator: Collaborator) => void
}

export function CollaboratorList({
  collaborators,
  removingId,
  isDisabled,
  onRemove,
}: CollaboratorListProps) {
  return (
    <ul aria-label="Collaborators" className="flex flex-col gap-1">
      {collaborators.map((collaborator) => {
        const { id, email, name, imageUrl } = collaborator
        return (
          <li key={id} className="flex min-w-0 items-center gap-3 py-1">
            <Avatar>
              {imageUrl && <AvatarImage src={imageUrl} alt="" />}
              <AvatarFallback className="uppercase" aria-hidden>
                {(name ?? email).charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              {name && (
                <p className="truncate font-medium text-copy-primary">{name}</p>
              )}
              <p
                title={email}
                className={
                  name
                    ? "truncate text-xs text-copy-muted"
                    : "truncate text-copy-primary"
                }
              >
                {email}
              </p>
            </div>
            {onRemove && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${name ?? email}`}
                aria-busy={removingId === id}
                disabled={isDisabled}
                onClick={() => onRemove(collaborator)}
              >
                <X />
              </Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
