-- App-wide preferences per user. A row is created on first save; until then the service returns the
-- documented defaults (LIGHT theme, PRIVATE default course visibility).
CREATE TABLE user_preferences (
    user_id                  UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    theme                    TEXT        NOT NULL DEFAULT 'LIGHT',
    default_course_visibility TEXT        NOT NULL DEFAULT 'PRIVATE',
    updated_at               TIMESTAMPTZ NOT NULL
);
