import { act, renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { useCollaborators } from "@/hooks/use-collaborators"

import { deferred, json, stubApi } from "../support/api"

const bea = { id: "1", email: "bea@example.com", name: "Bea", imageUrl: null }
const cal = { id: "2", email: "cal@example.com", name: null, imageUrl: null }

describe("useCollaborators", () => {
  it("ignores a slow older list when a newer one has loaded", async () => {
    const slow = deferred<Response>()
    let loads = 0
    stubApi(() =>
      ++loads === 1 ? slow.promise : json(200, { collaborators: [bea, cal] })
    )
    const { result } = renderHook(() => useCollaborators("p1"))

    let firstLoad!: Promise<void>
    act(() => {
      firstLoad = result.current.load()
    })
    await act(() => result.current.load())
    await act(async () => {
      slow.resolve(json(200, { collaborators: [] }))
      await firstLoad
    })

    expect(result.current.collaborators).toEqual([bea, cal])
  })

  it("reports a failed load and clears the error on retry", async () => {
    let isDown = true
    stubApi(() => {
      if (isDown) throw new TypeError("Failed to fetch")
      return json(200, { collaborators: [bea] })
    })
    const { result } = renderHook(() => useCollaborators("p1"))

    await act(() => result.current.load())
    expect(result.current.hasLoadError).toBe(true)
    expect(result.current.collaborators).toBeNull()

    isDown = false
    await act(() => result.current.load())
    expect(result.current.hasLoadError).toBe(false)
    expect(result.current.collaborators).toEqual([bea])
  })

  it("runs one change at a time", async () => {
    const invite = deferred<Response>()
    const requests = stubApi(({ method }) =>
      method === "POST" ? invite.promise : json(200, { collaborators: [bea] })
    )
    const { result } = renderHook(() => useCollaborators("p1"))

    let firstInvite!: Promise<boolean>
    act(() => {
      firstInvite = result.current.invite("bea@example.com")
    })
    await waitFor(() =>
      expect(result.current.pendingAction).toEqual({ type: "invite" })
    )
    expect(await result.current.remove("2")).toBe(false)

    await act(async () => {
      invite.resolve(json(201, {}))
      expect(await firstInvite).toBe(true)
    })
    expect(requests.map(({ method }) => method)).toEqual(["POST", "GET"])
    expect(result.current.pendingAction).toBeNull()
  })

  it.each([
    [409, "This person already has access"],
    [500, "Could not add this person. Try again."],
  ])("shows a useful message for a %i", async (status, message) => {
    stubApi(() => json(status, { error: "This person already has access" }))
    const { result } = renderHook(() => useCollaborators("p1"))

    await act(async () => {
      expect(await result.current.invite("bea@example.com")).toBe(false)
    })
    expect(result.current.error).toBe(message)
  })
})
