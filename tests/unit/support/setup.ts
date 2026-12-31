import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterEach, beforeEach, vi } from "vitest"

import { resetRouter } from "./router"

vi.mock("next/navigation", async () => {
  const { router, params } = await import("./router")
  return { useRouter: () => router, useParams: () => params.current }
})

// The real one needs ClerkProvider and Clerk's servers.
vi.mock("@clerk/nextjs", () => ({ UserButton: () => null }))

beforeEach(() => {
  resetRouter()
  // Fails loudly when a test forgets `stubApi`, instead of using the network.
  vi.stubGlobal("fetch", (url: unknown) =>
    Promise.reject(new Error(`Unexpected request to ${String(url)}`))
  )
})

afterEach(cleanup)
