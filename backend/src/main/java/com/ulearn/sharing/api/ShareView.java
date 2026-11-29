package com.ulearn.sharing.api;

import java.time.Instant;
import java.util.UUID;

/**
 * A share link owned by the current user. {@code slug} is the owner-chosen alias, or null for a
 * generated link. {@code url} is populated when the link can be reconstructed — always on creation,
 * and when listing a link with a slug — but is null for a listed generated link, whose plaintext
 * token is never stored.
 */
public record ShareView(
    UUID id,
    ShareResourceType resourceType,
    UUID resourceId,
    String url,
    String slug,
    Instant createdAt) {}
