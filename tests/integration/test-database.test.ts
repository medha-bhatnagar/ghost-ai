import { mkdtemp, readdir, rm } from "node:fs/promises"
import { createServer, type Server } from "node:net"
import { tmpdir } from "node:os"
import path from "node:path"

import EmbeddedPostgres from "embedded-postgres"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { startTestDatabase } from "../support/database"

let tempDir: string
let portBlocker: Server | undefined

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(tmpdir(), "ghost-ai-test-"))
  vi.stubEnv("TMPDIR", tempDir)
})

afterEach(async () => {
  vi.unstubAllEnvs()
  portBlocker?.close()
  await rm(tempDir, { recursive: true, force: true })
})

it("removes its files when Postgres cannot be initialised", async () => {
  vi.spyOn(EmbeddedPostgres.prototype, "initialise").mockRejectedValue(
    new Error("initdb failed")
  )

  await expect(startTestDatabase()).rejects.toThrow("Test database did not start")
  expect(await readdir(tempDir)).toEqual([])
})

it("reports an error and cleans up when another process takes the port", async () => {
  const initialise = EmbeddedPostgres.prototype.initialise
  vi.spyOn(EmbeddedPostgres.prototype, "initialise").mockImplementation(
    async function (this: EmbeddedPostgres) {
      await initialise.call(this)
      const { port } = this["options"]
      const server = (portBlocker = createServer())
      await new Promise<void>((resolve) =>
        server.listen(port, "127.0.0.1", resolve)
      )
    }
  )

  await expect(startTestDatabase()).rejects.toThrow("could not bind")
  expect(await readdir(tempDir)).toEqual([])
}, 15_000)
