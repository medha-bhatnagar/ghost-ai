export function errorResponse(status: number, error: string) {
  return Response.json({ error }, { status })
}

/** Returns null unless the body is a JSON object. An empty body counts as `{}`. */
export async function readJsonObject(
  request: Request
): Promise<Record<string, unknown> | null> {
  const text = await request.text()
  if (text.trim() === "") return {}

  try {
    const body: unknown = JSON.parse(text)
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? { ...body }
      : null
  } catch {
    return null
  }
}
