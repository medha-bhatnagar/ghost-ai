interface TestUser {
  id: string
  email: string
  name?: string
  isVerified?: boolean
}

let currentTestUser: TestUser | null = null
let users: TestUser[] = []
let isDown = false

/** Adds a user that Clerk knows but who is not signed in. */
export function addUser(user: TestUser) {
  users.push(user)
  return user
}

export function signIn(user: TestUser) {
  currentTestUser = user
}

export function signOut() {
  currentTestUser = null
}

/** Makes the user lookup fail, as it does when Clerk is unreachable. */
export function breakUserLookup() {
  isDown = true
}

export function resetClerk() {
  currentTestUser = null
  users = []
  isDown = false
}

function toClerkUser({ id, email, name, isVerified = true }: TestUser) {
  return {
    id,
    fullName: name ?? null,
    imageUrl: `https://img.test/${id}`,
    primaryEmailAddress: {
      emailAddress: email,
      verification: { status: isVerified ? "verified" : "unverified" },
    },
  }
}

/** Stands in for `@clerk/nextjs/server`. */
export const clerkServerMock = {
  auth: async () => ({ userId: currentTestUser?.id ?? null }),
  currentUser: async () => currentTestUser && toClerkUser(currentTestUser),
  clerkClient: async () => ({
    users: {
      getUserList: async ({ emailAddress }: { emailAddress: string[] }) => {
        if (isDown) throw new Error("Clerk is down")
        // Like Clerk, this matches part of an address and ignores case.
        const data = users.filter(({ email }) =>
          emailAddress.some((query) => email.toLowerCase().includes(query))
        )
        return { data: data.map(toClerkUser), totalCount: data.length }
      },
    },
  }),
}
