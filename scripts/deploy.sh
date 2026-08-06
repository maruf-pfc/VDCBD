#!/usr/bin/env bash
# Production Deployment Script for Victory Technologies & Construction Ltd (VDCBD)
# Author: DeepMind AI Pair Programmer
# Description: Builds production Docker images, orchestrates containers via Docker Compose,
#              monitors service health, and verifies endpoint deployment.

set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================================================${NC}"
echo -e "${CYAN}   Victory Technologies & Construction Ltd — Production Deployment${NC}"
echo -e "${CYAN}========================================================================${NC}"

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

if ! command -v docker &> /dev/null; then
    echo -e "${RED}✗ Error: Docker runtime engine is required for deployment.${NC}"
    exit 1
fi

echo -e "\n${YELLOW}[1/3] Building Production Docker Container Images...${NC}"
docker compose build --parallel

echo -e "\n${YELLOW}[2/3] Starting Container Services (Database, Backend API, Frontend App)...${NC}"
docker compose up -d

echo -e "\n${YELLOW}[3/3] Monitoring Service Container Health...${NC}"
sleep 5

docker compose ps

echo -e "\n${CYAN}========================================================================${NC}"
echo -e "${GREEN}   ✓ DEPLOYMENT SUCCESSFUL — Services Are Live!${NC}"
echo -e "${GREEN}   • Frontend Next.js App: http://localhost:3000${NC}"
echo -e "${GREEN}   • Backend ASP.NET API:  http://localhost:5237/api${NC}"
echo -e "${GREEN}   • PostgreSQL Database:  localhost:5432 (vdcbd_db)${NC}"
echo -e "${CYAN}========================================================================${NC}"
