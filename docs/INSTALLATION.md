# Installation

## Prerequisites

- .NET SDK 10.x
- Bun 1.2+ or Node.js 20+
- PostgreSQL 15/16 or Neon PostgreSQL
- Cloudinary account for media storage

## Local setup

```bash
cp .env.example .env
cp server/.env.example server/VDCBD.API/.env.local
cp client/.env.example client/.env.local
./scripts/setup.sh
```

Run both apps:

```bash
./dev.sh
```

Frontend: `http://localhost:3000`  
API: `http://localhost:5240`
