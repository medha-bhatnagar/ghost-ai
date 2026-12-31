import { describe, expect, it } from "vitest"

import { buildRoomId, createRoomIdSuffix, isRoomId } from "@/lib/room-id"
import { slugify } from "@/lib/slugify"

describe("slugify", () => {
  it.each([
    ["Café Orders", "cafe-orders"],
    ["  Hello,   World!  ", "hello-world"],
    ["API v2.1", "api-v2-1"],
    ["日本語", ""],
    ["", ""],
  ])("turns %j into %j", (text, slug) => {
    expect(slugify(text)).toBe(slug)
  })
})

describe("buildRoomId", () => {
  it("joins the name slug and the suffix", () => {
    expect(buildRoomId("Cafe Orders", "1a2b3c4d")).toBe("cafe-orders-1a2b3c4d")
  })

  it("uses a fallback when the name has no Latin letters or digits", () => {
    expect(buildRoomId("日本語", "1a2b3c4d")).toBe("project-1a2b3c4d")
  })

  it.each(["a".repeat(500), `${"a".repeat(47)} b`, "!!!", "Ünï çødé"])(
    "always builds an ID that the API accepts (%#)",
    (name) => {
      expect(isRoomId(buildRoomId(name, createRoomIdSuffix()))).toBe(true)
    }
  )
})

describe("isRoomId", () => {
  it.each(["a", "cafe-orders-1a2b", "a".repeat(64)])("accepts %j", (id) => {
    expect(isRoomId(id)).toBe(true)
  })

  it.each([
    "",
    "a".repeat(65),
    "Upper",
    "two--dashes",
    "-start",
    "end-",
    "../etc",
    "a b",
    "a\u0000",
    "a\n",
    42,
    null,
    undefined,
    {},
  ])("rejects %j", (id) => {
    expect(isRoomId(id)).toBe(false)
  })
})
