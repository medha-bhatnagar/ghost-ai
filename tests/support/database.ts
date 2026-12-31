import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { createServer, type AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import path from "node:path"

import EmbeddedPostgres from "embedded-postgres"

const MIGRATIONS_DIR = path.resolve("prisma/migrations")

async function getFreePort() {
  const server = createServer()
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  await new Promise((resolve) => server.close(resolve))
  return port
}

async function applyMigrations(postgres: EmbeddedPostgres) {
  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true })
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    // Migration folders start with a timestamp, so name order is run order.
    .sort()

  const client = postgres.getPgClient("postgres", "127.0.0.1")
  await client.connect()
  try {
    for (const name of names) {
      const file = path.join(MIGRATIONS_DIR, name, "migration.sql")
      await client.query(await readFile(file, "utf8"))
    }
  } finally {
    await client.end()
  }
}

async function stopDatabase(postgres: EmbeddedPostgres, databaseDir: string) {
  const server = postgres["process"]
  if (server && (server.exitCode !== null || server.signalCode !== null)) {
    // `stop()` would wait forever for a server that has already exited.
    postgres["process"] = undefined
  }
  await postgres.stop()
  // `stop()` leaves the files behind when no server was running.
  await rm(databaseDir, { recursive: true, force: true })
}

/**
 * Starts an empty, disposable Postgres with this project's migrations applied.
 * It never uses `DATABASE_URL`, so tests cannot touch a real database.
 */
export async function startTestDatabase() {
  const databaseDir = await mkdtemp(path.join(tmpdir(), "ghost-ai-test-db-"))
  const port = await getFreePort()
  const log: string[] = []
  const postgres = new EmbeddedPostgres({
    databaseDir,
    port,
    user: "postgres",
    password: "postgres",
    // Deletes `databaseDir` on `stop()`, and also when the process is interrupted.
    persistent: false,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    // Speed over durability: the data is thrown away.
    postgresFlags: ["-c", "fsync=off", "-c", "listen_addresses=127.0.0.1"],
    onLog: (message) => log.push(String(message)),
    onError: (message) => log.push(String(message)),
  })

  try {
    await postgres.initialise()
    await postgres.start()
    await applyMigrations(postgres)
  } catch (error) {
    await stopDatabase(postgres, databaseDir).catch(() => {})
    throw new Error(`Test database did not start:\n${log.join("\n")}`, {
      cause: error,
    })
  }

  return {
    url: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
    stop: () => stopDatabase(postgres, databaseDir),
  }
}
