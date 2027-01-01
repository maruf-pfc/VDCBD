# Deployment

## Database

Use Neon pooled connection string for the app and direct connection string for migrations. The API also applies pending EF migrations each time it starts,
so take a backup before deploying a new version.

## Backup, restore and rollback

`DATABASE_URL` is the direct (not pooled) `postgresql://` connection URL. Use
`pg_dump`/`pg_restore` at least as new as the database server.

```bash
# Before every deployment
pg_dump "$DATABASE_URL" -Fc -f vdcbd-$(date +%F-%H%M).dump

# Restore into a new, empty database, check it, then point the app at it
pg_restore --no-owner -d "$NEW_DATABASE_URL" vdcbd-YYYY-MM-DD-HHMM.dump
```

To roll back, redeploy the previous Git commit. Redeploying does not undo
migrations: if the release added one and the old code fails against the new
schema, restore the backup as above. Data written after the backup is not in it.
Dumps contain personal data, so store them encrypted and outside the repository.

## Docker

```bash
cp .env.example .env
docker compose build
docker compose up -d
```

Set strong secrets before exposing the app publicly.

## Live SSLCommerz payments

Configure `SSLCommerz__StoreId`, `SSLCommerz__StorePassword`, and
`SSLCommerz__BaseUrl=https://securepay.sslcommerz.com` using the hosting
provider's secret store. Set `Backend__BaseUrl` to the public HTTPS API origin
and `Frontend__BaseUrl` to the public frontend origin. The payment flow derives
callback and IPN URLs from the backend origin. Sandbox credentials are rejected
by default in Production; `SSLCommerz__AllowSandboxInProduction=true` is an
explicit staging/testing opt-in, never a live payment setting. Existing
payments and enrollment records are not changed by this configuration.

## Production handover checklist

- Confirm database backup and restore capability before applying migrations.
- Confirm main-branch CI, production build, container smoke and browser smoke.
- Confirm live environment variables and reverse-proxy configuration.
- Verify SSLCommerz callbacks and payment reconciliation with the merchant's
  authorized test process; never invent or replay a production transaction.
- Review accounts created by previous demo seeds; do not delete or disable
  existing accounts based only on their names. Verify ownership first.
- Review legacy course media at the CDN. API authorization does not make an
  already public CDN URL private. For migration, duplicate each asset with
  restricted delivery, verify playback and byte-range seeking for authorized
  students, update the database reference only after validation, and retire
  old public URLs only after verifying all references and backups. Public
  portfolio media must remain accessible.
- Verify live student/admin workflows and mobile layouts with authorized
  test accounts. CI browser smoke covers public and unauthenticated routes;
  it does not constitute a live production acceptance test.
