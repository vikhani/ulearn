#!/usr/bin/env bash
# Validates the agent/tooling configuration: JSON and JSONC syntax, markdown
# frontmatter, file references from the agent docs, and obvious credentials.
# Exits non-zero if any check fails, reporting every problem it found.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

failures=0
fail() {
  echo "error: $*" >&2
  failures=$((failures + 1))
}
ok() {
  echo "  ok: $*"
}

# --- JSON and JSONC ---------------------------------------------------------

validate_json() {
  local file="$1"
  [ -f "$file" ] || return 0
  if node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' "$file" 2>/dev/null; then
    ok "json $file"
  else
    fail "invalid JSON: $file"
  fi
}

validate_jsonc() {
  local file="$1"
  [ -f "$file" ] || return 0
  # shellcheck disable=SC2016  # the JS replacement string "$1" must stay literal
  if node -e '
    const fs = require("fs");
    const text = fs.readFileSync(process.argv[1], "utf8");
    const withoutComments = text
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    JSON.parse(withoutComments);
  ' "$file" 2>/dev/null; then
    ok "jsonc $file"
  else
    fail "invalid JSONC: $file"
  fi
}

# --- Markdown frontmatter ---------------------------------------------------

# Checks the YAML frontmatter block: it is delimited by ---, every line is a
# key/value or list item, and the required keys are present.
validate_frontmatter() {
  local file="$1"
  shift
  [ -f "$file" ] || return 0
  if node - "$file" "$@" <<'NODE' 2>/dev/null
const fs = require("fs");
const [file, ...required] = process.argv.slice(2);
const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
if (lines[0] !== "---") {
  console.error("missing opening --- delimiter");
  process.exit(1);
}
const end = lines.indexOf("---", 1);
if (end === -1) {
  console.error("missing closing --- delimiter");
  process.exit(1);
}
const block = lines
  .slice(1, end)
  .filter((line) => line.trim() !== "" && !line.trim().startsWith("#"));
if (block.length === 0) {
  console.error("empty frontmatter block");
  process.exit(1);
}
for (const line of block) {
  if (!/^\s*([A-Za-z0-9_-]+:.*|-\s.*)$/.test(line)) {
    console.error(`not a YAML key/value or list item: ${line}`);
    process.exit(1);
  }
}
const keys = block
  .map((line) => {
    const match = line.match(/^\s*([A-Za-z0-9_-]+):/);
    return match ? match[1] : null;
  })
  .filter(Boolean);
for (const key of required) {
  if (!keys.includes(key)) {
    console.error(`missing required frontmatter key: ${key}`);
    process.exit(1);
  }
}
NODE
  then
    ok "frontmatter $file"
  else
    fail "invalid frontmatter: $file"
  fi
}

# --- File references --------------------------------------------------------

# Files that are generated locally or intentionally not tracked; references to
# them are valid even though they are absent from a fresh clone.
LOCAL_ONLY_REFS=("RALPH.md" "opencode.json" ".mcp.json" "CLAUDE.md" "ralph.sh")

is_local_only() {
  local ref="$1"
  local allowed
  for allowed in "${LOCAL_ONLY_REFS[@]}"; do
    [ "$ref" = "$allowed" ] && return 0
  done
  return 1
}

validate_refs() {
  local file="$1"
  [ -f "$file" ] || return 0
  local dir
  dir="$(dirname "$file")"
  local ref
  while IFS= read -r ref; do
    [ -z "$ref" ] && continue
    is_local_only "$ref" && continue
    if [ ! -e "$ref" ] && [ ! -e "$dir/$ref" ]; then
      fail "broken reference in $file: $ref"
    fi
  done < <(
    {
      grep -oE '@[A-Za-z0-9_./-]+' "$file" | sed 's/^@//'
      grep -oE '\]\([^):#]+\)' "$file" | sed -E 's/^\]\(//; s/\)$//'
    } | grep -E '[./]' | sed -E 's/[.,;:]+$//' | sort -u
  )
}

# --- Obvious credentials ----------------------------------------------------

SECRET_PATTERN='-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|xox[baprs]-[A-Za-z0-9-]+|sk-[A-Za-z0-9]{20,}|(api[_-]?key|secret|password|passwd|token)["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9_./+-]{16,}["'"'"']'

validate_secrets() {
  local file="$1"
  [ -f "$file" ] || return 0
  local match
  if match="$(grep -nEI -e "$SECRET_PATTERN" "$file" 2>/dev/null)"; then
    fail "possible credential in $file: ${match%%$'\n'*}"
  fi
}

# --- Run --------------------------------------------------------------------

echo "Validating agent configuration..."

validate_json ".agent/tasks.json"
validate_json ".opencode/package.json"
validate_json ".claude/settings.json"
validate_json ".mcp.json"
validate_json "opencode.json"
for file in .agent/tasks/*.json; do
  validate_json "$file"
done

validate_jsonc ".opencode/opencode.jsonc"

for file in .opencode/commands/*.md .opencode/agents/*.md .claude/commands/**/*.md .claude/agents/*.md; do
  validate_frontmatter "$file" description
done
for file in .opencode/skills/*/SKILL.md .claude/skills/*/SKILL.md; do
  validate_frontmatter "$file" name description
done

validate_refs "AGENTS.md"
for file in docs/agents/*.md; do
  validate_refs "$file"
done

for file in AGENTS.md docs/agents/*.md .opencode/package.json .opencode/opencode.jsonc .claude/settings.json .mcp.json opencode.json .agent/tasks.json .agent/tasks/*.json .agent/PROMPT.md .agent/STEERING.md .agent/STRUCTURE.md; do
  validate_secrets "$file"
done

if [ "$failures" -gt 0 ]; then
  echo "agent configuration validation failed ($failures problem(s))" >&2
  exit 1
fi
echo "Agent configuration is valid."
