package com.ulearn.accounts.api;

/** Thrown when the authenticated user has no account row. */
public class AccountNotFoundException extends RuntimeException {

  public AccountNotFoundException() {
    super("Account not found");
  }
}
