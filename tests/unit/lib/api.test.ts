import { describe, expect, it } from "vitest"

import { errorResponse, readJsonObject } from "@/lib/api"

function post(body?: string) {
  return new Request("http://test.local", { method: "POST", body })
}

describe("readJsonObject", () => {
  it("returns the parsed object", async () => {
    expect(await readJsonObject(post('{"name":"One"}'))).toEqual({ name: "One" })
  })

  it.each([undefined, "", "  \n"])("treats body %j as {}", async (body) => {
    expect(await readJsonObject(post(body))).toEqual({})
  })

  it.each(["{", "null", "[]", '"text"', "1"])("rejects %j", async (body) => {
    expect(await readJsonObject(post(body))).toBeNull()
  })
})

describe("errorResponse", () => {
  it("returns the status and an { error } body", async () => {
    const response = errorResponse(403, "Forbidden")
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: "Forbidden" })
  })
})
