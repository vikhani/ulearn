#!/usr/bin/env bash
# Starts the local stack: Postgres, Spring backend (:8080), and Vite frontend (:5173).
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

if [ ! -f .env ]; then
  echo "error: .env is missing; copy .env.example and fill in the values" >&2
  exit 1
fi

set -a
. ./.env
set +a

export DB_URL="jdbc:postgresql://localhost:${DB_PORT:-5433}/${DB_NAME:-ulearn}"

docker compose up -d db

boot_run_args=()
if [ -n "${SPRING_PROFILES_ACTIVE:-}" ]; then
  boot_run_args+=(--args="--spring.profiles.active=${SPRING_PROFILES_ACTIVE}")
fi

(cd backend && ./gradlew bootRun --console=plain ${boot_run_args[@]+"${boot_run_args[@]}"}) &
backend_pid=$!
trap 'kill "$backend_pid" 2>/dev/null || true' EXIT

(cd frontend && VITE_API_BASE_URL="$VITE_API_BASE_URL" npm run dev -- --port "${FRONTEND_PORT:-5173}" --host 0.0.0.0) &
frontend_pid=$!
trap 'kill "$backend_pid" "$frontend_pid" 2>/dev/null || true' EXIT

wait