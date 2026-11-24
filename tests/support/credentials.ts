/**
 * Returns the bootstrap owner credentials from the environment. Specs never
 * carry their own copy; `.env.example` documents the variable names.
 */
export function bootstrapCredentials() {
  const username = process.env.BOOTSTRAP_USERNAME
  const password = process.env.BOOTSTRAP_PASSWORD
  if (!username || !password) {
    throw new Error(
      'BOOTSTRAP_USERNAME and BOOTSTRAP_PASSWORD must be set for e2e specs (see .env.example)',
    )
  }
  return { username, password }
}
