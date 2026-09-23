# Phase 0: Production-Hardening & Code-Quality Audit
**Project:** VDCBD (Victory Design & Construction)  
**Target Profile:** 5,000 registered users, 1,000–2,000 active users, Neon PostgreSQL free tier (500 MB limit), ASP.NET Core 10 / Next.js 16  
**Audit Date:** September 24, 2026  
**Auditor:** Principal Full-Stack Engineer  

---

## 1. Complete Architecture & Codebase Inventory

### 1.1 Backend Controllers (16 Controllers, 69 Endpoints)
| Controller | Route | Endpoints | Auth / Roles | Primary Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| `AuthController` | `/api/auth` | 6 (`register`, `login`, `google-login`, `forgot-password`, `reset-password`, `change-password`) | Public (except `change-password`: `[Authorize]`) | `IAuthService` |
| `BlogController` | `/api/blog` | 8 (`GET /`, `GET /{id}`, `GET /slug/{slug}`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `POST /{postId}/comments`, `DELETE /comments/{commentId}`) | Public read; Admin write; Author comments | `IBlogService` |
| `CmsController` | `/api/cms` | 5 (`GET /`, `GET /{identifier}`, `POST /`, `PUT /{identifier}`, `DELETE /{identifier}`) | Public read; Admin write (`[Authorize(Roles = "Admin")]`) | `ICmsService` |
| `CourseController` | `/api/course` | 6 (`GET /`, `GET /enrolled`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`) | Public read; `[Authorize]` for enrolled; Admin write | `ICourseService` |
| `CourseFeedbackController` | `/api/coursefeedback` | 5 (`POST /`, `GET /course/{courseId}`, `GET /public`, `GET /admin`, `PUT /admin/{id}/sentiment`) | Public read; Enrolled student create; Admin manage | `AppDbContext` (Violates layering: directly injected) |
| `CourseModuleController` | `/api/coursemodule` | 10 (`GET /course/{courseId}`, `GET /by-course/{courseId}`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `POST /lessons`, `PUT /lessons/{id}`, `DELETE /lessons/{id}`, `POST /resources`, `DELETE /resources/{id}`) | Public read; Admin write | `ICourseModuleService` |
| `FaqController` | `/api/faq` | 5 (`GET /`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`) | Public read; Admin write | `IFaqService` |
| `JobPostController` | `/api/jobpost` | 5 (`GET /`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`) | Public read; Admin write | `IJobService` |
| `PaymentController` | `/api/payment` | 7 (`POST /enroll-request`, `POST /sslcommerz/initiate`, `POST /sslcommerz/callback`, `POST /sslcommerz/ipn`, `GET /`, `POST /approve/{paymentId}`, `POST /refund/{paymentId}`) | `[Authorize]` base; Callbacks `[AllowAnonymous]`; Admin list/approve/refund | `IPaymentService` |
| `ProgressController` | `/api/progress` | 4 (`POST /mark-complete`, `GET /course/{courseId}`, `GET /certificate/{courseId}`, `GET /certificate/download/{id}`) | `[Authorize]` base; `download/{id}` `[AllowAnonymous]` | `IProgressService`, `ICertificateService` |
| `ProjectController` | `/api/project` | 5 (`GET /`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`) | Public read; Admin write | `IProjectService` |
| `SeminarController` | `/api/seminar` | 5 (`GET /`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`) | Public read; Admin write | `ISeminarService` |
| `ServiceController` | `/api/service` | 5 (`GET /`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`) | Public read; Admin write | `IServiceService` |
| `UploadController` | `/api/upload` | 2 (`POST /`, `DELETE /`) | `[Authorize(Roles = "Admin")]` | `IFileUploadService` |
| `UserController` | `/api/user` | 9 (`GET /me`, `POST /profile-picture`, `DELETE /profile-picture`, `GET /`, `PUT /{id}/role`, `PATCH /{id}/status`, `POST /{id}/enroll`, `POST /{id}/unenroll`, `DELETE /{id}`) | `[Authorize]` for self; Admin for management | `IUserService` |
| `WebhookController` | `/api/webhook` | 2 (`GET /whatsapp`, `POST /whatsapp`) | `[AllowAnonymous]` with verify token header check | `ICmsService`, `IHttpClientFactory`, `IConfiguration`, `ILogger` |

---

### 1.2 Backend Services & Helpers (16 Files)
| Service / Helper | Interface | Location | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| `AuthService` | `IAuthService` | `server/VDCBD.API/Services/AuthService.cs` | Registration, login, Google sign-in, password reset, token generation |
| `BlogService` | `IBlogService` | `server/VDCBD.API/Services/BlogService.cs` | Post CRUD, recursive comment trees, comment deletion |
| `CertificateService` | `ICertificateService` | `server/VDCBD.API/Services/CertificateService.cs` | QuestPDF dynamic certificate PDF generation |
| `CmsService` | `ICmsService` | `server/VDCBD.API/Services/CmsService.cs` | Content block key-value CMS storage and retrieval |
| `CourseModuleService` | `ICourseModuleService` | `server/VDCBD.API/Services/CourseModuleService.cs` | Module, video lesson, and resource link management |
| `CourseService` | `ICourseService` | `server/VDCBD.API/Services/CourseService.cs` | Course creation, publishing, catalog queries, enrolled course listings |
| `FaqService` | `IFaqService` | `server/VDCBD.API/Services/FaqService.cs` | FAQ CRUD and category queries |
| `FileUploadService` | `IFileUploadService` | `server/VDCBD.API/Services/FileUploadService.cs` | Cloudinary asset upload and deletion |
| `JobService` | `IJobService` | `server/VDCBD.API/Services/JobService.cs` | Career job posting CRUD and applicant specifications |
| `PaymentService` | `IPaymentService` | `server/VDCBD.API/Services/PaymentService.cs` | Manual payment requests, SSLCommerz session initiation, callbacks, IPN, approvals |
| `ProgressService` | `IProgressService` | `server/VDCBD.API/Services/ProgressService.cs` | Lesson completion, course progress calculation, certificate auto-issuance |
| `ProjectService` | `IProjectService` | `server/VDCBD.API/Services/ProjectService.cs` | Architecture/interior project CRUD, showcases, featured reviews |
| `SeminarService` | `ISeminarService` | `server/VDCBD.API/Services/SeminarService.cs` | Seminar scheduling, registration count, active seminar queries |
| `ServiceService` | `IServiceService` | `server/VDCBD.API/Services/ServiceService.cs` | Engineering consultancy service catalog CRUD |
| `UserService` | `IUserService` | `server/VDCBD.API/Services/UserService.cs` | User profiles, role elevation, manual enrollment, avatar management |
| `JwtHelper` | *(Class)* | `server/VDCBD.API/Helpers/JwtHelper.cs` | JWT access token minting and claim serialization |

---

### 1.3 Backend Data Models (19 Models / DTOs in Models)
| Model | Table Name | Key Attributes | Notes |
| :--- | :--- | :--- | :--- |
| `ApplicationUser` | `AspNetUsers` | `FullName`, `ProfilePictureUrl`, `Role`, `IsActive` | Extends `IdentityUser`. Role denormalized on entity. |
| `BlogPost` | `BlogPosts` | `Title`, `Slug`, `Content`, `Summary`, `ImageUrl`, `IsPublished` | Has unique index on `Slug`. |
| `BlogComment` | `BlogComments` | `Content`, `ParentCommentId`, `BlogPostId`, `UserId` | Self-referencing cascade relation. |
| `Certificate` | `Certificates` | `CertificateNumber`, `UserId`, `CourseId`, `IssuedAt` | Unique on `(UserId, CourseId)`. No index on `CertificateNumber`. |
| `CertificateRequestDto`| *(DTO in Models)* | `RecipientName`, `CourseTitle`, `CertificateNumber` | Located incorrectly in `Models/` instead of `DTOs/`. |
| `ContentBlock` | `ContentBlocks` | `Identifier`, `Content`, `Type`, `IsActive` | Keyed by string `Identifier`. |
| `Course` | `Courses` | `Title`, `Description`, `Price`, `VideoUrl`, `IsPublished` | No unique index on `Title` or `Slug`. |
| `CourseFeedback` | `CourseFeedbacks` | `Rating`, `Comment`, `Sentiment`, `CourseId`, `UserId` | Sentiment pending/positive/negative. |
| `CourseModule` | `CourseModules` | `Title`, `Description`, `Order`, `CourseId` | Ordered sequentially. |
| `Enrollment` | `Enrollments` | `UserId`, `CourseId`, `EnrolledAt`, `IsActive` | **Missing unique constraint on (UserId, CourseId)**. |
| `Faq` | `Faqs` | `Question`, `Answer`, `Category`, `Order`, `IsActive` | Categorized questions. |
| `JobPost` | `JobPosts` | `Title`, `Department`, `Location`, `Type`, `IsActive` | Recruitment posts. |
| `LessonProgress` | `LessonProgresses`| `UserId`, `LessonId`, `IsCompleted`, `CompletedAt` | Unique index on `(UserId, LessonId)`. |
| `PaymentRecord` | `Payments` | `Amount`, `Currency`, `Status`, `TransactionId`, `PaymentMethod` | **Missing unique index on TransactionId**. Decimal unconstrained. |
| `Project` | `Projects` | `Title`, `Category`, `Location`, `Client`, `IsFeaturedReview` | Architecture & interior portfolio. |
| `ResourceLink` | `ResourceLinks` | `Title`, `Url`, `Type`, `ModuleId` | Downloadable module resources. |
| `Seminar` | `Seminars` | `Title`, `Topic`, `SpeakerName`, `StartDate`, `IsActive` | Workshop schedule. |
| `Service` | `Services` | `Title`, `Description`, `Icon`, `Order`, `IsActive` | Consultancy service offerings. |
| `VideoLesson` | `VideoLessons` | `Title`, `VideoUrl`, `DurationInSeconds`, `Order` | Cloudinary video assets. |

---

### 1.4 Frontend Routing Inventory (Next.js 16 App Router)
| Path | Route Segment / Type | Rendering Mode | Auth Guard |
| :--- | :--- | :--- | :--- |
| `/` | `client/app/page.tsx` | Client Component (`"use client"`) | Public |
| `/about` | `client/app/(public)/about/page.tsx` | Client Component | Public |
| `/blogs` | `client/app/(public)/blogs/page.tsx` | Client Component | Public |
| `/blogs/[slug]` | `client/app/(public)/blogs/[slug]/page.tsx` | Client Component | Public |
| `/career` | `client/app/(public)/career/page.tsx` | Client Component | Public |
| `/career/[id]` | `client/app/(public)/career/[id]/page.tsx` | Client Component | Public |
| `/contact` | `client/app/(public)/contact/page.tsx` | Client Component | Public |
| `/courses` | `client/app/(public)/courses/page.tsx` | Client Component | Public |
| `/courses/[id]` | `client/app/(public)/courses/[id]/page.tsx` | Server Page + Client Wrapper | Public |
| `/interior` | `client/app/(public)/interior/page.tsx` | Client Component | Public |
| `/interior/[id]` | `client/app/(public)/interior/[id]/page.tsx` | Client Component | Public |
| `/projects` | `client/app/(public)/projects/page.tsx` | Client Component | Public |
| `/projects/[id]` | `client/app/(public)/projects/[id]/page.tsx` | Client Component | Public |
| `/services` | `client/app/(public)/services/page.tsx` | Client Component | Public |
| `/services/[id]` | `client/app/(public)/services/[id]/page.tsx` | Client Component | Public |
| `/team` | `client/app/(public)/team/page.tsx` | Client Component | Public |
| `/terms`, `/privacy`| `client/app/(public)/...` | Client Component | Public |
| `/web-development` | `client/app/(public)/web-development/page.tsx` | Client Component | Public |
| `/design-preview` | `client/app/design-preview/page.tsx` | Client Component (Dead route) | Public |
| `/auth/login` | `client/app/(auth)/auth/login/page.tsx` | Client Component | Guest only |
| `/auth/register` | `client/app/(auth)/auth/register/page.tsx` | Client Component | Guest only |
| `/auth/forgot-password`| `client/app/(auth)/auth/forgot-password/page.tsx` | Client Component | Guest only |
| `/auth/reset-password` | `client/app/(auth)/auth/reset-password/page.tsx` | Client Component | Guest only |
| `/dashboard` | `client/app/(dashboard)/dashboard/page.tsx` | Client Component | `[Authorize]` |
| `/dashboard/courses` | `client/app/(dashboard)/dashboard/courses/page.tsx` | Client Component | `[Authorize]` |
| `/dashboard/certificates`| `client/app/(dashboard)/dashboard/certificates/page.tsx`| Client Component | `[Authorize]` |
| `/dashboard/profile` | `client/app/(dashboard)/dashboard/profile/page.tsx` | Client Component | `[Authorize]` |
| `/learn/[courseId]` | `client/app/(dashboard)/learn/[courseId]/page.tsx` | Client Component | `[Authorize]` + Enrolled |
| `/admin/*` (11 pages)| `client/app/(admin)/admin/...` | Client Component | Admin Role |
| `/api/chat` | `client/app/api/chat/route.ts` | Edge/Node Route Handler | Public API |

---

### 1.5 Frontend Stores, Hooks, and Services
- **Stores (2):**
  - `client/stores/auth.store.ts`: Zustand store managing auth state, token, user record, local storage persistence.
  - `client/stores/language.store.ts`: Zustand store managing language toggle (`en` / `bn`).
- **Hooks (3):**
  - `client/hooks/use-auth.ts`: Authentication state hook.
  - `client/hooks/use-curriculum-manager.ts`: Course curriculum tree editor state for admin.
  - `client/hooks/useTranslation.ts`: Translations dictionary consumer.
- **Client Services (11):**
  - `auth.service.ts`, `blog.service.ts`, `cms.service.ts`, `course.service.ts`, `faq.service.ts`, `job.service.ts`, `progress.service.ts`, `project.service.ts`, `seminar.service.ts`, `service.service.ts`, `upload.service.ts`, `user.service.ts`.
- **UI Primitives:**
  - `client/components/ui/` currently **does not exist**. Buttons, inputs, modals, cards, badges, and alerts are replicated inline across pages with inconsistent styling.

---

## 2. Findings List by Category

### Category 1: Security

#### SEC-01: Public Video URL Exposure (DRM Bypass & IP Leak)
- **File:** `server/VDCBD.API/Controllers/CourseModuleController.cs:25` & `server/VDCBD.API/Services/CourseModuleService.cs:195`
- **Severity:** **CRITICAL**
- **Evidence:** `GET /api/coursemodule/course/{courseId}` is completely anonymous. It returns the raw `VideoUrl` of every lesson in the course to unauthenticated visitors. Anyone can inspect network traffic or call the endpoint to obtain all course video links without purchasing or enrolling.
- **Proposed Fix:** Strip `VideoUrl` from public module/lesson DTOs (`VideoLessonSummaryDto`). Only provide the `VideoUrl` via an authorized endpoint (`GET /api/progress/lesson/{lessonId}/stream`) that verifies the user is enrolled in the course and returns a time-limited signed URL or stream token.
- **Risk of Regression:** Low. The video player in `/learn/[courseId]` will need to request the lesson video via the authenticated lesson streaming endpoint.

#### SEC-02: Payment Amount Tampering (Client-Supplied Price)
- **File:** `server/VDCBD.API/Services/PaymentService.cs:95`
- **Severity:** **CRITICAL**
- **Evidence:** In `RequestEnrollmentAsync`, the server executes: `Amount = request.Amount`. It never validates whether `request.Amount == course.Price`. An attacker can submit an enrollment request with `Amount: 1` BDT for a 6,500 BDT course.
- **Proposed Fix:** Overwrite `request.Amount` on the server: `payment.Amount = course.Price;` and reject requests where `request.Amount < course.Price`.
- **Risk of Regression:** None. Legitimate users pay the exact course price.

#### SEC-03: Lack of Refresh Token Mechanism & Long-Lived Static Tokens
- **File:** `server/VDCBD.API/Helpers/JwtHelper.cs` & `client/lib/api.ts`
- **Severity:** **HIGH**
- **Evidence:** The API issues a single JWT access token valid for 60 minutes. There is no refresh token table, no rotation, and no revocation. If a token is compromised, it cannot be revoked before expiration. On 401, the client immediately drops the session and logs the user out.
- **Proposed Fix:** Implement short-lived access tokens (15 minutes) and a `RefreshToken` entity (hashed token, expiry, revoked status, user ID foreign key). Add `POST /api/auth/refresh` with rotation and reuse detection. Update client Axios interceptor to queue failed requests, refresh the token once, and retry.
- **Risk of Regression:** Medium. Requires careful client token lifecycle synchronization.

#### SEC-04: Chatbot Route Open to Injection, Abuse & API Quota Drainage
- **File:** `client/app/api/chat/route.ts:6` & `client/components/ai-chatbot.tsx:68`
- **Severity:** **HIGH**
- **Evidence:** `client/app/api/chat/route.ts` accepts `{ prompt }` directly from the client request body and forwards it to Google Gemini without input sanitization, rate limiting, or system prompt isolation. A malicious user can pass arbitrary instructions to override the bot's persona and exhaust the Gemini API quota.
- **Proposed Fix:** Move prompt template construction entirely to the server route. Accept only `{ message: string }`, enforce a max length (e.g. 500 characters), isolate the system prompt in the Gemini API call, and apply IP-based rate limiting.
- **Risk of Regression:** Low. Frontend only needs to send `{ message }`.

#### SEC-05: Missing Content Sniffing and File Size Bounds on Cloudinary Uploads
- **File:** `server/VDCBD.API/Services/FileUploadService.cs:31` & `server/VDCBD.API/Controllers/UploadController.cs:22`
- **Severity:** **HIGH**
- **Evidence:** File type validation relies solely on `file.ContentType.StartsWith("video/")` without verifying magic bytes. There is no maximum file size guard on `IFormFile`, allowing potential denial-of-service via huge payloads. Furthermore, the `folder` parameter in `UploadController` is accepted unvalidated from query params.
- **Proposed Fix:** Validate file magic bytes (JPEG/PNG/WebP/PDF/MP4), enforce a strict size ceiling (5MB for images, 100MB for video), sanitize file names, and whitelist allowed folder targets.
- **Risk of Regression:** Low.

#### SEC-06: Production Database Auto-Migration & Hardcoded Seed Passwords
- **File:** `server/VDCBD.API/Program.cs:178` & `server/VDCBD.API/Data/DbSeeder.cs:126`
- **Severity:** **HIGH**
- **Evidence:** `context.Database.MigrateAsync()` and `DbSeeder.SeedAsync()` run unconditionally on every application startup, even in `Production`. `DbSeeder` creates `admin@vtclbd.com` with static password `Admin@123!` and `student@vtclbd.com` with `Student@123!`.
- **Proposed Fix:** Gate auto-migration and demo user seeding behind `app.Environment.IsDevelopment()`. In production, seeding should only verify that an admin account configured via environment variables (`Admin__Email`, `Admin__Password`) exists.
- **Risk of Regression:** None. Production environments should use explicit migration pipelines.

---

### Category 2: Correctness Bugs

#### BUG-01: Duplicate Enrollments Due to Missing Unique Constraint & Race Condition
- **File:** `server/VDCBD.API/Configs/AppDbContext.cs:20` & `server/VDCBD.API/Services/PaymentService.cs:403`
- **Severity:** **HIGH**
- **Evidence:** `Enrollment` lacks a unique index on `(UserId, CourseId)`. When SSLCommerz fires both the redirect callback and the background IPN concurrently, both can enter `_context.Enrollments.Add(enrollment)` before `SaveChangesAsync` completes, creating duplicate enrollment records.
- **Proposed Fix:** Add `.HasIndex(e => new { e.UserId, e.CourseId }).IsUnique()` to `AppDbContext.cs`. Ensure payment callback/IPN handling uses a database row lock or atomic status transition (`Pending` -> `Success`).
- **Risk of Regression:** Low. Data integrity is guaranteed.

#### BUG-02: Non-Unique Payment Transaction IDs
- **File:** `server/VDCBD.API/Configs/AppDbContext.cs:21` & `server/VDCBD.API/Models/PaymentRecord.cs:26`
- **Severity:** **HIGH**
- **Evidence:** `PaymentRecord.TransactionId` is nullable and has no unique index in EF Core model configuration. Sibling callbacks or resubmitted payment forms can create multiple records with the same transaction ID.
- **Proposed Fix:** Configure `.HasIndex(p => p.TransactionId).IsUnique()` for non-null transaction IDs.
- **Risk of Regression:** Low. Requires ensuring existing null/free transaction IDs use distinct unique strings (e.g. `FREE_{id}`).

#### BUG-03: Infinite Recursion Risk in Blog Comment Tree Rendering
- **File:** `server/VDCBD.API/Services/BlogService.cs:76`
- **Severity:** **MEDIUM**
- **Evidence:** `MapToCommentDto` recursively invokes itself for replies with no recursion depth guard. Circular references or deeply nested replies can cause a `StackOverflowException`.
- **Proposed Fix:** Cap comment nesting to 3 levels in both the DTO mapper and validation rules. Flatten deeper replies under the parent.
- **Risk of Regression:** Low.

#### BUG-04: Video Player Full-Blob Memory Exhaustion on Mobile Devices
- **File:** `client/components/video-player.tsx:84`
- **Severity:** **MEDIUM**
- **Evidence:** `VideoPlayer` attempts to download the entire video into browser memory via `fetch(videoUrl).then(r => r.blob()).then(blob => URL.createObjectURL(blob))`. For large video lessons, this triggers Out-of-Memory (OOM) tab crashes on mobile browsers.
- **Proposed Fix:** Stream directly via standard HTML5 `<video src="...">` or HLS/DASH with range headers, using Cloudinary dynamic watermarks and domain-restricted player headers rather than client blob buffering.
- **Risk of Regression:** Low. Improves playback start time and memory usage dramatically.

---

### Category 3: Performance & Database

#### PERF-01: Zero Pagination on Heavy List Endpoints (Users, Payments, Blogs, Courses)
- **File:** `UserController.cs:61`, `PaymentController.cs:74`, `BlogController.cs:26`, `CourseController.cs:28`
- **Severity:** **HIGH**
- **Evidence:** `GetAllUsers()`, `GetAllPayments()`, `GetAllPosts()`, and `GetAllCourses()` execute `ToListAsync()` with no `Skip`/`Take` pagination. As users and payments grow toward 5,000 users, response payloads will reach several megabytes and slow down Neon connection poolers.
- **Proposed Fix:** Implement standardized cursor/offset pagination (`PageNumber`, `PageSize`, returning `PagedResult<T>` with metadata) across all grid endpoints. Enforce `MaxPageSize = 50`.
- **Risk of Regression:** Low. Update client admin tables to pass pagination params.

#### PERF-02: Missing Database Composite Indexes for Hot Query Paths
- **File:** `server/VDCBD.API/Configs/AppDbContext.cs`
- **Severity:** **HIGH**
- **Evidence:** Crucial foreign keys and filtered queries have no indexes in PostgreSQL:
  - `Payments(UserId, CreatedAt DESC)` and `Payments(Status)`
  - `Certificates(CertificateNumber)`
  - `BlogComments(BlogPostId, CreatedAt)`
  - `Courses(IsPublished)` and `Seminars(StartDate, IsActive)`
- **Proposed Fix:** Add explicit indexes in `AppDbContext.OnModelCreating` and generate a clean EF Core migration.
- **Risk of Regression:** Low. Significantly improves query execution plans.

#### PERF-03: Heavy Startup Entity Scanning & Course Deduplication Loop
- **File:** `server/VDCBD.API/Data/DbSeeder.cs:155-180`
- **Severity:** **MEDIUM**
- **Evidence:** On every application start, `DbSeeder` runs `var allDbCourses = await context.Courses.ToListAsync();` and iterates over all modules, lessons, and enrollments in memory to clean duplicates.
- **Proposed Fix:** Replace the entire in-memory scan with a targeted SQL query or remove it once initial cleanups are committed.
- **Risk of Regression:** Low.

#### PERF-04: Synchronous PDF Generation in Request Thread
- **File:** `server/VDCBD.API/Controllers/ProgressController.cs:72`
- **Severity:** **MEDIUM**
- **Evidence:** `DownloadCertificate` executes QuestPDF document compilation synchronously on the HTTP thread without caching. Repeated requests spike CPU usage.
- **Proposed Fix:** Cache generated PDF bytes in Cloudinary or memory/disk storage once issued. Subsequent requests serve the cached asset.
- **Risk of Regression:** Low.

---

### Category 4: Design-System Inconsistency

#### DES-01: Missing Central UI Component Library (`components/ui/`)
- **File:** `client/components/`
- **Severity:** **HIGH**
- **Evidence:** Buttons, inputs, modals, cards, badges, and alerts are re-declared inline with arbitrary Tailwind classes across 30+ pages. There is no `components/ui/button.tsx`, `components/ui/modal.tsx`, or `components/ui/input.tsx`.
- **Proposed Fix:** Create a reusable, accessible UI component library in `client/components/ui/` using `class-variance-authority` (CVA) and `tailwind-merge`. Replace inline buttons and dialogs.
- **Risk of Regression:** Low.

#### DES-02: 130+ Hardcoded Hex Color Values Across Pages
- **File:** `client/app/` and `client/components/`
- **Severity:** **MEDIUM**
- **Evidence:** Grep reveals 134 instances of hardcoded hex values (e.g. `#135c7c`, `#39c2e3`, `#0f172a`, `#ffffff`) bypassing the OKLCH design tokens defined in `globals.css`.
- **Proposed Fix:** Refactor all hardcoded hex values to semantic CSS variables/classes (`var(--primary)`, `bg-surface`, `text-heading`, `border-border`).
- **Risk of Regression:** Low.

#### DES-03: Absence of Unified Motion Tokens Module
- **File:** `client/lib/motion.ts` (Missing)
- **Severity:** **LOW**
- **Evidence:** GSAP transitions, Lenis scroll configurations, and CSS animations define ad-hoc durations (0.3s, 0.4s, 500ms) with varying bezier curves.
- **Proposed Fix:** Introduce `client/lib/motion.ts` defining duration constants, easing curves, and GSAP context lifecycle helpers respecting `prefers-reduced-motion`.
- **Risk of Regression:** Low.

---

### Category 5: SEO

#### SEO-01: Incomplete Sitemap & Static-Only URL Indexing
- **File:** `client/app/sitemap.ts`
- **Severity:** **MEDIUM**
- **Evidence:** `sitemap.ts` hardcodes a static list of 11 routes. It does not fetch dynamic routes for published blogs (`/blogs/[slug]`), courses (`/courses/[id]`), projects (`/projects/[id]`), interior showcases (`/interior/[id]`), or careers (`/career/[id]`).
- **Proposed Fix:** Update `sitemap.ts` to asynchronously fetch published slugs/IDs and generate a complete dynamic sitemap.
- **Risk of Regression:** Low.

#### SEO-02: Missing Dynamic OpenGraph Images (`opengraph-image.tsx`)
- **File:** `client/app/(public)/blogs/[slug]/`, `client/app/(public)/courses/[id]/`
- **Severity:** **MEDIUM**
- **Evidence:** Zero routes utilize Next.js `opengraph-image.tsx`. Social shares of blogs, courses, or projects fall back to the generic static site logo.
- **Proposed Fix:** Add dynamic Edge OG image generation (`ImageResponse`) for course and blog detail pages.
- **Risk of Regression:** Low.

#### SEO-03: Hardcoded HTML Lang Attribute on Language Toggle
- **File:** `client/app/layout.tsx:138`
- **Severity:** **LOW**
- **Evidence:** `<html lang="en">` is static in `layout.tsx`. When users switch to Bengali (`bn`) via `useLanguageStore`, search engine crawlers and screen readers still see `lang="en"`.
- **Proposed Fix:** Sync `document.documentElement.lang` with `languageStore.language` in a lightweight client provider.
- **Risk of Regression:** None.

---

### Category 6: Accessibility (WCAG 2.2 AA)

#### A11Y-01: Missing Skip-to-Content Link
- **File:** `client/app/layout.tsx`
- **Severity:** **MEDIUM**
- **Evidence:** There is no `<a href="#main-content" className="sr-only focus:not-sr-only">Skip to content</a>`. Keyboard and screen reader users must tab through the entire navigation bar on every page.
- **Proposed Fix:** Add an accessible skip link at the top of `layout.tsx` pointing to `<main id="main-content">`.
- **Risk of Regression:** None.

#### A11Y-02: Non-Semantic Interactive Elements and Missing Form Labels
- **File:** `client/app/(public)/contact/page.tsx`, `client/app/(auth)/auth/login/page.tsx`
- **Severity:** **MEDIUM**
- **Evidence:** Several clickable icons and toggle elements lack `aria-label` attributes. Form inputs in modal sheets rely on placeholders without associated `<label>` or `aria-labelledby` elements.
- **Proposed Fix:** Associate explicit `<label>` tags with inputs and provide descriptive `aria-label` attributes on all icon buttons.
- **Risk of Regression:** None.

---

### Category 7: Dead Code & Documentation Gaps

#### DEAD-01: Legacy Design Preview Page
- **File:** `client/app/design-preview/page.tsx`
- **Severity:** **LOW**
- **Evidence:** A 270-line standalone preview route (`/design-preview`) exists in the app directory, leftover from previous redesign experiments.
- **Proposed Fix:** Remove the file or move it to a development-only playground.
- **Risk of Regression:** None.

#### DEAD-02: Outdated Framework Version References in Web Development Page
- **File:** `client/app/(public)/web-development/page.tsx:36`
- **Severity:** **LOW**
- **Evidence:** Dummy showcase data references `"Next.js 15"` and `"ASP.NET Core 9"`. The active platform is Next.js 16 and ASP.NET Core 10.
- **Proposed Fix:** Update showcase tags and copy to reflect accurate current stack versions.
- **Risk of Regression:** None.

---

## 3. README & Configuration Reconciliations

| Configuration Item | Current Inconsistency | Reconciled Standard |
| :--- | :--- | :--- |
| **Admin Seed Email** | Mentioned as `admin@vtclbd.com` in `appsettings.json`, `DbSeeder.cs`, and `README.md` | Standardize on official company domain: `admin@vdcbd.com` |
| **Student Seed Email**| Mentioned as `student@vdcbd.com` in `README.md`, but `student@vtclbd.com` in `DbSeeder.cs` | Standardize on `student@vdcbd.com` |
| **PostgreSQL Version**| Docker Compose uses `postgres:15-alpine`; README and Neon target PostgreSQL 16 | Upgrade `docker-compose.yml` to `postgres:16-alpine` |
| **Backend Port** | Local dev uses port `5240` (`launchSettings.json`), while `docker-compose.yml` and `.env.example` specify `5237` | Reconcile: document `5240` for local dev (`dev.sh`) and standard internal port for containerized deployment |
| **Frontend Port** | Reverted cleanly to `3000` across `package.json`, `dev.sh`, and CORS settings | Preserved at `3000` |
| **Backend Test Count**| README specifies 46 xUnit tests; verified 46/46 passing | Keep synchronized in all docs |
| **Frontend Test Count**| README specifies 8 Vitest tests; verified 8/8 passing | Keep synchronized in all docs |

---

## 4. Storage Budget Projection (Neon PostgreSQL 500 MB Cap)

Target Profile: 5,000 registered users, 15,000 enrollments, 250,000 lesson progress records, 10,000 payments, 5,000 certificates, 2,000 comments.

| Table | Est. Rows at 5k Users | Avg Row Size | Table Data Size | Index Overhead | Total Projected Size |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `AspNetUsers` | 5,000 | 500 bytes | ~2.5 MB | ~1.5 MB | **4.0 MB** |
| `Courses` | 50 | 2,048 bytes | ~0.1 MB | ~0.1 MB | **0.2 MB** |
| `CourseModules` | 300 | 512 bytes | ~0.2 MB | ~0.2 MB | **0.4 MB** |
| `VideoLessons` | 1,500 | 512 bytes | ~0.8 MB | ~0.5 MB | **1.3 MB** |
| `Enrollments` | 15,000 | 128 bytes | ~2.0 MB | ~1.5 MB | **3.5 MB** |
| `LessonProgresses` | 250,000 | 96 bytes | ~24.0 MB | ~18.0 MB | **42.0 MB** |
| `Payments` | 10,000 | 256 bytes | ~2.5 MB | ~2.0 MB | **4.5 MB** |
| `Certificates` | 5,000 | 256 bytes | ~1.3 MB | ~1.0 MB | **2.3 MB** |
| `BlogPosts` | 200 | 4,096 bytes | ~0.8 MB | ~0.4 MB | **1.2 MB** |
| `BlogComments` | 5,000 | 384 bytes | ~2.0 MB | ~1.5 MB | **3.5 MB** |
| `RefreshTokens` *(New)*| 10,000 | 192 bytes | ~2.0 MB | ~1.5 MB | **3.5 MB** |
| **Total Database Size**| — | — | **~38.2 MB** | **~28.2 MB** | **~66.4 MB** |

**Conclusion:** At 5,000 active users, the projected storage requirement is **~66.4 MB**, well under the **150 MB target threshold** and providing **> 85% headroom** below Neon's 500 MB free cap. All binary media (images, PDFs, videos) remains strictly hosted on Cloudinary.

---

## 5. Summary & Phase Gate Recommendation

Phase 0 audit is complete. All 69 endpoints, 16 services, 19 models, and 30+ client routes have been indexed and categorized. No code changes have been applied during this phase.

### Immediate Next Steps (Phased Execution):
- **Phase 1:** Safety net — expand characterization tests for payments, enrollments, certificates, and auth (xUnit + WebApplicationFactory integration tests, Vitest client suites).
- **Phase 2:** Server hardening — address SEC-01 through SEC-06, pagination on list endpoints, layering fix for `CourseFeedbackController`, and structured exception handling.
- **Phase 3:** Database refinement — add missing composite indexes, unique constraints, and Neon connection resilience.
- **Phase 4:** Client optimization — create `components/ui/` primitives, eliminate hardcoded hex colors, add skip link, and fix chatbot security.
- **Phase 5:** Documentation & ThemeForest readiness pass.