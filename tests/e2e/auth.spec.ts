import { APP_URL } from "./support/config"
import { createSessionToken, editor, expect, test } from "./support/fixtures"

test.describe("signed out", () => {
  for (const path of ["/", "/editor", "/editor/some-project"]) {
    test(`${path} redirects to sign-in and remembers the page`, async ({
      request,
    }) => {
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status()).toBe(307)
      const location = new URL(response.headers().location, APP_URL)
      expect(location.pathname).toBe("/sign-in")
      expect(location.searchParams.get("redirect_url")).toBe(`${APP_URL}${path}`)
    })
  }

  for (const path of ["/sign-in", "/sign-up"]) {
    test(`${path} is public`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status()).toBe(200)
    })
  }

  test("the API answers with a JSON 401", async ({ request }) => {
    // No handler exists for the second path, so only `proxy.ts` can answer it. That
    // protects a future route that forgets its own check.
    for (const path of ["/api/projects", "/api/no-such-route"]) {
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status()).toBe(401)
      expect(await response.json()).toEqual({ error: "Unauthorized" })
    }
  })
})

test("rejects forged and expired session tokens", async ({ request }) => {
  const user = { id: "user_forged", email: "forged@example.com" }
  const valid = await createSessionToken(request, { user })
  const [header, claims, signature] = valid.split(".")
  const otherClaims = Buffer.from(
    JSON.stringify({
      ...JSON.parse(Buffer.from(claims, "base64url").toString()),
      sub: "user_victim",
    })
  ).toString("base64url")

  const getStatus = async (token: string) => {
    const response = await request.get("/api/projects", {
      headers: { Authorization: `Bearer ${token}` },
      maxRedirects: 0,
    })
    return response.status()
  }

  // The first check proves that the others fail because of the token.
  expect(await getStatus(valid)).toBe(200)
  expect(await getStatus(`${header}.${otherClaims}.${signature}`)).toBe(401)
  const expired = await createSessionToken(request, { user, expiresIn: -120 })
  expect(await getStatus(expired)).toBe(401)
})

test("a signed-in user goes from / to an empty editor", async ({ signIn }) => {
  const { page } = await signIn()
  await page.goto("/")
  await expect(page).toHaveURL("/editor")
  await expect(
    page.getByRole("heading", { name: "Create a project or open an existing one" })
  ).toBeVisible()

  await editor(page).openSidebar()
  await expect(page.getByText("No projects yet")).toBeInViewport()
})
