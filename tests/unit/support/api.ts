import { vi } from "vitest"

interface ApiRequest {
  method: string
  url: string
  body: unknown
}

/** Replaces `fetch` and returns the requests it received, in order. */
export function stubApi(
  respond: (request: ApiRequest) => Response | Promise<Response>
) {
  const requests: ApiRequest[] = []
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const request = {
      method: init.method ?? "GET",
      url,
      body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
    }
    requests.push(request)
    return respond(request)
  })
  return requests
}

export function json(status: number, body: unknown) {
  return Response.json(body, { status })
}

/** A promise that the test settles, for checking loading states and races. */
export function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}
