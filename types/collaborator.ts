export interface Collaborator {
  id: string
  email: string
  /** From Clerk; null when no user has this email or the user has no name. */
  name: string | null
  /** From Clerk; null when no user has this email. */
  imageUrl: string | null
}
