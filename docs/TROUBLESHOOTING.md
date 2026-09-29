# Troubleshooting

## Frontend scripts fail with syntax errors

Use Node.js 20+. The client scripts call `scripts/with-modern-node.sh`, which uses a modern nvm Node if the system `node` is too old.

## JWT startup failure

Set `Jwt__Key` to a non-placeholder 32+ byte secret.

## Google login returns 503

Set `Authentication__Google__ClientId`.

## Migration fails on unique indexes

Check for duplicate enrollments, certificates, or payment transaction IDs before applying the migration to production.
