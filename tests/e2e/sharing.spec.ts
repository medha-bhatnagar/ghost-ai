import { editor, expect, test } from "./support/fixtures"

test("share a project, then take access away", async ({ signIn }) => {
  const owner = await signIn()
  const bea = await signIn({ emailPrefix: "bea", firstName: "Bea", lastName: "Brown" })
  const project = await owner.createProject("Orders")
  const url = `/editor/${project.id}`

  await bea.page.goto(url)
  await expect(editor(bea.page).accessDenied).toBeVisible()

  await owner.page.goto(url)
  const ownerEditor = editor(owner.page)
  await ownerEditor.openShareDialog()
  await expect(ownerEditor.dialog.getByText("No collaborators yet.")).toBeVisible()
  await ownerEditor.dialog.getByLabel("Email address").fill(bea.email.toUpperCase())
  await owner.page.keyboard.press("Enter")
  await expect(ownerEditor.dialog.getByRole("listitem")).toContainText("Bea Brown")

  // Bea finds the project under Shared, and can look but not manage.
  const beaEditor = editor(bea.page)
  await bea.page.goto("/editor")
  await beaEditor.openSidebar()
  await beaEditor.sidebar.getByRole("tab", { name: "Shared" }).click()
  await expect(beaEditor.sidebar.getByRole("button", { name: /^Delete / })).toHaveCount(0)
  await beaEditor.sidebar.getByRole("link", { name: "Orders" }).click()
  await expect(beaEditor.projectName).toHaveText("Orders")
  await beaEditor.openShareDialog()
  await expect(beaEditor.dialog.getByText(bea.email)).toBeVisible()
  await expect(beaEditor.dialog.getByRole("textbox")).toHaveCount(0)
  await expect(beaEditor.dialog.getByRole("button", { name: /^Remove / })).toHaveCount(0)

  await ownerEditor.dialog.getByRole("button", { name: "Remove Bea Brown" }).click()
  await expect(ownerEditor.dialog.getByText("No collaborators yet.")).toBeVisible()
  await bea.page.reload()
  await expect(beaEditor.accessDenied).toBeVisible()
})

test("explains why an invite was rejected", async ({ signIn }) => {
  const { page, email, createProject } = await signIn()
  const project = await createProject("Orders")
  const { dialog, openShareDialog } = editor(page)
  await page.goto(`/editor/${project.id}`)
  await openShareDialog()

  await dialog.getByLabel("Email address").fill("nope")
  await page.keyboard.press("Enter")
  await expect(dialog.getByRole("alert")).toHaveText("Enter a valid email address")

  await dialog.getByLabel("Email address").fill(email)
  await page.keyboard.press("Enter")
  await expect(dialog.getByRole("alert")).toHaveText("You already own this project")
})

test("copies a link that opens the project", async ({ signIn }) => {
  const { page, createProject } = await signIn()
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  const project = await createProject("Orders")
  const { dialog, projectName, openShareDialog } = editor(page)
  await page.goto(`/editor/${project.id}`)
  await openShareDialog()

  await dialog.getByRole("button", { name: "Copy link" }).click()
  await expect(dialog.getByRole("button", { name: "Copied!" })).toBeVisible()
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()))
  await expect(projectName).toHaveText("Orders")
})

test("hides projects from people without access", async ({ signIn }) => {
  const owner = await signIn()
  const unverified = await signIn({ isVerified: false })
  const project = await owner.createProject("Top Secret")
  const invite = await owner.request.post(
    `/api/projects/${project.id}/collaborators`,
    { data: { email: unverified.email } }
  )
  expect(invite.status()).toBe(201)

  // An invited address counts only once it is verified.
  await unverified.page.goto(`/editor/${project.id}`)
  await expect(editor(unverified.page).accessDenied).toBeVisible()
  expect(await unverified.page.content()).not.toContain("Top Secret")

  await owner.page.goto("/editor/no-such-project")
  await expect(editor(owner.page).accessDenied).toBeVisible()
  await owner.page.getByRole("link", { name: "Back to projects" }).click()
  await expect(owner.page).toHaveURL("/editor")
})
