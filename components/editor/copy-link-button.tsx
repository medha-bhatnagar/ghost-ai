"use client"

import { Check, Link2 } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"

const FEEDBACK_MS = 2000

interface CopyLinkButtonProps {
  path: string
  onError: () => void
}

export function CopyLinkButton({ path, onError }: CopyLinkButtonProps) {
  // Counts copies, so copying again restarts the feedback.
  const [copyCount, setCopyCount] = useState(0)
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    if (copyCount === 0) return
    const timeout = setTimeout(() => setIsCopied(false), FEEDBACK_MS)
    return () => clearTimeout(timeout)
  }, [copyCount])

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      setIsCopied(true)
      setCopyCount((count) => count + 1)
    } catch {
      onError()
    }
  }

  return (
    <Button variant="outline" onClick={copy}>
      {isCopied ? (
        <Check data-icon="inline-start" className="text-success" />
      ) : (
        <Link2 data-icon="inline-start" />
      )}
      <span aria-live="polite">{isCopied ? "Copied!" : "Copy link"}</span>
    </Button>
  )
}
