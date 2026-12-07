-- Courses reference a shared Playlist snapshot; reuse and cleanup select by playlist_id (ADR-0006).
-- The partial unique index on (owner_id, playlist_id) WHERE deleted_at IS NULL does not cover
-- soft-deleted rows, so index the foreign key on its own.
CREATE INDEX courses_playlist_id_idx ON courses (playlist_id);
