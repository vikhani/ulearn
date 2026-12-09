package com.ulearn.accounts.api;

import java.util.UUID;

/** The authenticated user's profile as returned by the account API. */
public record AccountView(UUID id, String username, String displayName) {}
