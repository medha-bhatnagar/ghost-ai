"use client"

import { useRef, useState } from "react"

import { ApiError, sendRequest } from "@/lib/api-client"
import type { Collaborator } from "@/types/collaborator"

type PendingAction = { type: "invite" } | { type: "remove"; id: string }

function getErrorMessage(error: unknown, fallback: string) {
  // 4xx messages tell the user what to change; other errors do not.
  return error instanceof ApiError && error.status < 500
    ? error.message
    : fallback
}

export function useCollaborators(projectId: string) {
  const url = `/api/projects/${projectId}/collaborators`
  /** Null until the first load finishes. */
  const [collaborators, setCollaborators] = useState<Collaborator[] | null>(
    null
  )
  const [hasLoadError, setHasLoadError] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const latestLoad = useRef(0)

  async function load() {
    // A slow older response must not replace a newer list.
    const loadId = ++latestLoad.current
    setHasLoadError(false)
    try {
      const response = await sendRequest("GET", url)
      const data: { collaborators: Collaborator[] } = await response.json()
      if (loadId === latestLoad.current) setCollaborators(data.collaborators)
    } catch {
      if (loadId === latestLoad.current) setHasLoadError(true)
    }
  }

  /** Runs one change at a time. Returns whether it was saved. */
  async function run(
    action: PendingAction,
    request: () => Promise<unknown>,
    fallbackError: string
  ) {
    if (pendingAction) return false

    setPendingAction(action)
    setError(null)
    try {
      await request()
      await load()
      return true
    } catch (requestError) {
      setError(getErrorMessage(requestError, fallbackError))
      return false
    } finally {
      setPendingAction(null)
    }
  }

  return {
    collaborators,
    hasLoadError,
    error,
    pendingAction,
    load,
    clearError: () => setError(null),
    invite: (email: string) =>
      run(
        { type: "invite" },
        () => sendRequest("POST", url, { email }),
        "Could not add this person. Try again."
      ),
    remove: (id: string) =>
      run(
        { type: "remove", id },
        () => sendRequest("DELETE", `${url}/${id}`),
        "Could not remove this person. Try again."
      ),
  }
}
