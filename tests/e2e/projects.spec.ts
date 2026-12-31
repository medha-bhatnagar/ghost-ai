import { editor, expect, test } from "./support/fixtures"

test("create, reopen, rename and delete a project", async ({ signIn }) => {
  const { page } = await signIn()
  const { dialog, projectName, sidebar, openSidebar } = editor(page)

  await page.goto("/editor")
  await page.getByRole("main").getByRole("button", { name: "New Project" }).click()
  await dialog.getByLabel("Project name").fill("Café Orders")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/editor\/cafe-orders-[0-9a-f]{8}$/)
  await expect(projectName).toHaveText("Café Orders")

  await page.reload()
  await expect(projectName).toHaveText("Café Orders")

  await openSidebar()
  await expect(sidebar.getByRole("link", { name: "Café Orders" })).toHaveAttribute(
    "aria-current",
    "page"
  )
  await sidebar.getByRole("button", { name: "Rename Café Orders" }).click()
  await dialog.getByLabel("Project name").fill("Billing")
  await page.keyboard.press("Enter")
  await expect(dialog).toBeHidden()
  await expect(projectName).toHaveText("Billing")

  await sidebar.getByRole("button", { name: "Delete Billing" }).click()
  await dialog.getByRole("button", { name: "Delete Project" }).click()
  await expect(page).toHaveURL("/editor")
  // The URL changes before the page does, so wait for the page itself.
  await expect(page.getByRole("heading", { name: "Create a project" })).toBeVisible()
  await openSidebar()
  await expect(sidebar.getByText("No projects yet")).toBeInViewport()
})

test("the list includes a new project after going back", async ({ signIn }) => {
  const { page } = await signIn()
  const { dialog, projectName, sidebar, openSidebar } = editor(page)
  await page.goto("/editor")
  await page.getByRole("main").getByRole("button", { name: "New Project" }).click()
  await dialog.getByLabel("Project name").fill("Orders")
  await page.keyboard.press("Enter")
  await expect(projectName).toHaveText("Orders")

  await page.goBack()
  // The URL changes before the page does, so wait for the page itself.
  await expect(page.getByRole("heading", { name: "Create a project" })).toBeVisible()
  await openSidebar()
  await expect(sidebar.getByRole("link", { name: "Orders" })).toBeInViewport()
})

test("switch between projects from the sidebar", async ({ signIn }) => {
  const { page, createProject } = await signIn()
  const first = await createProject("First")
  const second = await createProject("Second")
  const { projectName, sidebar, openSidebar } = editor(page)

  await page.goto(`/editor/${first.id}`)
  await openSidebar()
  await sidebar.getByRole("link", { name: "Second" }).click()

  await expect(page).toHaveURL(`/editor/${second.id}`)
  await expect(projectName).toHaveText("Second")
})

test("retry after a lost response opens the saved project", async ({ signIn }) => {
  const { page, request } = await signIn()
  const { dialog, projectName } = editor(page)
  // The server saves the project, but the browser never hears about it.
  await page.route(
    "**/api/projects",
    async (route) => {
      await route.fetch()
      await route.abort()
    },
    { times: 1 }
  )

  await page.goto("/editor")
  await page.getByRole("main").getByRole("button", { name: "New Project" }).click()
  await dialog.getByLabel("Project name").fill("Orders")
  await page.keyboard.press("Enter")
  await expect(dialog.getByRole("alert")).toHaveText(
    "Could not create the project. Try again."
  )
  await dialog.getByRole("button", { name: "Create Project" }).click()

  await expect(projectName).toHaveText("Orders")
  const { projects } = await (await request.get("/api/projects")).json()
  expect(projects).toHaveLength(1)
})

test("retry after an ID conflict creates the project", async ({ signIn }) => {
  const [{ page }, other] = [await signIn(), await signIn()]
  const { dialog, projectName } = editor(page)
  await page.goto("/editor")
  await page.getByRole("main").getByRole("button", { name: "New Project" }).click()
  await dialog.getByLabel("Project name").fill("Orders")
  const preview = await dialog.getByText(/^Room ID:/).innerText()
  const id = preview.replace("Room ID: ", "")
  const taken = await other.request.post("/api/projects", {
    data: { id, name: "Not yours" },
  })
  expect(taken.status()).toBe(201)

  await dialog.getByRole("button", { name: "Create Project" }).click()
  await expect(dialog.getByRole("alert")).toContainText("already taken")
  await dialog.getByRole("button", { name: "Create Project" }).click()

  await expect(projectName).toHaveText("Orders")
  await expect(page).not.toHaveURL(`/editor/${id}`)
})

test("on a phone, a long project name leaves every navbar button usable", async ({
  signIn,
}) => {
  const { page, createProject } = await signIn()
  await page.setViewportSize({ width: 390, height: 844 })
  const project = await createProject("A very long project name ".repeat(5))
  const { navbar, sidebar, openSidebar } = editor(page)
  await page.goto(`/editor/${project.id}`)

  for (const name of ["Open sidebar", "Share", "Open AI sidebar"]) {
    await expect(navbar.getByRole("button", { name })).toBeInViewport({ ratio: 1 })
  }

  await openSidebar()
  await expect(sidebar.getByRole("button", { name: "New Project" })).toBeInViewport()
  // Tapping outside closes it.
  await page.mouse.click(380, 500)
  await expect(sidebar).not.toBeInViewport()
})

test("retrying after a lost response keeps one project with the edited name", async ({
  signIn,
}) => {
  const { page, request } = await signIn()
  const { dialog, projectName } = editor(page)
  // The server saves the project, but the browser never gets the answer.
  await page.route(
    "/api/projects",
    async (route) => {
      await route.fetch()
      await route.abort()
    },
    { times: 1 }
  )

  await page.goto("/editor")
  await page.getByRole("main").getByRole("button", { name: "New Project" }).click()
  await dialog.getByLabel("Project name").fill("Foo")
  await page.keyboard.press("Enter")
  await expect(dialog.getByRole("alert")).toBeVisible()

  await dialog.getByLabel("Project name").fill("Bar")
  await page.keyboard.press("Enter")

  await expect(projectName).toHaveText("Bar")
  const { projects } = await (await request.get("/api/projects")).json()
  expect(projects.map(({ name }: { name: string }) => name)).toEqual(["Bar"])
})
