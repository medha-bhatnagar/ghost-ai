import { auth, currentUser } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { EditorShell } from "@/components/editor/editor-shell";
import { getProjectLists } from "@/lib/projects";

async function EditorHomeContent() {
  const { userId } = await auth.protect();
  const primaryEmail = (await currentUser())?.primaryEmailAddress;
  // Sharing goes by email, so an unverified address must not grant access.
  const isVerified = primaryEmail?.verification?.status === "verified";

  const projectLists = await getProjectLists({
    userId,
    email: isVerified ? primaryEmail.emailAddress : null,
  });
  return <EditorShell {...projectLists} />;
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="h-14 border-b border-surface-border bg-surface" />
      }
    >
      <EditorHomeContent />
    </Suspense>
  );
}
