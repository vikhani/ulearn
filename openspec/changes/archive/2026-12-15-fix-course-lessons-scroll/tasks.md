# Tasks

## 1. OpenSpec

- [x] 1.1 Add the `fix-course-lessons-scroll` change with a `course-catalog` delta; verify `openspec validate --changes --strict` passes.

## 2. Scrollable lessons list

- [x] 2.1 Wrap the lessons `<ol>` in a `lg:relative lg:min-h-0` grid item and make the list `lg:absolute lg:inset-0 lg:overflow-y-auto lg:overscroll-contain` in `frontend/src/features/courses/CourseDetailPage.tsx` so it fills the player's height and scrolls on wide layouts; verify the existing `CourseDetailPage.test.tsx` still passes.
- [x] 2.2 Add a unit assertion that the lessons list carries the wide-layout scroll classes, and verify it passes.

## 3. Verification

- [x] 3.1 Run `npm run lint`, `npm run test`, and `npm run build` in `frontend/` and confirm all pass.
- [x] 3.2 Run the e2e specs that touch the lesson list (`flow-2`, `flow-3`, `flow-4`, `flow-5`, `flow-7`) and confirm they pass.
- [x] 3.3 On a wide viewport with a long list, confirm the list scrolls on its own and the last lesson is reachable; tune the `max-height` offset and screenshot the result.
- [x] 3.4 Run the `code-reviewer-frontend` subagent on the finished change and resolve its findings.

## Workflow follow-up

- Archive this change after review and sync the `course-catalog` main spec.
