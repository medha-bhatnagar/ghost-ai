import { slugify } from "@/lib/slugify"

const MAX_SLUG_LENGTH = 48

export function createRoomIdSuffix() {
  return crypto.randomUUID().slice(0, 8)
}

/** A project and its Liveblocks room share this ID. */
export function buildRoomId(name: string, suffix: string) {
  const slug = slugify(name).slice(0, MAX_SLUG_LENGTH).replace(/-$/, "")
  return `${slug || "project"}-${suffix}`
}

export function isRoomId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 64 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
  )
}
