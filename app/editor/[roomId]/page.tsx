import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { AccessDenied } from "@/components/editor/access-denied";
import { EditorFallback } from "@/components/editor/editor-fallback";
import { WorkspaceShell } from "@/components/editor/workspace-shell";
import { getAccessibleProject, getCurrentIdentity } from "@/lib/project-access";
import { getProjectLists } from "@/lib/projects";

type WorkspacePageProps = PageProps<"/editor/[roomId]">;

async function WorkspaceContent({ params }: Pick<WorkspacePageProps, "params">) {
  const identity = await getCurrentIdentity();
  if (!identity) return (await auth()).redirectToSignIn();

  const { roomId } = await params;
  const [access, projectLists] = await Promise.all([
    getAccessibleProject(roomId, identity),
    getProjectLists(identity),
  ]);
  if (!access) return <AccessDenied />;

  const { isOwner, ...project } = access;
  return (
    <WorkspaceShell project={project} isOwner={isOwner} {...projectLists} />
  );
}

export default function WorkspacePage({ params }: WorkspacePageProps) {
  return (
    <Suspense fallback={<EditorFallback />}>
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
