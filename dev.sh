#!/usr/bin/env bash
# ==============================================================================
# VDCBD Unified Development & DevOps Orchestrator
# Runs .NET 10 Clean Architecture backend & Next.js 16 frontend concurrently
# Usage:
#   ./dev.sh         # Start dev servers (Backend: http://localhost:5240, Frontend: http://localhost:3000)
#   ./dev.sh test    # Run backend xUnit & frontend Vitest suites
#   ./dev.sh build   # Build .NET solution & check TypeScript types
#   ./dev.sh check   # Full pipeline validation (build, typecheck, lint, test)
# ==============================================================================

set -eo pipefail

# Path resolution
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$ROOT_DIR/server"
CLIENT_DIR="$ROOT_DIR/client"

# Toolchain detection
export PATH="$HOME/.dotnet:$HOME/.dotnet/tools:$HOME/.bun/bin:$HOME/.cargo/bin:$PATH"
if [ -d "$HOME/.nvm/versions/node" ]; then
  LATEST_NODE="$(ls -d "$HOME/.nvm/versions/node"/* 2>/dev/null | sort -V | tail -n 1)/bin"
  [ -d "$LATEST_NODE" ] && export PATH="$LATEST_NODE:$PATH"
fi

# Color helpers
BLUE='\033[0;34m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

cleanup() {
  echo -e "\n${YELLOW}Stopping VDCBD development services...${NC}"
  kill $(jobs -p) 2>/dev/null || true
  wait 2>/dev/null || true
  echo -e "${GREEN}All services stopped cleanly.${NC}"
}
trap cleanup EXIT INT TERM

run_client() {
  local script="$1"
  shift
  case "${OSTYPE:-}" in
    msys*|cygwin*|win32*)
      (cd "$CLIENT_DIR" && PATH="$CLIENT_DIR/node_modules/.bin:$PATH" ./scripts/with-modern-node.sh "$@")
      ;;
    *)
      (cd "$CLIENT_DIR" && if command -v bun &>/dev/null; then bun run "$script"; else npm run "$script"; fi)
      ;;
  esac
}

run_build() {
  echo -e "${CYAN}Building .NET Clean Architecture solution (VDCBD.slnx)...${NC}"
  dotnet build "$ROOT_DIR/VDCBD.slnx"
  echo -e "${GREEN}✓ Backend build succeeded.${NC}\n"

  echo -e "${CYAN}Checking Frontend TypeScript types...${NC}"
  run_client typecheck tsc --noEmit --project tsconfig.typecheck.json
  echo -e "${GREEN}✓ Frontend typecheck succeeded.${NC}"
}

run_tests() {
  echo -e "${CYAN}Running Backend Unit & Characterization Tests (82 tests)...${NC}"
  dotnet test "$ROOT_DIR/VDCBD.slnx" --verbosity normal
  echo -e "${GREEN}✓ All backend tests passed.${NC}\n"

  echo -e "${CYAN}Running Frontend Tests (Vitest)...${NC}"
  run_client test vitest run
  echo -e "${GREEN}✓ All frontend tests passed.${NC}"
}

run_check() {
  echo -e "${CYAN}====================================================${NC}"
  echo -e "${CYAN}   Running Full VDCBD CI/CD Validation Check        ${NC}"
  echo -e "${CYAN}====================================================${NC}"
  run_build
  echo ""
  echo -e "${CYAN}Running Frontend ESLint check...${NC}"
  run_client lint eslint
  echo -e "${GREEN}✓ Frontend ESLint passed.${NC}\n"
  run_tests
  echo ""
  echo -e "${GREEN}====================================================${NC}"
  echo -e "${GREEN}   ✓ All validations passed successfully!           ${NC}"
  echo -e "${GREEN}====================================================${NC}"
}

run_dev() {
  echo -e "${CYAN}====================================================${NC}"
  echo -e "${CYAN}   Starting VDCBD Development Environment           ${NC}"
  echo -e "${CYAN}====================================================${NC}"

  # 1. Start backend (.NET 10 Web API)
  echo -e "${GREEN}[Backend]${NC} Starting .NET Web API on ${BLUE}http://localhost:5240${NC}..."
  (cd "$SERVER_DIR/VDCBD.API" && dotnet run --urls "http://localhost:5240") &

  # 2. Start frontend (Next.js 16)
  echo -e "${GREEN}[Frontend]${NC} Starting Next.js Client on ${BLUE}http://localhost:3000${NC}..."
  if ! command -v bun &>/dev/null && ! command -v npm &>/dev/null; then
    echo -e "${RED}Error: Neither bun nor npm found in PATH.${NC}"
    exit 1
  fi
  run_client dev next dev --turbopack -p 3000 &

  wait
}

case "${1:-run}" in
  build)
    run_build
    ;;
  test)
    run_tests
    ;;
  check)
    run_check
    ;;
  run|dev)
    run_dev
    ;;
  *)
    echo "Usage: ./dev.sh [run|build|test|check]"
    exit 1
    ;;
esac
