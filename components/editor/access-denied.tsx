import { Lock } from "lucide-react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export function AccessDenied() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Lock aria-hidden className="h-8 w-8 text-copy-muted" />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-balance text-copy-primary">
          You can’t open this project
        </h1>
        <p className="text-sm text-pretty text-copy-muted">
          It doesn’t exist, or you don’t have access to it.
        </p>
      </div>
      <Link
        href="/editor"
        className={buttonVariants({ variant: "outline", size: "lg" })}
      >
        Back to projects
      </Link>
    </main>
  )
}
