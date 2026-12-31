import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { EditorShell } from "@/components/editor/editor-shell"

import { deferred, json, stubApi } from "../support/api"
import { params, router } from "../support/router"

const orders = { id: "orders-1", name: "Orders" }
const shared = { id: "shared-1", name: "Shared Thing" }

async function renderShell() {
  const user = userEvent.setup()
  render(<EditorShell ownedProjects={[orders]} sharedProjects={[shared]} />)
  await user.click(screen.getByRole("button", { name: "Open sidebar" }))
  return user
}

async function openCreateDialog() {
  const user = await renderShell()
  await user.click(screen.getAllByRole("button", { name: "New Project" })[0])
  return { user, dialog: within(await screen.findByRole("dialog")) }
}

/** Answers a create the way the API does. */
function created({ body }: { body: unknown }) {
  return json(201, { project: body })
}

function getPreviewedId(dialog: ReturnType<typeof within>) {
  return dialog.getByText(/^Room ID:/).textContent!.replace("Room ID: ", "")
}

describe("creating a project", () => {
  it("cannot be submitted with a blank name", async () => {
    const { user, dialog } = await openCreateDialog()
    const submit = dialog.getByRole("button", { name: "Create Project" })

    expect(submit).toBeDisabled()
    await user.type(dialog.getByLabelText("Project name"), "   ")
    expect(submit).toBeDisabled()
  })

  it("sends the trimmed name and previewed ID, then opens the project", async () => {
    const requests = stubApi(created)
    const { user, dialog } = await openCreateDialog()

    await user.type(dialog.getByLabelText("Project name"), " Cafe Orders ")
    const id = getPreviewedId(dialog)
    expect(id).toMatch(/^cafe-orders-[0-9a-f]{8}$/)
    await user.keyboard("{Enter}")

    await waitFor(() => expect(router.push).toHaveBeenCalledWith(`/editor/${id}`))
    expect(requests).toEqual([
      { method: "POST", url: "/api/projects", body: { id, name: "Cafe Orders" } },
    ])
    expect(router.refresh).toHaveBeenCalled()
  })

  it("shows progress and ignores a second submit", async () => {
    const response = deferred<Response>()
    const requests = stubApi(() => response.promise)
    const { user, dialog } = await openCreateDialog()

    await user.type(dialog.getByLabelText("Project name"), "Once{Enter}{Enter}")

    expect(await dialog.findByRole("button", { name: "Creating…" })).toBeDisabled()
    response.resolve(json(201, { project: { id: "once-1", name: "Once" } }))
    await waitFor(() => expect(router.push).toHaveBeenCalled())
    expect(requests).toHaveLength(1)
  })

  it("keeps the name and the ID after a network failure", async () => {
    stubApi(() => {
      throw new TypeError("Failed to fetch")
    })
    const { user, dialog } = await openCreateDialog()
    await user.type(dialog.getByLabelText("Project name"), "Kept")
    const id = getPreviewedId(dialog)
    await user.keyboard("{Enter}")

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Could not create the project. Try again."
    )
    expect(dialog.getByLabelText("Project name")).toHaveValue("Kept")
    // The same ID lets the API recognise a retry of a create that was saved.
    expect(getPreviewedId(dialog)).toBe(id)
    expect(router.push).not.toHaveBeenCalled()
  })

  it.each(["Foo!", "Bar"])(
    "saves the name %s when it was typed after a lost response",
    async (newName) => {
      let savedId: unknown
      const requests = stubApi(({ method, body }) => {
        const { id, name } = body as { id: string; name: string }
        if (method === "PATCH") return json(200, { project: { id: savedId, name } })
        if (id === savedId) return json(200, { project: { id, name: "Foo" } })
        // The first create is saved, but its response never arrives.
        savedId = id
        throw new TypeError("Failed to fetch")
      })
      const { user, dialog } = await openCreateDialog()
      const input = dialog.getByLabelText("Project name")
      await user.type(input, "Foo{Enter}")
      await dialog.findByRole("alert")

      await user.clear(input)
      await user.type(input, newName)
      expect(getPreviewedId(dialog)).toBe(savedId)
      await user.keyboard("{Enter}")

      await waitFor(() =>
        expect(router.push).toHaveBeenCalledWith(`/editor/${savedId}`)
      )
      expect(requests.slice(1)).toEqual([
        {
          method: "POST",
          url: "/api/projects",
          body: { id: savedId, name: newName },
        },
        {
          method: "PATCH",
          url: `/api/projects/${savedId}`,
          body: { name: newName },
        },
      ])
    }
  )

  it("stays open when the edited name cannot be saved", async () => {
    stubApi(({ method, body }) =>
      method === "PATCH"
        ? json(500, { error: "Down" })
        : json(200, { project: { id: (body as { id: string }).id, name: "Old" } })
    )
    const { user, dialog } = await openCreateDialog()
    await user.type(dialog.getByLabelText("Project name"), "New{Enter}")

    expect(await dialog.findByRole("alert")).toHaveTextContent("Try again")
    expect(dialog.getByLabelText("Project name")).toHaveValue("New")
    expect(router.push).not.toHaveBeenCalled()
  })

  it("picks a new ID after a conflict, so a retry can succeed", async () => {
    let takenId: unknown
    const requests = stubApi((request) => {
      const { id } = request.body as { id: string }
      takenId ??= id
      return id === takenId ? json(409, { error: "Taken" }) : created(request)
    })
    const { user, dialog } = await openCreateDialog()
    await user.type(dialog.getByLabelText("Project name"), "Taken{Enter}")

    expect(await dialog.findByRole("alert")).toHaveTextContent("already taken")
    expect(dialog.getByLabelText("Project name")).toHaveValue("Taken")
    const newId = getPreviewedId(dialog)
    expect(newId).not.toBe(takenId)

    await user.click(dialog.getByRole("button", { name: "Create Project" }))
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(`/editor/${newId}`)
    )
    expect(requests).toHaveLength(2)
  })
})

describe("renaming a project", () => {
  it("starts with the current name and saves the new one", async () => {
    const requests = stubApi(() => json(200, {}))
    const user = await renderShell()
    await user.click(screen.getByRole("button", { name: "Rename Orders" }))
    const input = await screen.findByLabelText("Project name")
    expect(input).toHaveValue("Orders")

    await user.clear(input)
    await user.type(input, "Billing{Enter}")

    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
    expect(requests).toEqual([
      { method: "PATCH", url: "/api/projects/orders-1", body: { name: "Billing" } },
    ])
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })
})

describe("deleting a project", () => {
  async function deleteOrders() {
    stubApi(() => new Response(null, { status: 204 }))
    const user = await renderShell()
    await user.click(screen.getByRole("button", { name: "Delete Orders" }))
    const dialog = within(await screen.findByRole("dialog"))
    expect(dialog.getByText(/Delete “Orders”\?/)).toBeInTheDocument()
    await user.click(dialog.getByRole("button", { name: "Delete Project" }))
    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  }

  it("leaves the workspace when the open project is deleted", async () => {
    params.current = { roomId: "orders-1" }
    await deleteOrders()
    expect(router.replace).toHaveBeenCalledWith("/editor")
  })

  it("stays on the page when another project is deleted", async () => {
    params.current = { roomId: "other-1" }
    await deleteOrders()
    expect(router.replace).not.toHaveBeenCalled()
  })
})

describe("the project sidebar", () => {
  it("offers rename and delete for owned projects only", async () => {
    const user = await renderShell()
    expect(screen.getByRole("link", { name: "Orders" })).toHaveAttribute(
      "href",
      "/editor/orders-1"
    )

    await user.click(screen.getByRole("tab", { name: "Shared" }))
    expect(
      await screen.findByRole("link", { name: "Shared Thing" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^(Rename|Delete) / })).toBeNull()
  })

  it("shows an empty state for each tab", async () => {
    const user = userEvent.setup()
    render(<EditorShell ownedProjects={[]} sharedProjects={[]} />)
    await user.click(screen.getByRole("button", { name: "Open sidebar" }))

    expect(screen.getByText("No projects yet")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Shared" }))
    expect(await screen.findByText("No shared projects yet")).toBeInTheDocument()
  })
})
