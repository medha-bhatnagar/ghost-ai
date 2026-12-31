import { randomUUID } from "node:crypto"

import {
  test as base,
  expect,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test"

import { APP_URL, CLERK_FRONTEND_HOST, FAKE_CLERK_URL } from "./config"
import type { SessionRequest, TestUser } from "./fake-clerk"

export interface SignedInUser extends TestUser {
  page: Page
  /** Sends API requests as this user. */
  request: APIRequestContext
  createProject: (name: string) => Promise<{ id: string; name: string }>
}

type SignInOptions = Omit<TestUser, "id" | "email"> & { emailPrefix?: string }

interface Fixtures {
  /** Creates a new user and opens a separate browser session for them. */
  signIn: (options?: SignInOptions) => Promise<SignedInUser>
}

export async function createSessionToken(
  request: APIRequestContext,
  session: SessionRequest
): Promise<string> {
  const response = await request.post(`${FAKE_CLERK_URL}/test/session`, {
    data: session,
  })
  return (await response.json()).token
}

// Every test makes its own users, so tests share no data and can run in parallel.
export const test = base.extend<Fixtures>({
  signIn: async ({ browser, contextOptions }, provide) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = []

    await provide(async ({ emailPrefix = "user", ...details } = {}) => {
      const key = randomUUID().slice(0, 8)
      const user: TestUser = {
        id: `user_${key}`,
        email: `${emailPrefix}-${key}@example.com`,
        ...details,
      }
      const context = await browser.newContext(contextOptions)
      contexts.push(context)
      await context.route(`https://${CLERK_FRONTEND_HOST}/**`, (route) =>
        route.abort()
      )

      const token = await createSessionToken(context.request, { user })
      // Clerk rejects a token that is older than the sign-in, so this is well before.
      const signedInAt = String(Math.floor(Date.now() / 1000) - 3600)
      await context.addCookies([
        { name: "__session", value: token, url: APP_URL },
        { name: "__client_uat", value: signedInAt, url: APP_URL },
      ])

      return {
        ...user,
        page: await context.newPage(),
        request: context.request,
        async createProject(name) {
          const response = await context.request.post("/api/projects", {
            data: { name },
          })
          expect(response.status()).toBe(201)
          return (await response.json()).project
        },
      }
    })

    for (const context of contexts) await context.close()
  },
})

export { expect }

// Next.js keeps the previous page in the DOM, hidden, so match visible elements.
function visible(locator: Locator) {
  return locator.filter({ visible: true })
}

/** The parts of the editor that several tests use, found the way a user would. */
export function editor(page: Page) {
  const navbar = visible(page.getByRole("banner"))
  return {
    navbar,
    projectName: navbar.getByRole("heading"),
    sidebar: visible(page.getByRole("complementary", { name: "Projects" })),
    dialog: page.getByRole("dialog"),
    accessDenied: visible(
      page.getByRole("heading", { name: "You can’t open this project" })
    ),
    openSidebar: () => navbar.getByRole("button", { name: "Open sidebar" }).click(),
    openShareDialog: () => navbar.getByRole("button", { name: "Share" }).click(),
  }
}
