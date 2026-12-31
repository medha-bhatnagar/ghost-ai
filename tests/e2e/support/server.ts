/**
 * Runs the production build of the app against a disposable database and a fake
 * Clerk. Playwright starts it; `npm run test:e2e:server` runs it on its own.
 */
import { spawn } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

import { parse } from "dotenv"

import { startTestDatabase } from "../../support/database"
import { APP_URL, CLERK_FRONTEND_HOST, FAKE_CLERK_PORT, FAKE_CLERK_URL } from "./config"
import { createFakeClerk } from "./fake-clerk"

const NEXT_BIN = path.resolve("node_modules/next/dist/bin/next")

function getTestEnv(databaseUrl: string): Record<string, string> {
  return {
    DATABASE_URL: databaseUrl,
    CLERK_API_URL: FAKE_CLERK_URL,
    CLERK_SECRET_KEY: "sk_live_fake",
    // A `live` key skips the redirects that Clerk adds in development.
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_live_${btoa(`${CLERK_FRONTEND_HOST}$`)}`,
    NEXT_PUBLIC_CLERK_SIGN_IN_URL: "/sign-in",
    NEXT_PUBLIC_CLERK_SIGN_UP_URL: "/sign-up",
    NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: "/editor",
    NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL: "/editor",
    NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED: "1",
    NEXT_TELEMETRY_DISABLED: "1",
  }
}

/**
 * Next.js also loads the developer's own env files. A variable that the tests do
 * not set would reach the app with its real value, so refuse to start.
 */
function assertNoRealEnv(testEnv: Record<string, string>) {
  const files = [".env", ".env.local", ".env.production", ".env.production.local"]
  for (const file of files.filter((name) => existsSync(name))) {
    const missing = Object.keys(parse(readFileSync(file))).filter(
      (name) => !(name in testEnv)
    )
    if (missing.length > 0) {
      throw new Error(
        `${file} sets ${missing.join(", ")}. Add a test value to getTestEnv() in tests/e2e/support/server.ts.`
      )
    }
  }
}

// Next.js gets nothing else from the shell, so an exported key or Clerk setting
// cannot reach the app.
const SYSTEM_VARIABLES = [
  "CI",
  "HOME",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "LANG",
  "NODE_EXTRA_CA_CERTS",
  "NO_PROXY",
  "PATH",
  "TERM",
  "TMPDIR",
]

function getSystemEnv() {
  return Object.fromEntries(
    SYSTEM_VARIABLES.filter((name) => name in process.env).map((name) => [
      name,
      process.env[name],
    ])
  )
}

async function main() {
  assertNoRealEnv(getTestEnv(""))

  const database = await startTestDatabase()
  let isInterrupted = false
  const onSignal = () => {
    isInterrupted = true
  }
  process.on("SIGINT", onSignal)
  process.on("SIGTERM", onSignal)

  /** Ends this process, unless a signal already made the database package do so. */
  async function finish(exitCode: number) {
    if (isInterrupted) return
    await database.stop()
    process.exit(exitCode)
  }

  const env = { ...getSystemEnv(), ...getTestEnv(database.url) } as NodeJS.ProcessEnv
  function runNext(...args: string[]) {
    const child = spawn(process.execPath, [NEXT_BIN, ...args], {
      env,
      stdio: "inherit",
    })
    process.once("exit", () => child.kill())
    return new Promise<number>((resolve) =>
      child.once("exit", (code) => resolve(code ?? 1))
    )
  }

  try {
    const clerk = createFakeClerk()
    await new Promise<void>((resolve, reject) => {
      clerk.once("error", reject)
      clerk.listen(FAKE_CLERK_PORT, "127.0.0.1", resolve)
    })

    if (!process.env.E2E_SKIP_BUILD) {
      const buildExitCode = await runNext("build")
      if (buildExitCode !== 0) return finish(buildExitCode)
    }
    await finish(await runNext("start", "--port", new URL(APP_URL).port))
  } catch (error) {
    console.error(error)
    await finish(1)
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
