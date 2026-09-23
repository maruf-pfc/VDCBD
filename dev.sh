#!/usr/bin/env bash
# Run VDCBD Client (Next.js) and Server (.NET API) concurrently

set -e

# Ensure bun / node / dotnet in PATH
export PATH="$HOME/.dotnet:$HOME/.dotnet/tools:$HOME/.bun/bin:$HOME/.cargo/bin:$PATH"
if [ -d "$HOME/.nvm/versions/node" ]; then
  LATEST_NODE="$(ls -d "$HOME/.nvm/versions/node"/* 2>/dev/null | sort -V | tail -n 1)/bin"
  [ -d "$LATEST_NODE" ] && export PATH="$LATEST_NODE:$PATH"
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cleanup() {
  echo -e "\n\033[0;33mStopping VDCBD services...\033[0m"
  kill $(jobs -p) 2>/dev/null || true
  wait 2>/dev/null || true
  echo -e "\033[0;32mAll services stopped.\033[0m"
}
trap cleanup EXIT INT TERM

echo -e "\033[0;36m====================================================\033[0m"
echo -e "\033[0;36m   Starting VDCBD Development Environment           \033[0m"
echo -e "\033[0;36m====================================================\033[0m"

# 1. Start backend (.NET 10 Web API)
echo -e "\033[0;32m[Backend]\033[0m Starting .NET API on http://localhost:5240..."
dotnet run --project "$ROOT_DIR/server/VDCBD.API" &

# 2. Start frontend (Next.js 16 Client)
echo -e "\033[0;32m[Frontend]\033[0m Starting Next.js Client on http://localhost:3000..."
if command -v bun &>/dev/null; then
  (cd "$ROOT_DIR/client" && bun run dev) &
elif command -v npm &>/dev/null; then
  (cd "$ROOT_DIR/client" && npm run dev) &
else
  echo -e "\033[0;31mError: Neither bun nor npm found.\033[0m"
  exit 1
fi

wait
