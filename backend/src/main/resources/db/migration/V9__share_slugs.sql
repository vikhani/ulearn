-- A share link may carry an owner-chosen slug in addition to the hashed token. The slug is stored in
-- plaintext because it must resolve directly; it is optional and unique among active links
-- (case-insensitively), and is kept shorter than a generated token so the two never collide.
ALTER TABLE shares ADD COLUMN slug TEXT;

CREATE UNIQUE INDEX shares_slug_idx ON shares (lower(slug))
    WHERE slug IS NOT NULL AND revoked_at IS NULL;
