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


---

## Audit & Remediation Pass 2 (2027-01-01)

Branch: `fix/audit-remediation`

### Confirmed Issues Fixed

| ID | Severity | File(s) | Fix |
| --- | --- | --- | --- |
| SEC-15 | Critical | `server/VDCBD.API/Controllers/UserController.cs` | Replaced `[AllowAnonymous]` with `[Authorize(Roles = "Admin")]` on `GET /api/user/summary`, `GET /api/user`, `GET /api/user/{id}`, and `GET /api/user/export`. |
| SEC-16 | Critical | `server/VDCBD.API/Controllers/CourseFeedbackController.cs` | Stopped exposing `UserEmail` (`null`) on anonymous endpoints `GET /api/coursefeedback/course/{courseId}` and `GET /api/coursefeedback/public`. |
| SEC-17 | Critical | `server/VDCBD.API/Controllers/WebhookController.cs` | Added HMAC-SHA256 `X-Hub-Signature-256` / `X-Webhook-Secret` authentication on `POST /api/webhook/whatsapp`, constant-time `verify_token` comparison on `GET`, and moved Gemini API key from URL query string to `x-goog-api-key` header. |
| SEC-18 | Critical | `server/VDCBD.API/Program.cs`, `server/VDCBD.Application/Validators/AuthValidators.cs` | Fixed `AddValidatorsFromAssemblyContaining<RegisterRequestDtoValidator>()` (previously scanned `VDCBD.API`, which had 0 validators) and aligned password minimum length to `8` to match Identity policy. |
| SEC-19 | High | `server/VDCBD.Infrastructure/Services/UserService.cs` | Neutralized CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`); added role allowlist (`Admin`, `Instructor`, `Student`, `User`); checked Identity role via `IsInRoleAsync`; updated security stamp & revoked refresh tokens on role change/deactivation; fixed `BulkUpdateStatusAsync` last-admin bypass; clamped API `pageSize` to `[1, 100]` while keeping internal export cap at `10000`. |
| SEC-20 | High | `server/VDCBD.Domain/Common/PagedResult.cs`, `CourseService.cs`, `SeminarService.cs` | Clamped `PaginationParams.PageNumber >= 1` and `pageSize` to `[1, 100]`. |
| SEC-21 | High | `server/VDCBD.API/Program.cs`, `AuthController.cs` | Added `auth-strict` rate-limiting policy (10 req/min/IP) on `login`, `google-login`, `verify-email`, `reset-password`, `refresh-token`, and `revoke-token`. |
| SEC-22 | High | `server/VDCBD.API/Program.cs`, `PaymentController.cs` | Added `ForwardedHeaders:KnownNetworks` CIDR + `ForwardLimit` support (Issue #69); added `UseHsts()` in non-Development; replaced `Headers.Append` with indexer assignment; stopped passing untrusted `Request.Scheme://Request.Host` in `PaymentController`; prevented `.env` loader from overriding existing OS/container env vars; required non-empty `security_stamp` claim in `OnTokenValidated`. |
| SEC-23 | High | `server/VDCBD.Infrastructure/Services/FileUploadService.cs` | Sanitized Cloudinary Search `query` parameter to safe characters before interpolating into search DSL. |
| SEC-24 | High | `server/VDCBD.Infrastructure/Services/CourseModuleService.cs` | Applied `IsWebUrl` (HTTP/HTTPS only) validation to non-empty `VideoUrl` on lesson create and update. |
| SEC-25 | Medium | `server/VDCBD.Infrastructure/Services/PaymentService.cs` | Rejected invoice PDF generation/download for non-verified/non-refunded payments (`Pending`, `Failed`, etc.). |
| SEC-26 | Medium | `server/VDCBD.Infrastructure/Services/AuthService.cs` | Verified password before returning deactivated-account (`403`) errors to prevent account-status disclosure on wrong password. |
| BUG-08 | Medium | `server/VDCBD.Infrastructure/Services/SeminarService.cs` | Replaced `KeyNotFoundException` (500) with `NotFoundException` (404) and removed fabricated static sparkline history arrays. |
| BUG-09 | Medium | `server/VDCBD.Infrastructure/Services/BlogService.cs` | Added `MaxCommentDepth = 10` recursion guard in `MapToCommentDto`. |
| BUG-10 | Medium | `server/VDCBD.Infrastructure/Services/ProgressService.cs` | Handled concurrent final-lesson `DbUpdateException` in `TryIssueCertificateAsync`. |
| PERF-11 | Medium | `server/VDCBD.Infrastructure/Services/UploadJobService.cs` | Added 30-minute TTL eviction for completed bulk-upload jobs to prevent unbounded memory growth. |
| OPS-01 | High | `server/Dockerfile`, `client/Dockerfile` | Configured runtime containers to run as non-root (`$APP_UID` / `node`). |
| BUG-11 | Low | `client/lib/api.ts`, `client/vitest.config.ts`, `client/vitest.setup.ts` | Added `30000ms` axios timeout; fixed Node 26 `localStorage` stub shadowing jsdom in Vitest; replaced deprecated `__dirname` with `import.meta.dirname`. |

### Verification Results (Pass 2)

- Frontend Vitest: **13/13 passed** (5 test files, including previously failing `stores/auth.store.test.ts`).
- Frontend TypeScript (`tsc --noEmit --project tsconfig.typecheck.json`): **passed (exit 0)**.
- Frontend ESLint: **passed (exit 0)**.
- Backend xUnit (`dotnet test VDCBD.slnx --no-restore`): **140/140 passed** (including 14 new tests in `SecurityRemediationTests.cs`).

### Remaining / Deferred Items (Requiring Migration, Credentials, or Human Decisions)

- **Database migration**: Change financial/audit FKs (`PaymentRecord`, `InvoiceRecord`, `RefundRecord`, `Certificate`) from `DeleteBehavior.Cascade` to `DeleteBehavior.Restrict` and set `decimal(18,2)` precision on `Course.Price`, `PaymentRecord.Amount`, and `RefundRecord.Amount`.
- **Database transactions**: Wrap multi-step payment approval/refund/callback and bulk-delete flows in `CreateExecutionStrategy().ExecuteAsync` + `BeginTransactionAsync`.
- **In-memory aggregation & N+1**: Replace `PaymentService.GetPaymentSummaryStatsAsync` full-table load with SQL grouping; batch `UserService.BulkDeleteUsersAsync` admin checks; add `.AsNoTracking()` on remaining read-only services.
- **Auth/Webhook env vars required in prod**: Set `WhatsApp:AppSecret` (Meta) or `WhatsApp:WebhookSecret` (n8n), `ForwardedHeaders:KnownProxies`/`KnownNetworks` and `ForwardLimit` matching actual proxy topology (Issue #69).
- **NuGet advisory warnings**: `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.8 / `Microsoft.Extensions.Identity.Core` 10.0.8 / `Microsoft.OpenApi` 2.4.1 (`NU1902`/`NU1903`).
- **GitHub Issues**: Unauthenticated GitHub API returned `403` and `gh` CLI is not logged in, so open issues (#69, #68, #67, #65, #64, #63, #33, #62) could not be read or closed programmatically.
- **Frontend E2E / Docker build**: Playwright smoke test and `docker compose build` were not executed locally (no Docker daemon / isolated Postgres test DB in this session).
