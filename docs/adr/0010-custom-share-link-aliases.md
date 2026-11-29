# ADR-0010: Custom share-link aliases are guessable by design

- **Status**: Accepted
- **Date**: 2026-11-29

## Context

Share links were generated only as unguessable random tokens (ADR-0002). Owners asked for readable
links they choose themselves, such as `.../s/my-study-plan`.

## Decision

A share link MAY carry an optional owner-chosen alias. Generated links keep the unguessable-token
property; an alias is stored in plaintext (it must resolve directly) and is unique among links. An
alias exposes only the read-only contents of a Course or Compilation — never progress or owner data
(ADR-0002) — so choosing a guessable or enumerable alias leaks nothing private.

## Consequences

- Aliases are case-insensitively unique among active links; a taken alias is rejected with `409`.
- Aliases are validated (charset, length kept below the token length so an alias cannot shadow a
  generated token, and a small reserved set) and are set only at creation.
- The "unguessable token" guarantee applies only to generated links; the sharing spec states this.
