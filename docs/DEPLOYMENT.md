# Deployment

## Database

Use Neon pooled connection string for the app and direct connection string for migrations. Apply EF migrations explicitly during deployment.

## Docker

```bash
cp .env.example .env
docker compose build
docker compose up -d
```

Set strong secrets before exposing the app publicly.
