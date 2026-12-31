# Development Workflow

## Approach

Build this project incrementally using a spec-driven workflow. Context files define what to build, how to build it, and what the current state of progress is. Always implement against these specs — do not infer or invent behavior from scratch.

## Scoping Rules

- Work on one feature unit or subsystem at a time.
- Prefer small, verifiable increments over large speculative changes.
- Do not combine unrelated system boundaries in a single implementation step.

## When To Split Work

Split an implementation step if it combines:

- UI changes and background task changes
- Real-time canvas state and database persistence
- Multiple unrelated API routes
- Behavior that is not clearly defined in the context files

If a change cannot be verified end to end quickly, the scope is too broad — split it.

## Handling Missing Requirements

- Do not invent product behavior that is not defined in the context files.
- If a requirement is ambiguous, resolve it in the relevant context file before implementing.
- If a requirement is missing, add it as an open question in `progress-tracker.md` before continuing.

## Protected Foundation Components

Do not modify generated third-party foundation components unless explicitly instructed.

This includes:

- `components/ui/*` (shadcn/ui components)
- third-party library internals

These should remain default and reusable.

Project-specific styling, layout changes, and feature logic must be implemented in app-level components instead of modifying foundation components.

Only modify these files when a task explicitly requires it.

## Keeping Docs In Sync

Update the relevant context file whenever implementation changes:

- System architecture or boundaries
- Storage model decisions
- Code conventions or standards
- Feature scope

Progress state must reflect the actual state of the implementation, not the intended state.

## Testing Requirements

Testing is a mandatory part of every feature implementation. See `TESTING.md` for the strategy, tools, commands, and mocking conventions.

For every new feature or meaningful code modification:

1. Identify the functionality and expected behavior that needs testing.
2. Write unit tests for relevant business logic and isolated components.
3. Write integration tests when the feature interacts with APIs, databases, authentication, or other services.
4. Add or update E2E tests when the feature introduces or modifies an important user-facing workflow.
5. Include relevant edge cases and error scenarios.
6. Run the relevant tests after implementation.
7. Run the broader regression suite when changes could affect existing functionality.
8. Fix failures introduced by your changes before considering the feature complete.

Do not consider a feature complete merely because its implementation works manually.

Do not:

- Delete or weaken existing tests to get a passing result.
- Mock the functionality that a test is specifically supposed to verify.
- Introduce arbitrary coverage targets without justification.
- Claim tests passed without executing them.

Every feature's completion report must include:

- Tests added or modified.
- Test commands executed.
- Results.
- Known gaps or untested behavior.

## Before Moving To The Next Unit

1. The current unit works end to end within its defined scope.
2. No invariant defined in `architecture-context.md` was violated.
3. The Testing Requirements above are met, and `npm run check` passes.
4. `progress-tracker.md` reflects the completed work.
