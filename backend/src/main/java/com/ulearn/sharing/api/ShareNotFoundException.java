package com.ulearn.sharing.api;

/** Raised when a share link is unknown, revoked, or belongs to a resource the caller cannot use. */
public class ShareNotFoundException extends RuntimeException {

  public ShareNotFoundException(String message) {
    super(message);
  }
}
