import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { CopyLinkButton } from "@/components/editor/copy-link-button"
import { ShareDialog } from "@/components/editor/share-dialog"

import { json, stubApi } from "../support/api"

const project = { id: "orders-1", name: "Orders" }
const bea = { id: "1", email: "bea@example.com", name: "Bea", imageUrl: null }
const cal = { id: "2", email: "cal@example.com", name: null, imageUrl: null }

async function openDialog(isOwner: boolean) {
  const user = userEvent.setup()
  render(<ShareDialog project={project} isOwner={isOwner} />)
  await user.click(screen.getByRole("button", { name: "Share" }))
  return { user, dialog: within(await screen.findByRole("dialog")) }
}

describe("ShareDialog", () => {
  it("shows a collaborator the list and no controls", async () => {
    stubApi(() => json(200, { collaborators: [bea, cal] }))
    const { dialog } = await openDialog(false)

    expect(await dialog.findByText("Bea")).toBeInTheDocument()
    expect(dialog.getByText("cal@example.com")).toBeInTheDocument()
    expect(dialog.queryByRole("textbox")).toBeNull()
    expect(dialog.getAllByRole("button")).toEqual([
      dialog.getByRole("button", { name: "Close" }),
    ])
  })

  it("lets an owner invite and remove people", async () => {
    let collaborators: object[] = []
    const requests = stubApi(({ method }) => {
      if (method === "POST") collaborators = [bea]
      if (method === "DELETE") collaborators = []
      return method === "GET" ? json(200, { collaborators }) : json(200, {})
    })
    const { user, dialog } = await openDialog(true)
    expect(await dialog.findByText("No collaborators yet.")).toBeInTheDocument()

    const input = dialog.getByLabelText("Email address")
    await user.type(input, "bea@example.com{Enter}")
    expect(await dialog.findByText("Bea")).toBeInTheDocument()
    await waitFor(() => expect(input).toHaveValue(""))

    await user.click(dialog.getByRole("button", { name: "Remove Bea" }))
    expect(await dialog.findByText("No collaborators yet.")).toBeInTheDocument()

    const url = "/api/projects/orders-1/collaborators"
    expect(requests.filter(({ method }) => method !== "GET")).toEqual([
      { method: "POST", url, body: { email: "bea@example.com" } },
      { method: "DELETE", url: `${url}/1`, body: undefined },
    ])
  })

  it("keeps a rejected email and clears the error on the next edit", async () => {
    stubApi(({ method }) =>
      method === "GET"
        ? json(200, { collaborators: [] })
        : json(400, { error: "Enter a valid email address" })
    )
    const { user, dialog } = await openDialog(true)
    const input = dialog.getByLabelText("Email address")

    await user.type(input, "nope{Enter}")
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Enter a valid email address"
    )
    expect(input).toHaveValue("nope")

    await user.type(input, "@")
    expect(dialog.queryByRole("alert")).toBeNull()
  })

  it("offers a retry when the list does not load", async () => {
    let isDown = true
    stubApi(() =>
      isDown ? json(500, {}) : json(200, { collaborators: [bea] })
    )
    const { user, dialog } = await openDialog(true)
    const retry = await dialog.findByRole("button", { name: "Try again" })

    isDown = false
    await user.click(retry)
    expect(await dialog.findByText("Bea")).toBeInTheDocument()
    expect(dialog.queryByRole("alert")).toBeNull()
  })
})

describe("CopyLinkButton", () => {
  function stubClipboard(writeText: (text: string) => Promise<void>) {
    vi.stubGlobal("navigator", { clipboard: { writeText } })
  }

  it("copies the full URL and shows temporary feedback", async () => {
    const writeText = vi.fn(async () => {})
    stubClipboard(writeText)
    vi.useFakeTimers()
    try {
      render(<CopyLinkButton path="/editor/orders-1" onError={vi.fn()} />)
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }))
      await vi.waitFor(() => screen.getByRole("button", { name: "Copied!" }))
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/editor/orders-1`
      )
      await vi.waitFor(() => screen.getByRole("button", { name: "Copy link" }), {
        timeout: 3000,
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it("reports a blocked clipboard", async () => {
    stubClipboard(() => Promise.reject(new Error("Not allowed")))
    const onError = vi.fn()
    render(<CopyLinkButton path="/editor/orders-1" onError={onError} />)

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }))

    await waitFor(() => expect(onError).toHaveBeenCalledOnce())
    expect(screen.queryByText("Copied!")).toBeNull()
  })
})
