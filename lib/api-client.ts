export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

/** Throws an `ApiError` with the API's message when the response is not OK. */
export async function sendRequest(
  method: string,
  url: string,
  body?: object
): Promise<Response> {
  const response = await fetch(url, {
    method,
    headers: body && { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  })
  if (response.ok) return response

  const data: { error?: unknown } | null = await response
    .json()
    .catch(() => null)
  throw new ApiError(
    response.status,
    typeof data?.error === "string"
      ? data.error
      : `${method} ${url}: ${response.status}`
  )
}
