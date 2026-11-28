CREATE TABLE compilations (
    id         UUID PRIMARY KEY,
    owner_id   UUID        NOT NULL REFERENCES users (id),
    title      TEXT        NOT NULL,
    visibility TEXT        NOT NULL DEFAULT 'PRIVATE',
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX compilations_owner_id_idx ON compilations (owner_id);

-- Ordered members; a Course appears at most once per compilation. Deleting a compilation removes
-- only its membership rows, never the member Courses (ADR-0002).
CREATE TABLE compilation_courses (
    compilation_id UUID    NOT NULL REFERENCES compilations (id) ON DELETE CASCADE,
    course_id      UUID    NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    position       INTEGER NOT NULL,
    PRIMARY KEY (compilation_id, course_id)
);
