# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Foundation: design system, editor chrome, auth, and project dialogs complete

## Current Goal

- Start `feature-specs/05-prisma.md`.

## Completed

- 01 Design system (`feature-specs/01-design-system.md`): shadcn/ui, Lucide, `cn()`, and the dark palette in `globals.css`.
- 02 Editor chrome (`feature-specs/02-editor-chrome.md`): `EditorNavbar`, `ProjectSidebar`, and the `EditorDialog` pattern in `components/editor/`.
- 03 Auth (`feature-specs/03-auth.md`): Clerk provider and theme, `/sign-in` and `/sign-up` pages, default-deny `proxy.ts`, `/` redirects, and `UserButton` in the editor navbar.
- 04 Project dialogs and editor home (`feature-specs/04-project-dialogs.md`): editor home, Create/Rename/Delete dialogs, owner-only sidebar actions, and the mobile scrim. Uses mock data; changes reset on reload.

## In Progress

- None.

## Next Up

- 05 Prisma (`feature-specs/05-prisma.md`)

## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- shadcn/ui uses the CLI default style, `base-nova`, which is built on Base UI rather than Radix. Compose with the `render` prop, not `asChild`.
- `globals.css` holds one dark palette. shadcn roles (`--primary`, `--card`, and so on) point at it, and `<html>` always carries the `dark` class.
- Editor dialogs compose `components/editor/editor-dialog.tsx` (title, description, body, footer actions) instead of styling `components/ui/dialog.tsx` directly.
- `ProjectSidebar` is a fixed overlay whose top offset assumes the `h-14` `EditorNavbar`. The parent owns the open state.
- `proxy.ts` protects every route except the paths in `NEXT_PUBLIC_CLERK_SIGN_IN_URL` and `NEXT_PUBLIC_CLERK_SIGN_UP_URL`. It compares paths directly because Clerk deprecated `createRouteMatcher`. Pages, route handlers, and server actions that touch user data must also call `auth.protect()` themselves.
- The auth pages' left panel is tinted with `bg-brand-dim` and shows an example prompt and its diagram (`components/auth/example-architecture.tsx`), hidden on short screens.
- Clerk theming lives in `lib/clerk-appearance.ts`: the `dark` theme with variables pointing at `globals.css` tokens.
- `hooks/use-project-dialogs.ts` owns the project list, dialog, form, and loading state. It simulates each request with a short delay over `lib/mock-projects.ts`; spec 07 replaces both with the real API.

## Session Notes

- Add context needed to resume work in the next session.
