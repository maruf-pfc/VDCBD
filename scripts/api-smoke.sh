#!/usr/bin/env bash
set -euo pipefail

# This test starts an API against a disposable database supplied by Backend CI.
# Refuse to run against arbitrary or production database connection strings.
[[ "${ConnectionStrings__DefaultConnection:-}" == "Host=127.0.0.1;Port=5432;Database=vdcbd_smoke;Username=smoke;Password=smoke-test-only" ]]
base=http://127.0.0.1:5240
log=$(mktemp)
dotnet run --project server/VDCBD.API --configuration Release --no-build --no-launch-profile >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$log"' EXIT
ready=false
for _ in $(seq 1 60); do
  if curl -fsS "$base/health/ready" >/dev/null 2>&1; then ready=true; break; fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 2
done
if [[ "$ready" != true ]]; then cat "$log"; exit 1; fi

status() { curl -sS -o /dev/null -w '%{http_code}' "$@"; }
[[ "$(status "$base/api/course")" == 200 ]]
[[ "$(status "$base/api/blog?publishedOnly=false")" == 200 ]]
[[ "$(status "$base/api/course/admin")" == 401 ]]
[[ "$(status "$base/api/seminar/summary")" == 401 ]]
[[ "$(status "$base/api/progress/certificate/download/00000000-0000-0000-0000-000000000000")" == 401 ]]

session=$(curl -fsS -H 'Content-Type: application/json' -d '{"fullName":"Smoke Test","email":"smoke-test@example.invalid","password":"SmokeTest!123"}' "$base/api/auth/register")
token=$(jq -er '.data.token' <<<"$session")
refresh=$(jq -er '.data.refreshToken' <<<"$session")
[[ "$(status -H "Authorization: Bearer $token" "$base/api/course/admin")" == 403 ]]
[[ "$(status -H "Authorization: Bearer $token" "$base/api/course/enrolled")" == 200 ]]
rotated=$(curl -fsS -H 'Content-Type: application/json' -d "$(jq -nc --arg token "$refresh" '{refreshToken:$token}')" "$base/api/auth/refresh-token")
new_refresh=$(jq -er '.data.refreshToken' <<<"$rotated")
[[ "$refresh" != "$new_refresh" ]]
[[ "$(status -H 'Content-Type: application/json' -d "$(jq -nc --arg token "$refresh" '{refreshToken:$token}')" "$base/api/auth/refresh-token")" == 401 ]]
echo "PostgreSQL API smoke checks passed."
