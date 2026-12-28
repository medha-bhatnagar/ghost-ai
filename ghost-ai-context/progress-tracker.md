# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Foundation: design system and editor chrome complete

## Current Goal

- Start `feature-specs/03-auth.md`.

## Completed

- 01 Design system (`feature-specs/01-design-system.md`): shadcn/ui, Lucide, `cn()`, and the dark palette in `globals.css`.
- 02 Editor chrome (`feature-specs/02-editor-chrome.md`): `EditorNavbar`, `ProjectSidebar`, and the `EditorDialog` pattern in `components/editor/`. No route renders them yet, and `New Project` has no action until spec 04.

## In Progress

- None.

## Next Up

- 03 Auth (`feature-specs/03-auth.md`)

## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- shadcn/ui uses the CLI default style, `base-nova`, which is built on Base UI rather than Radix. Compose with the `render` prop, not `asChild`.
- `globals.css` holds one dark palette. shadcn roles (`--primary`, `--card`, and so on) point at it, and `<html>` always carries the `dark` class.
- Editor dialogs compose `components/editor/editor-dialog.tsx` (title, description, body, footer actions) instead of styling `components/ui/dialog.tsx` directly.
- `ProjectSidebar` is a fixed overlay whose top offset assumes the `h-14` `EditorNavbar`. The parent owns the open state.

## Session Notes

- Add context needed to resume work in the next session.
