import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { EditorFallback } from "@/components/editor/editor-fallback";
import { EditorShell } from "@/components/editor/editor-shell";
import { getCurrentIdentity } from "@/lib/project-access";
import { getProjectLists } from "@/lib/projects";

async function EditorHomeContent() {
  const identity = await getCurrentIdentity();
  if (!identity) return (await auth()).redirectToSignIn();

  return <EditorShell {...await getProjectLists(identity)} />;
}

export default function EditorPage() {
  return (
    <Suspense fallback={<EditorFallback />}>
      <EditorHomeContent />
    </Suspense>
  );
}
