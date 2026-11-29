package com.ulearn.sharing.internal;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Generates unguessable share tokens (256 bits from {@link SecureRandom}) and hashes them for
 * storage, and validates owner-chosen slugs. Only a token hash is ever persisted; a slug is stored
 * in plaintext because it must resolve directly. Slugs are capped below the token length so a
 * chosen slug can never shadow a generated token.
 */
final class ShareTokens {

  private static final SecureRandom RANDOM = new SecureRandom();
  private static final int TOKEN_BYTES = 32;

  /** Slug charset and length: the 32-char ceiling sits below a 43-char generated token. */
  private static final Pattern SLUG = Pattern.compile("[A-Za-z0-9_-]{3,32}");

  private static final Set<String> RESERVED_SLUGS =
      Set.of("api", "health", "info", "error", "login", "logout", "new", "s");

  private ShareTokens() {}

  static String generate() {
    byte[] bytes = new byte[TOKEN_BYTES];
    RANDOM.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  static String hash(String token) {
    try {
      MessageDigest digest = MessageDigest.getInstance("SHA-256");
      return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException ex) {
      throw new IllegalStateException("SHA-256 is required to hash share tokens", ex);
    }
  }

  /** Returns a trimmed slug, or null when none was supplied so the caller generates a token. */
  static String normalizeSlug(String slug) {
    if (slug == null) {
      return null;
    }
    String trimmed = slug.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }

  /** A valid slug is 3-32 chars of {@code [A-Za-z0-9_-]} and not a reserved path word. */
  static boolean isValidSlug(String slug) {
    return SLUG.matcher(slug).matches() && !RESERVED_SLUGS.contains(slug.toLowerCase(Locale.ROOT));
  }
}
