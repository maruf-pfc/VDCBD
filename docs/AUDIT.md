# VDCBD Phase 0 Production Hardening Audit

Date: 2026-09-29  
Branch: `chore/production-hardening`  
Scope: `client/`, `server/VDCBD.API`, `server/VDCBD.Tests`, Docker files, scripts, CI workflow, and `.env.example` files.  
Rule for later phases: preserve current routes, JSON fields, database columns, and business rules unless a verified bug or security issue is explicitly fixed and recorded in `docs/HARDENING_REPORT.md`.

## Executive summary

VDCBD is functional and already has a clear split between a Next.js client and ASP.NET Core API, but it is not ThemeForest/CodeCanyon production-ready yet. The highest-risk gaps are auth/payment security, unbounded list endpoints, weak database constraints/indexing, excessive client-side rendering, inconsistent design-system usage, missing documentation, and missing critical integration/E2E tests.

No production code was changed during this audit. This file replaces the previous placeholder prompt in `docs/AUDIT.md`.

## Repository inventory

### Root, Docker, scripts, CI

- `README.md`
- `.env.example`
- `docker-compose.yml`
- `dev.sh`
- `scripts/setup.sh`
- `scripts/deploy.sh`
- `.github/workflows/ci-cd.yml`
- `VDCBD.slnx`
- `LICENSE`

### Backend controllers

- `server/VDCBD.API/Controllers/AuthController.cs`
- `server/VDCBD.API/Controllers/BlogController.cs`
- `server/VDCBD.API/Controllers/CmsController.cs`
- `server/VDCBD.API/Controllers/CourseController.cs`
- `server/VDCBD.API/Controllers/CourseFeedbackController.cs`
- `server/VDCBD.API/Controllers/CourseModuleController.cs`
- `server/VDCBD.API/Controllers/FaqController.cs`
- `server/VDCBD.API/Controllers/JobPostController.cs`
- `server/VDCBD.API/Controllers/PaymentController.cs`
- `server/VDCBD.API/Controllers/ProgressController.cs`
- `server/VDCBD.API/Controllers/ProjectController.cs`
- `server/VDCBD.API/Controllers/SeminarController.cs`
- `server/VDCBD.API/Controllers/ServiceController.cs`
- `server/VDCBD.API/Controllers/UploadController.cs`
- `server/VDCBD.API/Controllers/UserController.cs`
- `server/VDCBD.API/Controllers/WebhookController.cs`

### Backend endpoint inventory

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/google-login`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/change-password` `[Authorize]`
- `GET /api/blog`
- `GET /api/blog/{id:guid}`
- `GET /api/blog/slug/{slug}`
- `POST /api/blog` `[Admin]`
- `PUT /api/blog/{id:guid}` `[Admin]`
- `DELETE /api/blog/{id:guid}` `[Admin]`
- `POST /api/blog/{postId:guid}/comments` `[Authorize]`
- `DELETE /api/blog/comments/{commentId:guid}` `[Authorize]`
- `GET /api/cms`
- `GET /api/cms/{identifier}`
- `POST /api/cms` `[Admin]`
- `PUT /api/cms/{identifier}` `[Admin]`
- `DELETE /api/cms/{identifier}` `[Admin]`
- `GET /api/course`
- `GET /api/course/enrolled` `[Authorize]`
- `GET /api/course/{id}`
- `POST /api/course` `[Admin]`
- `PUT /api/course/{id}` `[Admin]`
- `DELETE /api/course/{id}` `[Admin]`
- `POST /api/coursefeedback` `[Authorize]`
- `GET /api/coursefeedback/course/{courseId}`
- `GET /api/coursefeedback/public`
- `GET /api/coursefeedback/admin` `[Admin]`
- `PUT /api/coursefeedback/admin/{id}/sentiment` `[Admin]`
- `GET /api/coursemodule/course/{courseId}` and `GET /api/coursemodule/by-course/{courseId}`
- `GET /api/coursemodule/{id}`
- `POST /api/coursemodule` `[Admin]`
- `PUT /api/coursemodule/{id}` `[Admin]`
- `DELETE /api/coursemodule/{id}` `[Admin]`
- `POST /api/coursemodule/lessons` `[Admin]`
- `PUT /api/coursemodule/lessons/{id}` `[Admin]`
- `DELETE /api/coursemodule/lessons/{id}` `[Admin]`
- `POST /api/coursemodule/resources` `[Admin]`
- `DELETE /api/coursemodule/resources/{id}` `[Admin]`
- `GET /api/faq`
- `GET /api/faq/{id}`
- `POST /api/faq` `[Admin]`
- `PUT /api/faq/{id}` `[Admin]`
- `DELETE /api/faq/{id}` `[Admin]`
- `GET /api/jobpost`
- `GET /api/jobpost/{id}`
- `POST /api/jobpost` `[Admin]`
- `PUT /api/jobpost/{id}` `[Admin]`
- `DELETE /api/jobpost/{id}` `[Admin]`
- `POST /api/payment/enroll-request` `[Authorize]`
- `POST /api/payment/sslcommerz/initiate` `[Authorize]`
- `POST /api/payment/sslcommerz/callback` `[AllowAnonymous]`
- `POST /api/payment/sslcommerz/ipn` `[AllowAnonymous]`
- `GET /api/payment` `[Admin]`
- `POST /api/payment/approve/{paymentId}` `[Admin]`
- `POST /api/payment/refund/{paymentId}` `[Admin]`
- `POST /api/progress/mark-complete` `[Authorize]`
- `GET /api/progress/course/{courseId}` `[Authorize]`
- `GET /api/progress/certificate/{courseId}` `[Authorize]`
- `GET /api/progress/certificate/download/{id}` `[AllowAnonymous]`
- `GET /api/project`
- `GET /api/project/{id}`
- `POST /api/project` `[Admin]`
- `PUT /api/project/{id}` `[Admin]`
- `DELETE /api/project/{id}` `[Admin]`
- `GET /api/seminar`
- `GET /api/seminar/{id}`
- `POST /api/seminar` `[Admin]`
- `PUT /api/seminar/{id}` `[Admin]`
- `DELETE /api/seminar/{id}` `[Admin]`
- `GET /api/service`
- `GET /api/service/{id}`
- `POST /api/service` `[Admin]`
- `PUT /api/service/{id}` `[Admin]`
- `DELETE /api/service/{id}` `[Admin]`
- `POST /api/upload` `[Admin]`
- `DELETE /api/upload` `[Admin]`
- `GET /api/user/me` `[Authorize]`
- `POST /api/user/profile-picture` `[Authorize]`
- `DELETE /api/user/profile-picture` `[Authorize]`
- `GET /api/user` `[Admin]`
- `PUT /api/user/{id}/role` `[Admin]`
- `PATCH /api/user/{id}/status` `[Admin]`
- `POST /api/user/{id}/enroll` `[Admin]`
- `POST /api/user/{id}/unenroll` `[Admin]`
- `DELETE /api/user/{id}` `[Admin]`
- `GET /api/webhook/whatsapp`
- `POST /api/webhook/whatsapp`
- `GET /health`

### Backend services and interfaces

Services:

- `server/VDCBD.API/Services/AuthService.cs`
- `server/VDCBD.API/Services/BlogService.cs`
- `server/VDCBD.API/Services/CertificateService.cs`
- `server/VDCBD.API/Services/CmsService.cs`
- `server/VDCBD.API/Services/CourseModuleService.cs`
- `server/VDCBD.API/Services/CourseService.cs`
- `server/VDCBD.API/Services/FaqService.cs`
- `server/VDCBD.API/Services/FileUploadService.cs`
- `server/VDCBD.API/Services/JobService.cs`
- `server/VDCBD.API/Services/PaymentService.cs`
- `server/VDCBD.API/Services/ProgressService.cs`
- `server/VDCBD.API/Services/ProjectService.cs`
- `server/VDCBD.API/Services/SeminarService.cs`
- `server/VDCBD.API/Services/ServiceService.cs`
- `server/VDCBD.API/Services/UserService.cs`

Interfaces:

- `server/VDCBD.API/Interfaces/IAuthService.cs`
- `server/VDCBD.API/Interfaces/IBlogService.cs`
- `server/VDCBD.API/Interfaces/ICmsService.cs`
- `server/VDCBD.API/Interfaces/ICourseModuleService.cs`
- `server/VDCBD.API/Interfaces/ICourseService.cs`
- `server/VDCBD.API/Interfaces/IFaqService.cs`
- `server/VDCBD.API/Interfaces/IFileUploadService.cs`
- `server/VDCBD.API/Interfaces/IJobService.cs`
- `server/VDCBD.API/Interfaces/IPaymentService.cs`
- `server/VDCBD.API/Interfaces/IProgressService.cs`
- `server/VDCBD.API/Interfaces/IProjectService.cs`
- `server/VDCBD.API/Interfaces/ISeminarService.cs`
- `server/VDCBD.API/Interfaces/IServiceService.cs`
- `server/VDCBD.API/Interfaces/IUserService.cs`

### Backend models

- `ApplicationUser`
- `BlogComment`
- `BlogPost`
- `Certificate`
- `CertificateRequestDto` (currently in `Models/`, but named as a DTO)
- `ContentBlock`
- `Course`
- `CourseFeedback`
- `CourseModule`
- `Enrollment`
- `Faq`
- `JobPost`
- `LessonProgress`
- `PaymentRecord`
- `Project`
- `ResourceLink`
- `Seminar`
- `Service`
- `VideoLesson`

### Backend DTO folders

- `DTOs/Auth/*`
- `DTOs/Blog/*`
- `DTOs/Cms/*`
- `DTOs/Common/*`
- `DTOs/Course/*`
- `DTOs/Faq/*`
- `DTOs/Job/*`
- `DTOs/Lesson/*`
- `DTOs/Module/*`
- `DTOs/Payment/*`
- `DTOs/Progress/*`
- `DTOs/Project/*`
- `DTOs/Seminar/*`
- `DTOs/Service/*`
- `DTOs/User/*`

### Backend tests

- `server/VDCBD.Tests/AuthServiceTests.cs`
- `server/VDCBD.Tests/BlogServiceTests.cs`
- `server/VDCBD.Tests/SeminarServiceTests.cs`
- `server/VDCBD.Tests/VDCBD.Tests.csproj`

### Client pages and route files

- `client/app/layout.tsx`
- `client/app/page.tsx`
- `client/app/globals.css`
- `client/app/robots.ts`
- `client/app/sitemap.ts`
- `client/app/api/chat/route.ts`
- `client/app/api/contact/route.ts`
- `client/app/design-preview/page.tsx`
- `client/app/(admin)/layout.tsx`
- `client/app/(admin)/admin/page.tsx`
- `client/app/(admin)/admin/blogs/page.tsx`
- `client/app/(admin)/admin/careers/page.tsx`
- `client/app/(admin)/admin/chatbot-context/page.tsx`
- `client/app/(admin)/admin/courses/page.tsx`
- `client/app/(admin)/admin/faqs/page.tsx`
- `client/app/(admin)/admin/feedbacks/page.tsx`
- `client/app/(admin)/admin/payments/page.tsx`
- `client/app/(admin)/admin/projects/page.tsx`
- `client/app/(admin)/admin/seminars/page.tsx`
- `client/app/(admin)/admin/services/page.tsx`
- `client/app/(admin)/admin/users/page.tsx`
- `client/app/(auth)/layout.tsx`
- `client/app/(auth)/auth/login/page.tsx`
- `client/app/(auth)/auth/register/page.tsx`
- `client/app/(auth)/auth/forgot-password/page.tsx`
- `client/app/(auth)/auth/reset-password/page.tsx`
- `client/app/(dashboard)/layout.tsx`
- `client/app/(dashboard)/dashboard/page.tsx`
- `client/app/(dashboard)/dashboard/certificates/page.tsx`
- `client/app/(dashboard)/dashboard/courses/page.tsx`
- `client/app/(dashboard)/dashboard/profile/page.tsx`
- `client/app/(dashboard)/learn/[courseId]/page.tsx`
- `client/app/(public)/layout.tsx`
- `client/app/(public)/about/layout.tsx`
- `client/app/(public)/about/page.tsx`
- `client/app/(public)/blogs/page.tsx`
- `client/app/(public)/blogs/[slug]/page.tsx`
- `client/app/(public)/career/layout.tsx`
- `client/app/(public)/career/page.tsx`
- `client/app/(public)/career/[id]/page.tsx`
- `client/app/(public)/contact/layout.tsx`
- `client/app/(public)/contact/page.tsx`
- `client/app/(public)/courses/layout.tsx`
- `client/app/(public)/courses/page.tsx`
- `client/app/(public)/courses/[id]/page.tsx`
- `client/app/(public)/courses/[id]/CourseDetailClient.tsx`
- `client/app/(public)/interior/layout.tsx`
- `client/app/(public)/interior/page.tsx`
- `client/app/(public)/interior/[id]/page.tsx`
- `client/app/(public)/privacy/page.tsx`
- `client/app/(public)/projects/layout.tsx`
- `client/app/(public)/projects/page.tsx`
- `client/app/(public)/projects/[id]/page.tsx`
- `client/app/(public)/services/page.tsx`
- `client/app/(public)/services/[id]/page.tsx`
- `client/app/(public)/team/page.tsx`
- `client/app/(public)/terms/page.tsx`
- `client/app/(public)/web-development/page.tsx`

### Client components

- `client/components/admin/multi-image-uploader.tsx`
- `client/components/ai-chatbot.tsx`
- `client/components/cms-content.tsx`
- `client/components/completed-works-map.tsx`
- `client/components/contact-map.tsx`
- `client/components/faq-accordion.tsx`
- `client/components/floating-project-pin.tsx`
- `client/components/layout/footer.tsx`
- `client/components/layout/navbar.tsx`
- `client/components/orbiting-testimonials.tsx`
- `client/components/partner-slider.tsx`
- `client/components/project-concept-spec.tsx`
- `client/components/project-consultation-cta.tsx`
- `client/components/project-photo-collage.tsx`
- `client/components/project-testimonial-card.tsx`
- `client/components/project-video-walkthrough.tsx`
- `client/components/providers.tsx`
- `client/components/seminars-section.tsx`
- `client/components/smooth-scroll-provider.tsx`
- `client/components/text-animation-provider.tsx`
- `client/components/theme-provider.tsx`
- `client/components/video-player.tsx`

### Client hooks, stores, services, lib

Hooks:

- `client/hooks/use-auth.ts`
- `client/hooks/use-curriculum-manager.ts`
- `client/hooks/useTranslation.ts`

Stores:

- `client/stores/auth.store.ts`
- `client/stores/language.store.ts`

Services:

- `client/services/auth.service.ts`
- `client/services/blog.service.ts`
- `client/services/cms.service.ts`
- `client/services/course.service.ts`
- `client/services/faq.service.ts`
- `client/services/job.service.ts`
- `client/services/progress.service.ts`
- `client/services/project.service.ts`
- `client/services/seminar.service.ts`
- `client/services/service.service.ts`
- `client/services/upload.service.ts`
- `client/services/user.service.ts`

Lib:

- `client/lib/api.ts`
- `client/lib/chat-utils.ts`
- `client/lib/translations.ts`
- `client/lib/utils.ts`

## Findings

### Security

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| SEC-01 | `server/VDCBD.API/Services/AuthService.cs`, `server/VDCBD.API/Helpers/JwtHelper.cs`, `server/VDCBD.API/Program.cs` | High | Login/register return only one JWT. `Jwt__DurationInMinutes` defaults to 60 in `appsettings.json`, `server/.env.example`, and Docker. No refresh-token model, hashing, rotation, revocation, or reuse detection. | Add short-lived access token plus hashed refresh token storage/rotation. Preserve existing `Token` response field while adding compatible refresh flow. Prefer HttpOnly cookie for refresh if client flow is adapted safely. | High: auth flow touches every protected page/API. Requires characterization tests first. |
| SEC-02 | `server/VDCBD.API/Program.cs`, `docker-compose.yml` | High | JWT key is accepted as configured without length/placeholder validation. Docker default is `ChangeMe_Super_Secret_Jwt_Security_Key_Min_32_Chars!`. | Fail startup in non-development when signing key is empty, placeholder, or under 256-bit entropy/length. | Medium: production envs with weak values will fail fast by design. |
| SEC-03 | `server/VDCBD.API/Services/AuthService.cs` | Critical | `GoogleLoginAsync` contains a `SECURITY TODO` and trusts request email/name without verifying `IdToken`. | Verify Google ID token server-side and derive email/name from verified payload. | Medium: invalid current clients/tests may fail if they were relying on fake Google data. |
| SEC-04 | `server/VDCBD.API/Program.cs`, `AuthService.cs` | High | Identity lockout/password options are not configured. Login uses `CheckPasswordAsync`, which does not increment access-failed count or lock users. | Configure Identity password/lockout options. Use `SignInManager.CheckPasswordSignInAsync(..., lockoutOnFailure: true)` or equivalent. | Medium: tests and UX around repeated failed login need updates. |
| SEC-05 | `server/VDCBD.API/Services/PaymentService.cs` | Critical | Manual payment request stores `Amount = request.Amount`; admin approval then enrolls. Client can submit a lower amount. | Ignore client amount for enrollment decisions; compute price from `Course.Price` and store submitted amount separately if needed. | Medium: payment DTO/client display may need compatibility handling. |
| SEC-06 | `server/VDCBD.API/Services/PaymentService.cs` | High | SSLCommerz callback validates `valId`, but no idempotent unique DB constraint on `PaymentRecord.TransactionId`; callback adds enrollment without checking existing enrollment. | Add unique index on transaction ID, validate amount/currency/course against local payment, and make enrollment creation idempotent. | Medium: migration can fail if duplicate transaction IDs already exist; needs cleanup/backfill plan. |
| SEC-07 | `server/VDCBD.API/Controllers/WebhookController.cs` | High | WhatsApp webhook endpoints are public and must rely on verification token; POST signature validation was not found in route inventory. | Validate Meta webhook signatures or shared token as appropriate; rate-limit endpoint. | Low if implemented as additive validation with documented env var. |
| SEC-08 | `server/VDCBD.API/Services/FileUploadService.cs` | High | Upload accepts Cloudinary upload based on `file.ContentType.StartsWith("video/")`; no size limit, magic-byte/content sniffing, filename sanitation, or avatar old-asset cleanup observed. | Add size/type allow-list with magic bytes, sanitized filenames, configured max bytes, and old asset deletion for profile replacement. | Medium: stricter validation can reject previously accepted unsafe files. |
| SEC-09 | `client/app/api/chat/route.ts` | High | Chat route accepts arbitrary JSON, uses caller-provided `prompt`, has no max length, no rate limit, no timeout, no generation config, and logs upstream errors. | Build prompt server-side from bounded `message/context`, cap input/output, add timeout/AbortController, rate limit, and sanitize logging. | Low/Medium: bot responses may change but contract can remain `{ text }`. |
| SEC-10 | `client/next.config.mjs`, `server/VDCBD.API/Program.cs` | Medium | Client sets obsolete `X-XSS-Protection: 1; mode=block`; no client CSP. API CSP allows broad `https:` and inline styles. HSTS not explicitly set. | Set `X-XSS-Protection: 0`, add real CSP including `frame-ancestors`, HSTS in production, and keep `X-Frame-Options` for compatibility. | Medium: CSP can block current fonts/images/scripts if too strict. Roll out carefully. |
| SEC-11 | `server/VDCBD.API/Program.cs` | Medium | CORS allows any localhost port, all `*.vercel.app`, all `*.vdcbd.com`, and `*.itsniloy.eu.org`, not only configured origins. | Use exact configured origins in production; keep wildcard preview support only behind explicit config. | Medium: preview deployments may need explicit env updates. |
| SEC-12 | `client/app/(public)/blogs/[slug]/page.tsx`, `client/app/(admin)/admin/blogs/page.tsx`, `server/VDCBD.API/Services/BlogService.cs` | High | Markdown/comments render via `react-markdown`, comments/content are stored unsanitized, and nested comment recursion has no depth cap. | Add server-side content length/depth limits and client/server sanitization using an already-installed or minimal allowed sanitizer approach. | Medium: unsafe embedded HTML/markdown may stop rendering. |
| SEC-13 | `server/VDCBD.API/Program.cs` | Medium | Auto-migrates and runs `DbSeeder.SeedAsync` on every startup, including Production. | Make auto-migrate configurable; seed dev demo data only in Development, production admin only from env. | Medium: deployments relying on startup migrations need explicit migration step. |
| SEC-14 | `client/stores/auth.store.ts`, `client/lib/api.ts` | Medium | Access-token auth is likely browser-store based; refresh-token strategy missing. | Keep access tokens in memory when feasible; move long-lived refresh to HttpOnly cookie. | High: needs client flow tests. |

### Correctness bugs

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | `server/VDCBD.API/Services/PaymentService.cs` | High | SSLCommerz success path unconditionally adds an enrollment when `payment.Status != "Success"`; duplicate callbacks can duplicate enrollment unless DB blocks it. | Check existing enrollment and add DB unique constraint on `(UserId, CourseId)`. | Medium due migration/backfill. |
| BUG-02 | `server/VDCBD.API/Services/ProgressService.cs` | Medium | `GetCourseProgressAsync` loads all completed lessons for user, not scoped to course, before counting IDs. IDs are globally unique so result is usually correct, but query is wasteful and easy to misuse. | Filter progress by the course's lesson IDs or join through lessons/modules. | Low. |
| BUG-03 | `server/VDCBD.API/Services/ProgressService.cs` | Medium | `TryIssueCertificateAsync` checks existing certificate and then inserts. Concurrent final lesson completion can race the unique `(UserId, CourseId)` index. | Catch unique-constraint conflict or wrap issuance in an idempotent transaction. | Low/Medium. |
| BUG-04 | `server/VDCBD.API/Services/AuthService.cs` | Medium | Forgot-password returns success but does not send email. Reset flow cannot work for real users unless token is obtained out of band. | Add documented email provider or explicitly disable/hide reset in production until configured. | Medium: user-facing flow changes. |
| BUG-05 | `server/VDCBD.API/Services/BlogService.cs` | Medium | Recursive comment mapping has no cycle/depth guard. With corrupt data or deep replies it can recurse until stack/latency issues. | Enforce max depth at write and map with depth limit. | Low. |
| BUG-06 | `client/lib/api.ts` | Medium | Axios response interceptor replaces API error objects with `Error(message)`, losing status/details. No timeout. 401 always redirects immediately rather than refresh-once. | Add timeout, normalized error type, refresh-once retry after Phase 1 auth tests. | Medium: pages expecting current thrown shape need updates. |
| BUG-07 | `server/VDCBD.API/Program.cs` | Low | `.env` parser overwrites process env variables with file values if a local file exists. | Only load local env files in Development or do not override already-set environment variables. | Low/Medium: local dev behavior changes. |

### Performance and database

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| PERF-01 | Many list services/controllers | High | `PaymentService.GetAllPaymentsAsync`, `BlogService.GetAllPostsAsync`, `ProjectService`, `JobService`, `FaqService`, `SeminarService`, admin user lists return full lists without pagination. | Add backwards-compatible pagination query params with defaults and max page size; preserve old shape only if clients require it or add opt-in paged endpoints. | High: response shape must be preserved or carefully versioned. |
| PERF-02 | `PaymentService.GetAllPaymentsAsync`, `BlogService.GetPostBySlugAsync`, `CourseModuleService`, `ProgressService` | Medium | Multiple read-only queries use tracking and deep `Include` chains instead of projections. | Use `AsNoTracking()` and `Select` DTO projections for read paths. | Low/Medium. |
| PERF-03 | `server/VDCBD.API/Program.cs` | Medium | Npgsql configured with plain `UseNpgsql(connectionString)`; no `EnableRetryOnFailure`, command timeout, or DbContext pooling. | Add Neon-friendly retry/timeout options and consider `AddDbContextPool`. | Medium: pooling requires no scoped state in DbContext. |
| PERF-04 | `server/VDCBD.API/Program.cs` | Medium | Only `/health` exists and does not distinguish live vs ready or DB readiness. | Add `/health/live` and `/health/ready` with DB check. | Low. |
| PERF-05 | `AppDbContext.cs`, migrations snapshot | High | Only a few custom indexes exist. Missing indexes include payments by user/status/date, certificate number, published blogs/courses, slugs for courses, comments composite, active users, seminar date. | Add deliberate EF migrations with documented indexes in `docs/DB_INDEXES.md`. | Medium: index creation costs migration time/storage. |
| PERF-06 | `AppDbContext.cs`, models | High | DB constraints are sparse: no check constraints for price/progress/rating/status, no unique enrollment `(UserId, CourseId)`, no unique payment transaction, no certificate-number unique index. | Add constraints via migration after data cleanup checks. | High if existing data violates constraints. |
| PERF-07 | Public endpoints | Medium | No output caching/response compression/ETag observed for public catalog/content endpoints. | Add compression and output caching for public data, invalidate after admin writes. | Medium: stale data if invalidation missed. |
| PERF-08 | `DbSeeder.cs` | Medium | Seeder performs many queries and deletes/rewrites demo content at startup. Production startup cost and data mutation risk are high. | Gate demo seeding to Development; production seed only admin from env. | Medium. |
| PERF-09 | `client/app/page.tsx`, public routes | High | Many public pages begin with `"use client"`; homepage is a large client component. | Move data fetching/static content to Server Components and push client boundaries to leaf interactive components. | High: routing/hydration regressions possible; needs screenshots/tests. |
| PERF-10 | `client/components/completed-works-map.tsx`, `contact-map.tsx`, animation providers | Medium | Leaflet CSS is globally imported in `globals.css`; maps and animation-heavy code are client-bound. | Dynamic import maps/chatbot/GSAP-heavy sections with skeletons. | Medium: SSR/client boundary issues. |

### Design-system inconsistency

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| DS-01 | `client/app/globals.css`, many components/pages | Medium | Tokens exist, but dark mode still uses hardcoded hex values and pages/components use many one-off classes. | Normalize tokens in `globals.css`/`@theme`; migrate repeated patterns to `components/ui`. | Medium: visual changes. |
| DS-02 | `client/components/` | Medium | No `components/ui/` primitive set found for Button/Input/Dialog/Card/Pagination/Table/etc. | Add minimal primitives only as repeated patterns are touched. | Low/Medium. |
| DS-03 | `client/app/globals.css` | Low | Large section-comment banners and explanatory comments are noisy for production CSS. | Keep only comments that explain non-obvious invariants. | Low. |
| DS-04 | `client/app/page.tsx`, public pages | Medium | Homepage has `any` usage and large ad-hoc layout logic; repeated visual patterns are embedded in pages. | Extract stable sections/components after characterization screenshots/tests. | Medium. |
| DS-05 | `client/lib/translations.ts`, pages | Medium | Some UI strings are centralized, but many user-facing strings remain hardcoded in pages/components. | Move strings gradually into typed dictionaries. | Medium. |

### SEO

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| SEO-01 | `client/app/(public)/**/page.tsx` | Medium | Some pages use client components and cannot use dynamic `generateMetadata` cleanly. | Convert public pages to Server Components where possible and add route-level metadata. | Medium. |
| SEO-02 | `client/app/sitemap.ts`, `client/app/robots.ts` | Medium | Dynamic files exist, but audit has not verified all required entities (courses, blogs, projects, interior, careers, seminars) and disallows. | Expand/verify sitemap and robots against current route list. | Low. |
| SEO-03 | Public route files | Medium | JSON-LD exists on layout and some detail pages, but not consistently for Course, BlogPosting, FAQPage, JobPosting, BreadcrumbList, LocalBusiness. | Add structured data per page type. | Low/Medium. |
| SEO-04 | i18n strategy | Medium | Language toggle is client-side; no confirmed `hreflang`/canonical strategy for English/Bengali. | Document limitation or implement locale-aware metadata/hreflang without breaking routes. | Medium. |

### Accessibility

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| A11Y-01 | `client/package.json`, `client/eslint.config.mjs` | Medium | No `eslint-plugin-jsx-a11y` or axe checks in scripts. | Add lint/test checks after stabilizing components. | Low/Medium. |
| A11Y-02 | `client/components/layout/navbar.tsx`, modals/drawers/forms | Medium | Mobile menu scroll lock exists, but audit has not found a shared focus-trapped Dialog/Modal primitive. | Add accessible primitives for dialog/menu/tabs/accordion as needed. | Medium. |
| A11Y-03 | `client/components/ai-chatbot.tsx`, toasts/forms | Medium | Need `aria-live`, labels, error association, keyboard checks; not consistently verified. | Add RTL/component tests and manual pass. | Medium. |
| A11Y-04 | `client/app/globals.css` | Low | Focus ring base exists, but contrast must be verified in light/dark and Bengali layouts. | Add axe/Lighthouse checks and fix failing tokens/components. | Low/Medium. |

### Dead code, repo hygiene, and dependencies

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| DEAD-01 | Working tree directories | Medium | `client/.next`, `client/node_modules`, `server/VDCBD.API/bin`, `server/VDCBD.API/obj`, `server/VDCBD.Tests/bin`, `server/VDCBD.Tests/obj`, local `.env.local` files exist in the workspace. `git ls-files` shows they are not tracked. | Ensure all generated/local paths are in `.gitignore`; avoid packaging them. | Low. |
| DEAD-02 | `docs/AUDIT.md` before this audit | Low | Existing file was the task prompt, not an audit. | Replaced with actual audit. | None. |
| DEAD-03 | `server/VDCBD.API/Models/CertificateRequestDto.cs` | Low | DTO-named type lives in `Models/`. | Move to DTO folder only if used; otherwise remove if dead. Preserve namespace compatibility if referenced. | Low. |
| DEAD-04 | `client/app/design-preview/page.tsx` | Low | Design preview route appears dev-only. | Decide whether to remove, hide behind dev flag, or document. | Low/Medium if buyers rely on it. |
| DEAD-05 | `client/package.json`, `.csproj` | Medium | No depcheck/knip result yet. Some packages may be unused; no analyzer config. | Run dependency audit in later phase; remove only proven unused packages. | Medium. |

### Documentation gaps

| ID | File | Severity | Evidence | Proposed fix | Regression risk |
| --- | --- | --- | --- | --- | --- |
| DOC-01 | `docs/` | High | Required ThemeForest docs are mostly absent: `INSTALLATION.md`, `CONFIGURATION.md`, `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `API.md`, `DEPLOYMENT.md`, `DB_INDEXES.md`, `DB_CAPACITY.md`, `SECURITY.md`, `TESTING.md`, `CUSTOMIZATION.md`, `TROUBLESHOOTING.md`. | Add concise buyer-ready docs after code behavior is stabilized. | Low. |
| DOC-02 | C# project | Medium | `GenerateDocumentationFile` is not enabled and public members are mostly undocumented. | Enable XML docs after adding/cleaning comments; avoid breaking warnings until comments exist. | Medium if warnings become errors too soon. |
| DOC-03 | TypeScript components/services | Medium | Exported components/hooks/services generally lack TSDoc. | Add TSDoc to public exports as files are touched. | Low. |
| DOC-04 | `README.md` | Medium | README has emojis/marketing tone and version/test/port inconsistencies listed below. | Rewrite factual README after verification. | Low. |
| DOC-05 | DRM docs | Medium | README calls client-side video protection “Enterprise DRM”; limits are not documented honestly. | Document as deterrence, not absolute DRM; ensure enrollment-only signed URLs if available. | Low. |

## README inconsistencies to reconcile

- Admin email mismatch: `README.md` says default admin env is `admin@vtclbd.com`; product/domain is `vdcbd.com`; `server/.env.example` uses `admin@yourdomain.com`; `appsettings.json` uses `admin@vtclbd.com`.
- PostgreSQL mismatch: README badge/table says PostgreSQL 16; manual prerequisites say PostgreSQL 15+; `docker-compose.yml` uses `postgres:15-alpine`; exposed endpoint table says PostgreSQL 15/16.
- Docker port mismatch: README dev API says `localhost:5240`; Docker compose maps backend `5237:5237`; root `.env.example` uses `http://localhost:5237/api`; client fallback in `client/lib/api.ts` uses `localhost:5240/api` unless `NEXT_PUBLIC_LOCAL_API_URL` is set.
- Test-count claims need verification: README claims 46 backend xUnit and 8 frontend Vitest tests. Current test files are 3 backend test files and 3 frontend test files; counts must be confirmed by running Phase 1 baseline.
- Architecture diagram says “Next -> Direct AI Integration -> Gemini”, but actual Gemini call is in Next route `client/app/api/chat/route.ts`, not directly from browser. Clarify that API key is server-side.
- README claims “strict HTTP security headers” including `X-XSS-Protection`; this header should be removed or set to `0`.
- README says automatic migrations/seed data are applied on startup; production guidance should make this configurable/off by default.
- README uses emoji-heavy, marketing-heavy tone that conflicts with the requested professional buyer/developer documentation standard.

## Phase 1 safety-net priorities

1. Backend integration tests with `WebApplicationFactory` for auth register/login/change/reset behavior, admin authorization, enrollment/payment approval, SSLCommerz callback idempotency, progress completion, certificate issuance, comments, seminars, and profile upload validation.
2. Prefer Testcontainers PostgreSQL if feasible; if too heavy for immediate safety net, keep current tests green and add focused relational tests where constraints/migrations are touched.
3. Client tests for auth store/API interceptor behavior, login/register forms, checkout submit guard, comment form, language switch, and critical UI primitives as they are introduced.
4. Record baseline results before refactors: `dotnet test VDCBD.slnx`, `bun run typecheck`, `bun run lint`, `bun run test`, `bun run build`.

## Deferred until later phases

- Live Lighthouse scores, bundle analyzer numbers, query timing/query counts, and `EXPLAIN (ANALYZE, BUFFERS)` are not available yet because Phase 0 made no instrumentation or environment changes.
- No database migrations were generated during Phase 0.
- No production code was changed during Phase 0.
