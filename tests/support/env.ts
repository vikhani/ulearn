import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Loads `.env` from the repository root into `process.env` without overriding
 * variables already provided by the shell. Keeps specs on the same runtime
 * configuration as the backend and dev server.
 */
export function loadRepoEnv(): void {
  const path = resolve(__dirname, '../../.env')
  if (!existsSync(path)) return

  for (const rawLine of readFileSync(path, 'utf8').split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const separator = line.indexOf('=')
    if (separator === -1) continue

    const name = line.slice(0, separator).trim()
    const rawValue = line.slice(separator + 1).trim()
    const value = rawValue.replace(/^(['"])(.*)\1$/, '$2')
    if (name && process.env[name] === undefined) process.env[name] = value
  }
}
