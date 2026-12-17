#!/usr/bin/env bash
# Capture Supabase values into .env.local via the CLIPBOARD (macOS pbpaste), so
# you never type or paste them visibly. For each value: click its Copy button in
# the Supabase dashboard, come back here, press Enter. The clipboard content is
# written verbatim to .env.local (git-ignored). Press 's' then Enter to skip.
#
# Run:  bash scripts/setup-supabase-env.sh
set -euo pipefail
ENV_FILE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/.env.local"
touch "$ENV_FILE"
command -v pbpaste >/dev/null || { echo "pbpaste not found (macOS only)."; exit 1; }

set_kv() {
  local key="$1" val="$2" tmp; tmp="$(mktemp)"
  grep -v -E "^${key}=" "$ENV_FILE" > "$tmp" || true
  printf '%s=%s\n' "$key" "$val" >> "$tmp"
  mv "$tmp" "$ENV_FILE"
}

grab() {
  local key="$1" label="$2" hint="$3" ans val
  printf '\n%s\n  → Click Copy for: %s\n  → Then press Enter here (or type s + Enter to skip): ' "$label" "$hint"
  read -r ans || true
  [ "$ans" = "s" ] && { echo "  – $key skipped"; return; }
  val="$(pbpaste)"
  val="${val%$'\n'}"; val="${val#"${val%%[![:space:]]*}"}"; val="${val%"${val##*[![:space:]]}"}"
  if [ -z "$val" ]; then echo "  ! clipboard empty — $key NOT set"; return; fi
  set_kv "$key" "$val"
  echo "  ✓ $key set (${#val} chars, starts '${val:0:6}…')"
}

echo "=== Supabase .env.local setup via clipboard (no visible paste) ==="
grab NEXT_PUBLIC_SUPABASE_URL             "1/4 Project URL"          "Settings → API → Project URL"
grab NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY "2/4 anon / publishable"   "Settings → API → anon public"
grab SUPABASE_SERVICE_ROLE_KEY            "3/4 service_role secret"  "Settings → API → service_role"
grab SUPABASE_DB_URL                      "4/4 DB connection URI"    "Settings → Database → Connection string → URI (5432)"

grep -qE '^NEXT_PUBLIC_NOVA_DATA_MODE=' "$ENV_FILE" || set_kv NEXT_PUBLIC_NOVA_DATA_MODE local
echo
echo "Done. .env.local keys (values never shown in full):"
awk -F= '/^[[:space:]]*#/{next}/^[[:space:]]*$/{next}{printf "  %-38s %s\n",$1,(length($0)>length($1)+1?"set":"empty")}' "$ENV_FILE"
