-- The last playback position the embedded player reported for a Lesson, kept separately from the
-- monotonic maximum watched time that derives completion. Existing rows default to 0, so they resume
-- from the beginning until the next heartbeat.
ALTER TABLE lesson_progress ADD COLUMN last_position_seconds INTEGER NOT NULL DEFAULT 0;
