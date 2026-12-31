import { createSign, generateKeyPairSync } from "node:crypto"
import { createServer, type IncomingMessage } from "node:http"
import { text } from "node:stream/consumers"

import { APP_URL, CLERK_FRONTEND_HOST } from "./config"

export interface TestUser {
  id: string
  email: string
  firstName?: string
  lastName?: string
  isVerified?: boolean
}

export interface SessionRequest {
  user: TestUser
  /** Seconds until the token expires. Negative for an expired token. */
  expiresIn?: number
}

const KEY_ID = "ins_test"

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url")
}

/** The user format of Clerk's Backend API. */
function toApiUser(user: TestUser) {
  const emailId = `idn_${user.id}`
  return {
    object: "user",
    id: user.id,
    first_name: user.firstName ?? null,
    last_name: user.lastName ?? null,
    image_url: `https://img.ghost-ai.test/${user.id}`,
    has_image: false,
    primary_email_address_id: emailId,
    email_addresses: [
      {
        object: "email_address",
        id: emailId,
        email_address: user.email,
        verification: {
          status: user.isVerified === false ? "unverified" : "verified",
          strategy: "email_code",
        },
        linked_to: [],
      },
    ],
    phone_numbers: [],
    web3_wallets: [],
    external_accounts: [],
    enterprise_accounts: [],
    public_metadata: {},
    private_metadata: {},
    unsafe_metadata: {},
    created_at: 0,
    updated_at: 0,
  }
}

/**
 * Stands in for Clerk's Backend API, so the app runs the real Clerk SDK with no
 * account and no network. `POST /test/session` is the only made-up endpoint: it
 * adds a user and returns a session token signed with this server's key.
 */
export function createFakeClerk() {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  })
  const users = new Map<string, TestUser>()

  function createToken({ user, expiresIn = 3600 }: SessionRequest) {
    const now = Math.floor(Date.now() / 1000)
    const issuedAt = Math.min(now, now + expiresIn) - 60
    const header = { alg: "RS256", kid: KEY_ID, typ: "JWT", cat: "cl_B7d4PD111AAA" }
    const claims = {
      sub: user.id,
      sid: `sess_${user.id}`,
      iss: `https://${CLERK_FRONTEND_HOST}`,
      azp: APP_URL,
      iat: issuedAt,
      nbf: issuedAt,
      exp: now + expiresIn,
      sts: "active",
      v: 2,
    }
    const content = `${encode(header)}.${encode(claims)}`
    const signature = createSign("RSA-SHA256").update(content).sign(privateKey)
    return `${content}.${signature.toString("base64url")}`
  }

  function findUsers(params: URLSearchParams) {
    const emails = params.getAll("email_address").map((e) => e.toLowerCase())
    // Like Clerk, this matches part of an address and ignores case.
    return [...users.values()].filter(({ email }) =>
      emails.some((query) => email.toLowerCase().includes(query))
    )
  }

  async function respond(request: IncomingMessage) {
    const url = new URL(request.url ?? "/", "http://localhost")
    const route = `${request.method} ${url.pathname}`

    if (route === "POST /test/session") {
      const session: SessionRequest = JSON.parse(await text(request))
      users.set(session.user.id, session.user)
      return { token: createToken(session) }
    }
    if (route === "GET /v1/jwks") {
      const jwk = publicKey.export({ format: "jwk" })
      return { keys: [{ ...jwk, kid: KEY_ID, alg: "RS256", use: "sig" }] }
    }
    if (route === "GET /v1/users") {
      return findUsers(url.searchParams).map(toApiUser)
    }
    if (route === "GET /v1/users/count") {
      const count = findUsers(url.searchParams).length
      return { object: "total_count", total_count: count }
    }
    const user = users.get(url.pathname.replace("/v1/users/", ""))
    return request.method === "GET" && user ? toApiUser(user) : null
  }

  return createServer(async (request, response) => {
    const body = await respond(request).catch((error: unknown) => {
      console.error("[fake Clerk]", error)
      return null
    })
    if (!body) console.error(`[fake Clerk] No answer for ${request.method} ${request.url}`)
    response.writeHead(body ? 200 : 404, { "Content-Type": "application/json" })
    response.end(
      JSON.stringify(
        body ?? { errors: [{ code: "resource_not_found", message: "Not found" }] }
      )
    )
  })
}
