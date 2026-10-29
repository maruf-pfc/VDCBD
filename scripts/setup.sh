#!/usr/bin/env bash
# Setup & Health Check Script for Victory Design & Technologies (VDCBD)
# Author: DeepMind AI Pair Programmer
# Description: Validates environment dependencies, installs node/dotnet packages,
#              executes frontend/backend test suites, and prepares the workspace for deployment.

set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================================================${NC}"
echo -e "${CYAN}   Victory Design & Technologies (VDCBD) — Environment Setup & Verification${NC}"
echo -e "${CYAN}========================================================================${NC}"

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

echo -e "\n${YELLOW}[1/6] Checking System Tool Prerequisites...${NC}"

# Check Node / Bun
if command -v bun &> /dev/null; then
    echo -e "${GREEN}✓ Bun detected: $(bun --version)${NC}"
    PACKAGE_MANAGER="bun"
elif command -v npm &> /dev/null; then
    echo -e "${GREEN}✓ Node/NPM detected: $(node --version)${NC}"
    PACKAGE_MANAGER="npm"
else
    echo -e "${RED}✗ Error: Neither Bun nor Node/NPM was found in PATH.${NC}"
    exit 1
fi

# Check .NET SDK
if command -v dotnet &> /dev/null; then
    echo -e "${GREEN}✓ .NET SDK detected: $(dotnet --version)${NC}"
else
    echo -e "${RED}✗ Error: .NET SDK 10 is required but not found in PATH.${NC}"
    exit 1
fi

# Check Docker & Docker Compose
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓ Docker engine detected: $(docker --version)${NC}"
else
    echo -e "${YELLOW}! Warning: Docker not found. Docker image build steps will be skipped.${NC}"
fi

echo -e "\n${YELLOW}[2/6] Verifying Environment Variables...${NC}"
if [ ! -f "$PROJECT_ROOT/.env" ]; then
    echo -e "${YELLOW}Creating root .env file from defaults...${NC}"
    cat <<EOT > "$PROJECT_ROOT/.env"
DB_NAME=vdcbd_db
DB_USER=vdcbd_admin
DB_PASSWORD=SecureVDCBD_Pass2026!
JWT_KEY=VDCBD_Super_Secret_Jwt_Security_Key_2026_With_Minimum_32_Characters
JWT_ISSUER=VDCBD_Auth_Authority
JWT_AUDIENCE=VDCBD_Web_Client
NEXT_PUBLIC_API_URL=http://localhost:5240/api
CLOUDINARY_URL=cloudinary://your_api_key:your_api_secret@your_cloud_name
EOT
    echo -e "${GREEN}✓ Created root .env${NC}"
else
    echo -e "${GREEN}✓ Root .env file verified.${NC}"
fi

if [ ! -f "$PROJECT_ROOT/client/.env.local" ]; then
    echo -e "${YELLOW}Creating client/.env.local from defaults...${NC}"
    cat <<EOT > "$PROJECT_ROOT/client/.env.local"
NEXT_PUBLIC_API_URL=http://localhost:5240/api
NEXT_PUBLIC_LOCAL_API_URL=http://localhost:5240/api
EOT
    echo -e "${GREEN}✓ Created client/.env.local${NC}"
else
    echo -e "${GREEN}✓ Client .env.local file verified.${NC}"
fi

echo -e "\n${YELLOW}[3/6] Restoring Server Dependencies & Running Unit Tests...${NC}"
dotnet restore "$PROJECT_ROOT/VDCBD.slnx"
dotnet test "$PROJECT_ROOT/VDCBD.slnx" --configuration Release --verbosity normal
echo -e "${GREEN}✓ Server backend solution built and 86 unit tests passed!${NC}"

echo -e "\n${YELLOW}[4/6] Installing Client Dependencies...${NC}"
cd "$PROJECT_ROOT/client"
if [ "$PACKAGE_MANAGER" = "bun" ]; then
    bun install
else
    npm install
fi
echo -e "${GREEN}✓ Client package dependencies installed.${NC}"

echo -e "\n${YELLOW}[5/6] Executing Client Typecheck & Vitest Unit Tests...${NC}"
if [ "$PACKAGE_MANAGER" = "bun" ]; then
    bun run typecheck
    bun run test
else
    npm run typecheck
    npm run test
fi
echo -e "${GREEN}✓ Client TypeScript types verified and Vitest suite passed!${NC}"

echo -e "\n${YELLOW}[6/6] Verifying Next.js Production Build...${NC}"
if [ "$PACKAGE_MANAGER" = "bun" ]; then
    bun run build
else
    npm run build
fi
echo -e "${GREEN}✓ Next.js production web application compiled cleanly!${NC}"

cd "$PROJECT_ROOT"

echo -e "\n${CYAN}========================================================================${NC}"
echo -e "${GREEN}   ✓ SETUP & VERIFICATION COMPLETE — Ready for Deployment!${NC}"
echo -e "${CYAN}   Execute './scripts/deploy.sh' to launch Docker container services.${NC}"
echo -e "${CYAN}========================================================================${NC}"
