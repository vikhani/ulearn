-- Share links are stored as a SHA-256 hash of the token: the plaintext token is returned to the
-- owner once at creation and never persisted. A null revoked_at means the link is active.
CREATE TABLE shares (
    id            UUID PRIMARY KEY,
    token_hash    TEXT        NOT NULL,
    resource_type TEXT        NOT NULL,
    resource_id   UUID        NOT NULL,
    owner_id      UUID        NOT NULL REFERENCES users (id),
    created_at    TIMESTAMPTZ NOT NULL,
    revoked_at    TIMESTAMPTZ
);

CREATE UNIQUE INDEX shares_token_hash_idx ON shares (token_hash);

CREATE INDEX shares_resource_idx ON shares (resource_type, resource_id);

-- Sharing replaced the unused PUBLIC visibility with SHARED (ADR-0002).
UPDATE courses SET visibility = 'SHARED' WHERE visibility = 'PUBLIC';