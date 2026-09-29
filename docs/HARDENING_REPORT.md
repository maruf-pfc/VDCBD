# Production hardening report

Date: 2026-09-29  
Branch: `chore/production-hardening`

## Outcome

Completed a first production-hardening pass focused on the highest-risk backend/security/database/client-boundary items, with characterization tests added before behavior-affecting changes.

## Commits in this pass

- `ca30105 docs: add production hardening audit`
- `2b70948 test: stabilize frontend verification scripts`
- `018e039 test: add critical behavior characterization coverage`
- `fd92c13 fix: harden payment enrollment and startup defaults`
- `0464991 fix: verify google login tokens server-side`
- `2b183d5 fix: record failed password attempts`
- `4e34771 fix: validate uploaded file content`
- `af776f3 perf: add production database indexes and constraints`
- `76a46f9 docs: document database indexes and capacity`
- `fba396f fix: harden chat api route`
- `bd61ef9 fix: add client security headers`

## Behavior-affecting fixes

| Area | Change | Why |
| --- | --- | --- |
| Payments | Manual enrollment now stores `Course.Price` from the server instead of trusting client-sent `Amount`. | Prevents underpayment by request tampering. |
| Payments | Payment approval and SSLCommerz callback reuse/reactivate an existing enrollment instead of blindly inserting. | Makes retries/idempotency safer. |
| SSLCommerz | Callback validation now checks amount, currency, and transaction ID against the local payment. | Prevents mismatched gateway callbacks from enrolling users. |
| Auth | Google login now validates ID token through Google tokeninfo and uses verified email/name. | Prevents impersonation via client-supplied email/name. |
| Auth | Failed password attempts are recorded and locked accounts return 423. | Enables Identity lockout policy. |
| Startup | JWT key must be non-empty, non-placeholder, and at least 32 UTF-8 bytes. | Prevents weak production token signing. |
| Uploads | Uploaded content is checked by magic bytes and size before Cloudinary upload. | Blocks spoofed file types and oversized images/videos. |
| Chat | `/api/chat` ignores caller-supplied system prompt, clamps input/context, rate-limits per instance/IP, sets Gemini timeout and output cap. | Reduces prompt injection, runaway cost, and abuse risk. |
| Client headers | Added HSTS/CSP and set obsolete `X-XSS-Protection` to `0`. | Improves browser-side security posture. |

## Test counts

| Suite | Before | After |
| --- | ---: | ---: |
| Backend xUnit | 46 | 55 |
| Frontend Vitest | 8 | 13 |

## Verification log

Passed during this pass:

- `dotnet test VDCBD.slnx` — 55/55 passing; existing `Microsoft.OpenApi` high-severity advisory warning remains.
- `bun run typecheck` — passing via `tsconfig.typecheck.json`.
- `bun run lint` — passing.
- `bun run test` — 13/13 passing.
- `bun run build` — passing.
- `docker compose build` — passing after moving the Node-version helper inside the client Docker context.

Not completed in this pass:

- `bun run test:e2e` — no Playwright setup/script exists yet.
- Lighthouse/bundle analyzer/query timing tables — require browser/runtime and representative data.
- `EXPLAIN (ANALYZE, BUFFERS)` before/after — pending staging PostgreSQL data; query checklist is in `docs/DB_INDEXES.md`.

## Migration list

| Migration | Purpose | Rollback |
| --- | --- | --- |
| `20260929171155_AddProductionIndexesAndConstraints` | Adds high-value indexes, unique constraints, and check constraints for payments/enrollments/certificates/published lists. | `dotnet ef database update 20260910153554_AddIsFeaturedReviewToProject` or migration `Down`; verify duplicate data before reapplying. |

## Remaining risks and deferred work

- Refresh-token rotation/reuse detection is still deferred; current JWT remains access-token only.
- Full pagination/output caching/projection pass is not complete.
- Public pages are still heavily client-rendered in many routes.
- Full design-system/UI primitive consolidation is not complete.
- Full docs set is now present but concise; screenshots, diagrams, Lighthouse, and deployment-specific screenshots should be added before marketplace submission.
- PostgreSQL data cleanup may be needed before applying unique indexes to a live database with duplicate historical rows.
- `Microsoft.OpenApi` transitive vulnerability warning remains and should be upgraded when compatible packages are available.
