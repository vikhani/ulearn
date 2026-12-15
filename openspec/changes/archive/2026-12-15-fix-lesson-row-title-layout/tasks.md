# Tasks

## 1. OpenSpec

- [x] 1.1 Add the `fix-lesson-row-title-layout` change with `course-catalog` and `sharing` deltas; verify `openspec validate --changes --strict` passes.

## 2. Course detail lesson row

- [x] 2.1 Restructure `LessonRow` in `frontend/src/features/courses/CourseDetailPage.tsx` into a title line (position + full title) and a metadata line (status badge, mark/clear actions, duration, YouTube link) beneath it; remove `truncate` from the title and verify the existing unit tests in `CourseDetailPage.test.tsx` still pass.
- [x] 2.2 Add a unit assertion that each row's title is rendered in full (not truncated) with the controls in a sibling element below it, and verify it passes.

## 3. Public lesson list

- [x] 3.1 Apply the same title-line + metadata-line structure to `frontend/src/features/sharing/PublicLessonList.tsx`; verify `PublicSharePage.test.tsx` still passes and add an assertion that titles render in full.

## 4. Verification

- [x] 4.1 Run `npm run lint`, `npm run test`, and `npm run build` in `frontend/` and confirm all pass.
- [x] 4.2 Run the role/label-based e2e specs that touch the lesson list (`flow-2`, `flow-3`, `flow-4`, `flow-5`, `flow-7`) and confirm they pass.
- [x] 4.3 Take a desktop screenshot of `/courses/:id` and confirm lesson titles are fully visible with controls beneath them.
- [x] 4.4 Run the `code-reviewer-frontend` subagent on the finished change and resolve its findings.

## Workflow follow-up

- Archive this change after review and sync the `course-catalog` and `sharing` main specs.
