"use client"

import type { ComponentProps, ReactNode } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface EditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialFocus?: ComponentProps<typeof DialogContent>["initialFocus"]
  title: ReactNode
  description?: ReactNode
  footer?: ReactNode
  children?: ReactNode
}

export function EditorDialog({
  open,
  onOpenChange,
  initialFocus,
  title,
  description,
  footer,
  children,
}: EditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
      <DialogContent
        initialFocus={initialFocus}
        className="gap-6 rounded-3xl bg-surface p-6 text-copy-primary ring-surface-border sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && (
            <DialogDescription className="text-copy-muted">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>
        {children}
        {footer && (
          <DialogFooter className="-mx-6 -mb-6 rounded-b-3xl border-surface-border bg-elevated px-6">
            {footer}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
