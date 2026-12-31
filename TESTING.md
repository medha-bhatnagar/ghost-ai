# Testing

The tests need no accounts, secrets, or Docker, and they never touch a real database.

This guide explains how to test. `ghost-ai-context/ai-workflow-rules.md` says what every feature must do before it is complete, and `ghost-ai-context/code-standards.md` has the naming and quality rules.

## Set up

You need Node.js 24.15 or later in the 24 line, or 26 and later.

```bash
npm install
npx prisma generate               # after cloning, and after every schema change
npx playwright install chromium   # once, for the E2E tests
```

## Run the tests

| Command | What it runs |
| --- | --- |
| `npm run test:unit` | Unit tests |
| `npm run test:watch` | Unit tests, again after every change |
| `npm run test:integration` | API routes and access rules against Postgres |
| `npm run test:e2e` | A production build in a real browser |
| `npm test` | All three |
| `npm run check` | Lint, type check, and all tests. Run this before you push |

To run part of a suite, add a file name or part of a test name:

```bash
npm run test:unit -- share-dialog
npm run test:integration -- -t "collaborator"
npm run test:e2e -- sharing.spec.ts
```

GitHub Actions runs the same checks on every pull request and on every push to `main` (`.github/workflows/test.yml`).

> `npm run test:e2e` replaces the production build in `.next` with one that has test settings. Run `npm run build` again before `npm start`. `npm run dev` is not affected.

## Strategy

Each rule is tested at the lowest level that can prove it. The E2E tests cover only the main journeys.

| Level | Proves | Real | Replaced |
| --- | --- | --- | --- |
| Unit | Functions, hooks, and components handle input, errors, and races | The code under test | `fetch`, the router, `UserButton` |
| Integration | Routes validate, authorize, and store correctly | Route handlers, Prisma, Postgres, the migrations | `@clerk/nextjs/server` |
| E2E | A user can finish a journey in the built app | The build, `proxy.ts`, the Clerk SDK, Postgres, Chromium | Clerk's servers |

These paths matter most, so a change to them needs the strongest tests:

1. **Access to projects:** `lib/project-access.ts`, `proxy.ts`, and the owner checks in the API routes.
2. **Not losing or duplicating work:** creating a project, including retries and ID conflicts.
3. **Sharing:** who gets access, and that removal ends it.

Together the suites are the regression suite. When you fix a bug, first add a test that fails because of it.

## Tools

All of these are in `devDependencies`.

| Tool | Why |
| --- | --- |
| Vitest | Recommended by the Next.js docs. Handles TypeScript, JSX, and the `@/` alias with almost no configuration |
| Testing Library, jsdom | Test components through what a user sees and does |
| `embedded-postgres` | Runs a real Postgres 17, the version the hosted database uses, from an npm package. PGlite was tried first, but it mixed up results when Prisma ran queries at the same time |
| Playwright | Recommended by the Next.js docs. Vitest cannot render `async` Server Components, so pages are tested here |

## Where things are

```text
tests/
  support/database.ts    Starts the disposable Postgres
  unit/                  Mirrors lib/, hooks/, and components/
    support/             stubApi(), the fake router
  integration/           One file for each API area or access module
    support/             signIn(), addUser(), api.* route callers
  e2e/                   One file for each user journey, *.spec.ts
    support/             signIn(), editor(), the fake Clerk, the app server
```

### How E2E sign-in works

`tests/e2e/support/fake-clerk.ts` answers the few Clerk API requests that the app makes and signs session tokens. The app points at it through environment variables, so it runs the real Clerk SDK and has no test-only code. Clerk's browser script is blocked.

Next.js also reads your `.env.local`. If a file like that sets a variable that the tests do not replace, the E2E server stops and names it, so a real key cannot reach a test. Variables exported in your shell do not reach the app either, apart from a short list of system ones in `server.ts`.

## Mocking conventions

Replace only what is outside the app, as close to the edge as possible. Never replace the code that the test is meant to prove.

| Dependency | Unit | Integration | E2E |
| --- | --- | --- | --- |
| Project API | `stubApi()` replaces `fetch` | Real | Real |
| Next.js router | Fake in `tests/unit/support/router.ts` | Not used | Real |
| Clerk | `UserButton` is replaced | `signIn()` and `addUser()` control a stand-in for `@clerk/nextjs/server` | Real SDK, fake API |
| Prisma and Postgres | Not used | Real | Real |
| `lib/project-access.ts` | Not used | Real | Real |

- Use the shared helpers in each `support/` folder. Extend one before you write a mock inside a test file.
- A stand-in must copy the behavior that the app depends on, including the awkward parts. For example, the Clerk stand-in matches part of an email address, as Clerk does.
- Give every stand-in a way to fail, such as `breakUserLookup()`, so that error handling is tested.
- A request that no test expects must fail. Unit tests reject every `fetch` that `stubApi()` does not handle.

## Add tests for a feature

1. **Function, hook, or component:** add a unit test at the matching path. Cover the normal case, the limits, bad input, and failures.
2. **API route:** add its handler to `tests/integration/support/routes.ts`. Then test success, malformed input, signed out, someone else's project, a collaborator, and a missing project. Check the database as well as the response.
3. **New user journey:** add one E2E test for the main path, and one for a failure that the user must recover from.
4. **New environment variable:** add a test value to `getTestEnv()` in `tests/e2e/support/server.ts`.
5. **New outside service, such as Liveblocks:** replace it at its edge. Mock its package in integration tests, and point the app at a local stand-in for E2E.

Follow these rules:

- Find elements by role, label, or text, not by class name.
- Do not share data between tests. In E2E tests, `signIn()` creates a new user every time. In integration tests, the database is emptied before every test.
- Wait for something visible, not for a number of seconds. After a navigation, wait for the new page's content, because the URL changes first.
- Next.js keeps the previous page hidden in the DOM. Use the `editor(page)` helpers, which find only visible elements.
- The closed sidebar is off screen, not hidden. Use `toBeInViewport()` for its content.
- Check that a new test can fail: break the code for a moment and run it.

A unit test for a failed request looks like this:

```tsx
it("keeps the name after a network failure", async () => {
  stubApi(() => {
    throw new TypeError("Failed to fetch")
  })
  // Render the component, submit the form, then check the message and the input.
})
```

An integration test for access looks like this:

```ts
it("does not let a collaborator delete", async () => {
  signIn(bea)
  expect((await api.deleteProject("adas")).status).toBe(403)
})
```

## Planned coverage

**Nothing in this section is built.** Each row is the approved plan for the spec that adds the feature. Confirm the approach against the installed package version when that spec starts.

| Specs | Feature | Unit | Integration | E2E |
| --- | --- | --- | --- | --- |
| 10 | Liveblocks auth | The cursor color for a user ID never changes | The auth route returns 401 and 403 correctly, and a token only for the requested room. Mock `@liveblocks/node` | None |
| 11–17 | Canvas | Drop payloads, node IDs, node and edge changes | None | Add, edit, and connect nodes. Two users see each other's changes |
| 18 | Starter templates | Every template is valid, and every edge joins nodes that exist | None | An import replaces the canvas |
| 19 | Presence | Initials, the `+N` count, and leaving out the current user | None | One user sees the other's cursor |
| 21 | Autosave | Waiting before a save, save status, and never loading over a room in use | Canvas routes: access, blob URL in Postgres, storage failure. Mock `@vercel/blob` | A reload keeps the canvas |
| 20, 22–26 | AI design | Checking model output and feed messages, sidebar states | Trigger and token routes: access, and tokens only for the user's own runs. Mock the Trigger.dev SDK | One prompt, with a fixed AI response |
| 27–29 | Specs | Turning a canvas into model input | Another project's spec cannot be downloaded | Generate and download a spec |

- **Background tasks:** keep each file in `trigger/` thin and put its logic in `lib/`, so tests can call it without Trigger.dev.
- **AI:** tests never call a real model. Use fixed responses, including malformed ones, and check what the app does with them. Tests do not judge how good a design is.
- **Open decision for spec 11:** canvas E2E tests need a realtime server. Choose between a local stand-in and a separate Liveblocks test project. A test project needs a secret in CI, which these tests avoid today.

## Debug a failure

**Unit and integration**

- Run one test with `-t "part of its name"`.
- Call `screen.debug()` to print what is rendered.

**E2E**

- A failed test saves a screenshot and a trace in `test-results/`. The output prints the `npx playwright show-trace` command that opens it.
- `npm run test:e2e -- --ui` steps through the tests in a window.
- `npm run test:e2e:server` keeps the app running in a second terminal, so repeated runs start at once. Restart it after you change app code, because it serves a build.
- `E2E_SKIP_BUILD=1 npm run test:e2e` uses the last E2E build. Use it only when you changed nothing but tests.
- To look for a flaky test, add `-- --repeat-each=10`. Retries are off so that flaky tests stay visible.

**Common errors**

| Message | Fix |
| --- | --- |
| Cannot find `@/app/generated/prisma/client` | `npx prisma generate` |
| Executable doesn't exist (Playwright) | `npx playwright install chromium` |
| `EADDRINUSE` on 3100 or 3101 | Stop the other E2E server |
| `.env.local sets …` | Add a test value to `getTestEnv()` |
| Unexpected request to … | The unit test needs `stubApi()` |

## Known limits

- **Clerk's sign-in and sign-up forms are not tested.** Clerk hosts them. Try a real sign-in by hand before a release, or add `@clerk/testing` with a separate Clerk test instance.
- **The fake Clerk can drift from the real one.** After you upgrade `@clerk/nextjs`, check a real name and avatar in the share dialog.
- **Only Chromium is tested**, not Safari or Firefox.
- **Accessibility and appearance** have no automated checks.
- **The `prisma+postgres://` (Accelerate) branch** in `lib/prisma.ts` is not covered.
- **Windows** is untested.
