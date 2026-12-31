import { describe, expect, it } from "vitest"

import { ApiError, sendRequest } from "@/lib/api-client"

import { json, stubApi } from "../support/api"

describe("sendRequest", () => {
  it("sends the body as JSON and returns the response", async () => {
    const requests = stubApi(() => json(200, { ok: true }))

    const response = await sendRequest("POST", "/api/x", { name: "One" })

    expect(await response.json()).toEqual({ ok: true })
    expect(requests).toEqual([
      { method: "POST", url: "/api/x", body: { name: "One" } },
    ])
  })

  it("throws the API's message and status", async () => {
    stubApi(() => json(409, { error: "Taken" }))

    const error = await sendRequest("POST", "/api/x").catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: "Taken" })
  })

  it.each([
    ["an HTML error page", () => new Response("<html>", { status: 502 })],
    ["null", () => json(502, null)],
    ["an error that is not text", () => json(502, { error: { code: 1 } })],
  ])("still throws an ApiError when the body is %s", async (_, respond) => {
    stubApi(respond)
    await expect(sendRequest("GET", "/api/x")).rejects.toMatchObject({
      status: 502,
      message: "GET /api/x: 502",
    })
  })
})
