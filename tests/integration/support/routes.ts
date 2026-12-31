import * as collaboratorRoute from "@/app/api/projects/[projectId]/collaborators/[collaboratorId]/route"
import * as collaboratorsRoute from "@/app/api/projects/[projectId]/collaborators/route"
import * as projectRoute from "@/app/api/projects/[projectId]/route"
import * as projectsRoute from "@/app/api/projects/route"

function createRequest(method: string, body?: unknown) {
  return new Request("http://test.local/api", {
    method,
    // A string is sent as it is, so tests can send malformed JSON.
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
}

function context<Params>(params: Params) {
  return { params: Promise.resolve(params) }
}

/** Calls the route handlers the way Next.js does. */
export const api = {
  listProjects: () => projectsRoute.GET(),
  createProject: (body?: unknown) =>
    projectsRoute.POST(createRequest("POST", body)),
  renameProject: (projectId: string, body?: unknown) =>
    projectRoute.PATCH(createRequest("PATCH", body), context({ projectId })),
  deleteProject: (projectId: string) =>
    projectRoute.DELETE(createRequest("DELETE"), context({ projectId })),
  listCollaborators: (projectId: string) =>
    collaboratorsRoute.GET(createRequest("GET"), context({ projectId })),
  invite: (projectId: string, body?: unknown) =>
    collaboratorsRoute.POST(createRequest("POST", body), context({ projectId })),
  removeCollaborator: (projectId: string, collaboratorId: string) =>
    collaboratorRoute.DELETE(
      createRequest("DELETE"),
      context({ projectId, collaboratorId })
    ),
}
