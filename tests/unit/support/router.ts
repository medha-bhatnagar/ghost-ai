import { vi } from "vitest"

/** What `next/navigation` returns in unit tests. */
export const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }
export const params: { current: { roomId?: string } } = { current: {} }

export function resetRouter() {
  Object.values(router).forEach((mock) => mock.mockReset())
  params.current = {}
}
