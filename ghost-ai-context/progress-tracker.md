# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Foundation: design system, editor chrome, auth, project dialogs, database schema, project APIs, wired editor home, workspace shell, and sharing complete

## Current Goal

- Start `feature-specs/10-liveblocks-setup.md`.

## Completed

- 01 Design system (`feature-specs/01-design-system.md`): shadcn/ui, Lucide, `cn()`, and the dark palette in `globals.css`.
- 02 Editor chrome (`feature-specs/02-editor-chrome.md`): `EditorNavbar`, `ProjectSidebar`, and the `EditorDialog` pattern in `components/editor/`.
- 03 Auth (`feature-specs/03-auth.md`): Clerk provider and theme, `/sign-in` and `/sign-up` pages, default-deny `proxy.ts`, `/` redirects, and `UserButton` in the editor navbar.
- 04 Project dialogs and editor home (`feature-specs/04-project-dialogs.md`): editor home, Create/Rename/Delete dialogs, owner-only sidebar actions, and the mobile scrim.
- 05 Prisma (`feature-specs/05-prisma.md`): `Project` and `ProjectCollaborator` models, the `lib/prisma.ts` singleton, and the applied `init_projects` migration.
- 06 Project APIs (`feature-specs/06-project-apis.md`): list, create, rename, and delete under `app/api/projects`.
- 07 Wire editor home (`feature-specs/07-wire-editor-home.md`): `/editor` loads owned and shared projects on the server, and the dialogs save through the API. Create navigates to `/editor/[roomId]`.
- 08 Editor workspace shell (`feature-specs/08-editor-workspace-shell.md`): `/editor/[roomId]` with access checks, `AccessDenied`, and placeholders for the canvas and AI chat. Sidebar projects link to their workspace.
- 09 Share dialog (`feature-specs/09-share-dialog.md`): owners invite, remove, and copy the project link; collaborators see a read-only list. API under `app/api/projects/[projectId]/collaborators`.
- Testing infrastructure (`TESTING.md`): Vitest unit and integration tests and Playwright E2E tests for specs 03–09. Verified locally on macOS with `npm run check`.

## In Progress

- Testing in CI: `.github/workflows/test.yml` is written but has never run on GitHub.
- Testing plan for specs 10–29 (`TESTING.md`, "Planned coverage"): approved. Each part is built with its feature; none of it is built yet.

## Next Up

- 10 Liveblocks setup (`feature-specs/10-liveblocks-setup.md`)

## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- shadcn/ui uses the CLI default style, `base-nova`, which is built on Base UI rather than Radix. Compose with the `render` prop, not `asChild`.
- `globals.css` holds one dark palette. shadcn roles (`--primary`, `--card`, and so on) point at it, and `<html>` always carries the `dark` class.
- Editor dialogs compose `components/editor/editor-dialog.tsx` (title, description, body, footer actions) instead of styling `components/ui/dialog.tsx` directly.
- `ProjectSidebar` is a fixed overlay whose top offset assumes the `h-14` `EditorNavbar`. The parent owns the open state.
- `proxy.ts` protects every route except the paths in `NEXT_PUBLIC_CLERK_SIGN_IN_URL` and `NEXT_PUBLIC_CLERK_SIGN_UP_URL`. It compares paths directly because Clerk deprecated `createRouteMatcher`. Pages and server actions that touch user data must also call `auth.protect()` themselves.
- The auth pages' left panel is tinted with `bg-brand-dim` and shows an example prompt and its diagram (`components/auth/example-architecture.tsx`), hidden on short screens.
- Clerk theming lives in `lib/clerk-appearance.ts`: the `dark` theme with variables pointing at `globals.css` tokens.
- `hooks/use-project-actions.ts` owns the dialog, form, error, and loading state, and calls the project API. It calls `router.refresh()` after every change, including ones that navigate, because the client cache would otherwise show the old list on Back.
- The project ID is also the Liveblocks room ID and the `[roomId]` in the workspace URL. `lib/room-id.ts` builds it from the name slug and a random suffix. `POST /api/projects` accepts it as an optional `id`. If the user already owns that ID, it returns the existing project, so a retry after a lost response works. Another user's ID returns 409, and the dialog picks a new suffix. Renaming does not change it.
- `lib/projects.ts` loads the owned and shared lists. Sharing matches the user's verified primary email, so store `ProjectCollaborator.email` in lowercase.
- Prisma stays on version 7: `@prisma/client` and `@prisma/adapter-pg` have no stable 8 release. `prisma7.config.ts` must stay in the project root, or the CLI does not find it. It reads `DATABASE_URL` from `.env.local`, then `.env`.
- Import `prisma` from `lib/prisma.ts` and types from `@/app/generated/prisma/client`, not from `@prisma/client`.
- Signed-out `/api/*` requests get a JSON 401 from `proxy.ts`. Route handlers check `auth()` again and return 401 themselves, because `auth.protect()` answers API requests with a 404 or a redirect.
- API errors are `{ error: string }`. Project mutations filter on `ownerId` in the query itself, then return 403 for another user's project or 404 for a missing one.
- `next build` needs `DATABASE_URL`, because it loads the API routes and `lib/prisma.ts` throws without it.
- `lib/project-access.ts` is the only place that decides who can open a project. `getCurrentIdentity()` returns null when signed out, and `getAccessibleProject()` returns null for both missing and forbidden projects, so the page cannot reveal which projects exist. It also returns `isOwner`.
- `components/editor/editor-frame.tsx` holds the navbar, project sidebar, and dialogs. `EditorShell` (home) and `WorkspaceShell` both render inside it.
- `lib/collaborators.ts` adds names and avatars from Clerk by verified primary email, the same address that grants access. Clerk's email filter matches partially, so results are looked up by exact email. If Clerk fails, the list shows emails only.
- Inviting only saves the email; the app does not send one. The owner shares the copied link.
- Tests run against a disposable `embedded-postgres` and never read `DATABASE_URL`. E2E tests run the unmodified production build with the real Clerk SDK pointed at a local fake API. PGlite was rejected because it corrupts concurrent Prisma queries.

## Session Notes

- Add context needed to resume work in the next session.
