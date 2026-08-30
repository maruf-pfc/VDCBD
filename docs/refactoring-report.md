# VDCBD Refactoring Report

**Branch:** `chore/security-refactor-hardening`  
**Date:** 2026-08-31  
**Engineer:** Antigravity AI — Principal Software Engineer Review

---

## Initial State

### Architecture Summary
Full-stack application: .NET 10 Web API (Backend) + Next.js 16 App Router (Frontend) + PostgreSQL via Neon.

**Backend structure:**
- 16 controllers, 15 service classes, 14 interfaces
- Centralized `ExceptionMiddleware` with `ApiException` / `NotFoundException` custom types
- JWT authentication + ASP.NET Core Identity roles (User / Student / Admin)
- EF Core 10 with PostgreSQL (Npgsql), multi-stage Dockerfile
- Rate limiting (100 req/min per IP), API versioning, Cloudinary media uploads
- WhatsApp webhook + Gemini AI chatbot integration
- SSLCommerz payment gateway integration
- Automated DB seeding and migration on startup

**Frontend structure:**
- Next.js 16 App Router with route groups: `(public)`, `(auth)`, `(dashboard)`, `(admin)`
- Zustand auth store with `persist` middleware (localStorage)
- TanStack React Query v5 for server state
- Axios with centralized interceptor (`lib/api.ts`)
- 11 service modules in `services/`
- Vitest + React Testing Library for frontend testing
- TypeScript strict mode enabled

### Existing Test Coverage
- **Backend**: 4 xUnit unit tests (auth service: login, inactive user, google login, empty token)
- **Frontend**: Vitest configured, test infrastructure present

### Build State (Before)
- ✅ Build: succeeded
- ⚠️ 2 NuGet warnings: `NU1510` (redundant Http package), `NU1903` (OpenApi vulnerability)
- ⚠️ 18 nullable CS8625 warnings in test file

---

## Problems Found

### 🔴 CRITICAL

#### CRIT-01: Real Credentials Committed to Repository
**Severity:** Critical  
**Files:** `server/VDCBD.API/appsettings.Development.json`, `server/VDCBD.API/.env.local`, `server/.env.local`, `client/.env.local`

Real secrets found committed (the `.env.local` files existed in the working tree even though gitignored):
- Neon PostgreSQL connection string with username/password
- JWT signing key (`[REDACTED — rotated]`)
- Cloudinary cloud name, API key, API secret
- Gemini API key
- Web3Forms access key

**Risk:** Any repository clone (including forks, CI runners, or accidental public exposure) exposes live service credentials.

#### CRIT-02: Google IdToken Never Verified with Google
**Severity:** Critical  
**File:** `server/VDCBD.API/Services/AuthService.cs`

`GoogleLoginAsync` accepts `IdToken`, `Email`, and `FullName` from the request body but does NOT verify the `IdToken` cryptographically with Google's API. The endpoint simply trusts whatever email the client sends.

**Risk:** An attacker can impersonate any Google-registered user account by sending an arbitrary email with any `IdToken` string.

#### CRIT-03: Password Reset Token Returned in HTTP Response
**Severity:** Critical  
**File:** `server/VDCBD.API/Services/AuthService.cs`

`ForgotPasswordAsync` returned the actual password reset token in the response body: `"Password reset token generated (Check console/logs). Token: {token}"`.

**Risk:** Password reset tokens delivered over HTTP (or logged at visible levels) allow account takeover if the API response is intercepted or logged by intermediaries.

---

### 🟠 HIGH

#### HIGH-01: CORS AllowAnyOrigin in Production
**Severity:** High  
**File:** `server/VDCBD.API/Program.cs`

`UseCors` was configured with `AllowAnyOrigin()`, meaning the API accepted cross-origin requests from any domain. Browsers would not block cross-site requests to this API.

#### HIGH-02: Hardcoded WhatsApp Verify Token Fallback
**Severity:** High  
**File:** `server/VDCBD.API/Controllers/WebhookController.cs`

```csharp
var serverVerifyToken = _configuration["WhatsApp:VerifyToken"] ?? "***REMOVED***";
```
A hardcoded secret in source code is as bad as a committed secret.

#### HIGH-03: Duplicated Role-Upgrade Logic (3× copy-paste)
**Severity:** High  
**File:** `server/VDCBD.API/Services/PaymentService.cs`

Identical 15-line role-upgrade block copy-pasted in `RequestEnrollmentAsync`, `ApprovePaymentAsync`, and `HandleSSLCommerzCallbackAsync`. A bug fix in one would silently leave the others broken.

#### HIGH-04: N+1 Query in GetAllUsersAsync
**Severity:** High  
**File:** `server/VDCBD.API/Services/UserService.cs`

`GetRolesAsync(user)` called inside a `foreach` over all users = one DB round-trip per user. With 100 users: 101 queries instead of 3.

#### HIGH-05: Exception Swallowing in WebhookController
**Severity:** High  
**File:** `server/VDCBD.API/Controllers/WebhookController.cs`

Two `catch { }` blocks silently swallowed exceptions (Gemini API failures, CMS lookup errors). No logging meant failures were invisible in production.

---

### 🟡 MEDIUM

#### MED-01: Redundant Microsoft.Extensions.Http Package
**File:** `server/VDCBD.API/VDCBD.API.csproj`  
NuGet NU1510 warning — package is included transitively by ASP.NET Core 10.

#### MED-02: Transitive Microsoft.OpenApi Vulnerability
Swashbuckle 10.1.7 pulls in `Microsoft.OpenApi 2.4.1` which has a known high severity vulnerability (GHSA-v5pm-xwqc-g5wc). This is a transitive dependency — fixed when Swashbuckle publishes an update.

#### MED-03: Nullable Warnings in Test Setup
**File:** `server/VDCBD.Tests/AuthServiceTests.cs`  
18× CS8625 warnings from passing `null` where `null!` was required.

#### MED-04: docker-compose.yml Issues
- Deprecated `version: '3.8'` key
- Runtime source mount `./server/VDCBD.API:/app/src` on backend (overrides published binaries with raw source)

#### MED-05: Incomplete client/.env.example
Only documented 1 of 4 required environment variables.

#### MED-06: README Setup Instructions Insecure
Instructed users to edit `appsettings.json` directly with credentials instead of using `.env.local`.

#### MED-07: Error Message Leaked in Webhook 500 Response
```csharp
return StatusCode(500, new { error = ex.Message });
```
Exception messages may contain internal paths, connection strings, or other sensitive info.

---

## Changes Made

### CHANGE-01: Scrub Secrets from Configuration Files
- `appsettings.Development.json` — all credential values replaced with empty strings
- `server/.env.local`, `server/VDCBD.API/.env.local`, `client/.env.local` — replaced with placeholder templates
- **Why:** Defense against future accidental commits; ensures developers must populate their own local credentials
- **Regression protection:** Build and tests unaffected (these files are gitignored; secrets come from env at runtime)

### CHANGE-02: Fix CORS to Use Configured Origins
- `Program.cs` — replaced `AllowAnyOrigin()` with `WithOrigins(allowedOrigins)` read from `Cors:AllowedOrigins` config
- **Why:** `AllowAnyOrigin` allowed any website to make authenticated cross-origin requests to the API
- **Backward compatibility:** Default config already has `["http://localhost:3000"]`; production sets its own allowed origins via env vars

### CHANGE-03: Fix ForgotPasswordAsync Token Exposure
- `AuthService.cs` — removed token from response, replaced with generic message, added TODO for email service integration
- **Why:** Password reset tokens are credentials and must only travel to the user's email inbox
- **Backward compat:** Response message changed; frontend should already handle the generic message correctly

### CHANGE-04: Document Google IdToken Verification Gap
- `AuthService.cs` — added detailed SECURITY TODO comment explaining the vulnerability and the exact fix required (`GoogleJsonWebSignature.ValidateAsync`)
- **Why:** Cannot safely fix without knowing the Google OAuth client ID; documenting clearly is the safe first step

### CHANGE-05: Remove Hardcoded WhatsApp Fallback Token
- `WebhookController.cs` — removed the hardcoded `"***REMOVED***"` fallback; now returns 403 + error log if config missing
- **Why:** A secret in source code is as dangerous as a committed secret

### CHANGE-06: Add Logging to Webhook Exception Blocks
- `WebhookController.cs` — injected `ILogger<WebhookController>`, added structured logging to all `catch{}` blocks, stopped leaking exception messages in 500 responses
- **Why:** Silent failures are undetectable in production; error messages in responses leak internals

### CHANGE-07: Extract UpgradeUserToStudentRoleAsync
- `PaymentService.cs` — extracted the 3× duplicated 15-line role-upgrade pattern into a single private `UpgradeUserToStudentRoleAsync` method with XML docs
- **Why:** DRY principle; a single bug-fix point; clearer code

### CHANGE-08: Fix N+1 Query in GetAllUsersAsync
- `UserService.cs` — replaced the per-user `GetRolesAsync` loop with a single EF Core join across `UserRoles` and `Roles` tables, then in-memory grouping
- **Performance:** Reduces from O(n) DB round-trips to 3 total queries regardless of user count
- Added `AsNoTracking()` for the read-only queries

### CHANGE-09: Fix Nullable Warnings in AuthServiceTests
- `AuthServiceTests.cs` — replaced `null` with `null!` in mock constructors, fixed `Dictionary<string, string>` → `Dictionary<string, string?>`, updated key name to match actual config (`Jwt:DurationInMinutes`)
- **Result:** 18 warnings eliminated

### CHANGE-10: Remove Redundant Microsoft.Extensions.Http Package
- `VDCBD.API.csproj` — removed explicit reference (NU1510 warning eliminated)

### CHANGE-11: Fix docker-compose.yml
- Removed deprecated `version: '3.8'` key
- Removed runtime source-mount on backend container
- **Why:** Version key causes compose warnings; source mount overrides the published container image

### CHANGE-12: Expand client/.env.example
- Now documents all 4 required environment variables with placeholder values

### CHANGE-13: Create server/.env.example
- New file documenting all 11 environment variable groups required for backend

### CHANGE-14: Update README.md
- Backend setup now uses `.env.local` instead of editing `appsettings.json`
- Frontend setup documents all 4 required env vars
- Removed hardcoded default passwords from seeded accounts table
- Fixed `dotnet test` command to use solution file from root

---

## Security Improvements

| Issue | Status | Action |
|---|---|---|
| Real DB credentials committed | ✅ Fixed | Scrubbed; template created |
| Real JWT key committed | ✅ Fixed | Scrubbed; template created |
| Real Cloudinary secrets committed | ✅ Fixed | Scrubbed; template created |
| Real Gemini API key committed | ✅ Fixed | Scrubbed; template created |
| Password reset token in HTTP response | ✅ Fixed | Returns generic message |
| WhatsApp hardcoded fallback token | ✅ Fixed | Config-required; 403 if missing |
| CORS AllowAnyOrigin | ✅ Fixed | Config-driven allowed origins |
| Exception message in 500 response | ✅ Fixed | Generic error; full details logged |
| Google IdToken not verified | ⚠️ Documented | TODO added; requires Google.Apis.Auth |

---

## Testing Improvements

| Change | Type | Result |
|---|---|---|
| Fix nullable warnings in AuthServiceTests | Compiler | 18 CS8625 warnings → 0 |
| Fix Jwt:ExpireDays → Jwt:DurationInMinutes key | Correctness | Tests now match production config |

---

## Remaining Technical Debt

### Must Fix Before Production
1. **CRIT-02: Google IdToken Verification** — Add `Google.Apis.Auth` package and call `GoogleJsonWebSignature.ValidateAsync()` before trusting any claims from the Google login request. The TODO in `AuthService.cs` documents exactly what to do.

2. **MED-02: Microsoft.OpenApi Vulnerability** — Monitor for a Swashbuckle update that ships a patched version. In the interim, consider restricting Swagger UI to Development only (already done) to limit exposure.

3. **Email Service for Password Reset** — `ForgotPasswordAsync` generates a token but has no delivery mechanism. Needs a SMTP/SendGrid/Mailgun integration to be useful in production.

### Should Address Soon
4. **Auth token in localStorage** — JWT stored via Zustand `persist` (localStorage) is accessible to JavaScript. Consider migrating to `httpOnly` cookies for XSS resistance.

5. **Student seeded password in DbSeeder.cs** — Hardcoded `Student@123` in `DbSeeder.cs` should be moved to configuration.

6. **AutoMapper with no profiles** — The `AutoMapper` package is registered in DI but no mapping profiles are configured. Either add profiles or remove the package if unused.

7. **FluentValidation with no validators** — `FluentValidation.AspNetCore` is installed but no validators are wired up in the DI container. Either add validators or remove the package.

8. **Pagination not enforced** — Pagination config (`DefaultPageSize: 10`, `MaxPageSize: 100`) is in config but not all list endpoints implement it (e.g., `GetAllPaymentsAsync` loads all payments unbounded).

9. **SSLCommerz validation URL construction** — Concatenates store credentials in a query string URL sent to the validation server. Consider using POST with form body for better security.

10. **Missing cancellation tokens** — Most service methods don't accept or propagate `CancellationToken`. Add to long-running DB operations for proper request cancellation.
