package com.ulearn.sharing.api;

import java.time.Instant;
import java.util.UUID;

/**
 * A share link owned by the current user. {@code url} is populated only on creation: the plaintext
 * token is never stored, so it cannot be reconstructed when listing links later.
 */
public record ShareView(
    UUID id, ShareResourceType resourceType, UUID resourceId, String url, Instant createdAt) {}
