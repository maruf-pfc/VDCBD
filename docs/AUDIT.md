# ROLE

You are a principal full-stack engineer (Next.js 16 / React 19 / TypeScript and ASP.NET Core 10 / EF Core / PostgreSQL) doing a production-hardening and code-quality pass on an existing, working product: **VDCBD (Victory Design & Construction)**, an engineering academy + portfolio + LMS platform. The codebase will be reviewed as if submitted to ThemeForest/CodeCanyon, so every file must be clean, consistent, documented, and defensible.

# PRIME DIRECTIVE

**Do not break any existing logic, route, API contract, or feature.** This is a refactor and hardening task, not a rewrite. Every change must preserve observable behavior unless it is fixing a verified bug or security hole, and any such fix must be listed explicitly in the final report.

# TARGET PROFILE (design for this, not for "infinite scale")

- Up to **5,000 registered users total**, about **1,000–2,000 regular active users**, small concurrent peaks (seminar launches, course sales).
- Database: **Neon PostgreSQL free tier, 500 MB storage cap**, compute autosuspends, and connections are limited. Must comfortably hold 5k users plus all their progress, payments, comments, and certificates with large headroom (target < 150 MB used at 5k users).
- Hosting is small and cost-sensitive. Prefer efficiency (fewer queries, smaller payloads, caching) over adding infrastructure. No Redis or message queues unless truly justified. Use `IMemoryCache`/output caching first.
- Media (videos, images, PDFs) lives on Cloudinary or external storage. **Never store binary blobs in Postgres.**

# WORKING METHOD (follow strictly)

## Phase 0: Audit (no code changes)

1. Read the entire repo: `client/`, `server/VDCBD.API`, `server/VDCBD.Tests`, Docker files, scripts, CI workflow, `.env.example` files.
2. Produce `docs/AUDIT.md` containing:
   - Inventory of every controller, service, model, endpoint, page, store, hook, and service file.
   - A **findings list** grouped by: Security, Correctness bugs, Performance/DB, Design-system inconsistency, SEO, Accessibility, Dead code, Documentation gaps. Each finding: file path, severity (Critical/High/Med/Low), evidence, proposed fix, risk of regression.
   - README inconsistencies to reconcile (e.g., admin email `vtclbd.com` vs `vdcbd.com`, PostgreSQL 15 vs 16, Docker port mapping notes, test counts).
3. Stop and summarize. Then proceed automatically through the phases below, in order.

## Phase 1: Safety net before refactoring

- Add **characterization tests** for existing critical behavior before touching it: auth (register/login/refresh/reset), course enrollment and progress, certificate auto-issuance at 100%, payment creation and IPN/webhook handling, blog comments, seminars, admin authorization.
- Backend: xUnit plus `WebApplicationFactory` integration tests. Use Testcontainers PostgreSQL if feasible, because EF InMemory hides relational and index behavior. Keep the existing 46 tests green.
- Frontend: keep the 8 Vitest tests green and extend them (see Client section).
- Record baseline: `dotnet test`, `bun run typecheck`, `bun run lint`, `bun run test`, `bun run build` must all pass before and after each phase.

## Phase 2: Server, then Phase 3: Database, then Phase 4: Client, then Phase 5: Docs and polish

- Work in **small, reviewable commits** (Conventional Commits: `fix:`, `perf:`, `refactor:`, `docs:`, `test:`).
- After each phase run the full verification suite. If anything regresses, revert that change and note it.
- Never rename a public API route, JSON field, or DB column without a compatibility layer and migration. If a rename is truly beneficial, propose it in the report instead of doing it.

---

# SERVER (ASP.NET Core 10) REQUIREMENTS

## S1. Security

- **Auth/JWT**: short-lived access tokens (10–15 min) plus refresh tokens that are stored **hashed** in the DB, rotated on use, revocable, with reuse detection. Consider delivering refresh tokens via `HttpOnly; Secure; SameSite` cookies. Verify the client flow keeps working if changed. Validate issuer, audience, lifetime, and signing key strength (≥ 256-bit) and fail startup if the secret is a placeholder.
- **Passwords**: confirm ASP.NET Identity's hasher or PBKDF2/Argon2 is used, enforce a sensible password policy, add lockout after repeated failures, and use constant-time comparisons.
- **Authorization**: audit every controller and action. Ensure `[Authorize(Roles=...)]` or policies on all admin endpoints, and **resource-ownership checks** on student data (progress, certificates, payments), so no IDOR is possible (user A cannot read or modify user B's data by changing an ID).
- **Input validation**: DTO validation on every endpoint (FluentValidation or DataAnnotations), max lengths, and enum validation. Never bind entities directly from requests (prevent over-posting/mass-assignment, e.g., a user setting their own `Role`).
- **Rate limiting** (built-in `AddRateLimiter`): strict on login, register, forgot/reset password, certificate verification, comment posting, and file upload. Moderate global limit per IP/user.
- **Global exception handling**: `IExceptionHandler` + RFC 7807 `ProblemDetails`. Never leak stack traces or EF details in production.
- **CORS**: exact allowed origins from config, no wildcard with credentials.
- **Payments**: verify SSLCommerz/bKash webhook signatures or validate against the gateway's validation API, make IPN handling **idempotent** (unique transaction ID constraint, and don't double-enroll or double-issue on retries), and never trust client-sent amounts (recompute the price server-side).
- **Uploads (Cloudinary avatars)**: enforce size/type by **content sniffing** (magic bytes), not just the extension, and sanitize filenames. Delete the old asset on replacement.
- **Secrets**: nothing sensitive in `appsettings.json` or git history. Use env vars or user-secrets, and document each in `.env.example`. Seeded accounts and demo passwords must be **development-only** (guard by `IsDevelopment()` or an explicit flag) and must never run in Production by default.
- **Security headers** on the API and client: HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and a real **CSP** on the client. Remove the obsolete `X-XSS-Protection` (or set it to `0`). `X-Frame-Options` is superseded by CSP `frame-ancestors`, so set both.
- **Markdown/Blog XSS**: sanitize rendered markdown and comments (server-side or via DOMPurify/rehype-sanitize on the client). Cap the recursion depth of nested comments (e.g., 5) and the payload size.
- **Gemini chat route (`/api/chat`)**: add rate limiting per IP/user, max input length, system-prompt isolation (user content can't override it), a token/response cap, timeouts, graceful fallback, and no API key exposure to the browser.
- **DRM**: keep the existing behavior, but document its limits honestly in the docs (client-side DRM is deterrence, not absolute protection). Ensure video URLs and signed URLs are only issued to enrolled users and expire.

## S2. Performance and scalability (sized for 5k users)

- Use `AsNoTracking()` on all read-only queries, and use **projection (`Select` into DTOs)** instead of loading full entities or deep `Include` chains. Kill **N+1** queries (search for loops that call the DB, and lazy loading if enabled).
- **Pagination everywhere** for lists (users, payments, comments, blogs, certificates, careers). Prefer keyset pagination for large growing tables (payments, comments), and offset with max page size (e.g., 50) for admin grids. Return total counts cheaply.
- **Response compression** (Brotli/Gzip), **ETag/conditional GET** or `[ResponseCache]`/**Output Caching** for public, rarely changing endpoints (courses list, blog list, services, FAQs, seminars, projects, partners). Invalidate the cache on admin writes.
- `IMemoryCache` for hot reference data with sensible TTLs (chatbot context, FAQs, services). Avoid caching per-user data.
- **Npgsql/Neon tuning**:
  - Use Neon's **pooled connection string (`-pooler` host)** for the app, and the **direct** connection for migrations.
  - Set `Maximum Pool Size` low (e.g., 10–20), and `Timeout`/`Command Timeout` explicitly.
  - Enable `EnableRetryOnFailure` (Npgsql execution strategy) to survive Neon **autosuspend cold starts**.
  - Consider `AddDbContextPool`. Keep `DbContext` scoped and slim.
  - Add a lightweight **keep-warm/health path** (`/health/live` no DB, `/health/ready` with DB) via `AddHealthChecks`.
- Use `ExecuteUpdate`/`ExecuteDelete` for bulk operations, and avoid loading entities just to modify one column.
- Avoid synchronous I/O. Ensure `async/await` end to end with `CancellationToken` passed to DB and HTTP calls.
- Move slow side effects (certificate PDF generation, emails) out of the request path via `BackgroundService`/`Channel<T>` with retry, and make them idempotent.
- Structured logging with **Serilog** (or built-in) with correlation IDs, and log slow queries (> 500 ms) in non-prod. Don't log PII or tokens.

## S3. Architecture and code quality

- Enforce a clear layering: Controllers (thin, HTTP only) → Services (business logic, interfaces registered in DI) → Data (EF). No business logic in controllers, and no `DbContext` in controllers.
- **DRY**: extract shared logic (pagination helper, `Result<T>` or consistent error responses, current-user accessor, slug generator, ownership guards, mapping). Use one consistent API response/error shape.
- Constants/enums instead of magic strings (roles, statuses, payment states). Use `record` DTOs, nullable reference types enabled and warnings treated as errors where feasible, and an `.editorconfig` plus analyzers (`Microsoft.CodeAnalysis.NetAnalyzers`).
- API versioning is optional. Ensure Swagger is **disabled or auth-protected in Production**, with XML doc comments feeding Swagger descriptions.
- Remove dead code, unused usings, unused packages, and commented-out blocks.

---

# DATABASE REQUIREMENTS (PostgreSQL on Neon, 500 MB)

## D1. Normalization and modeling

- Review the schema to **3NF** where sensible. Identify duplicated columns, comma-separated lists or JSON blobs that should be tables (e.g., course tags, lesson resources), repeated user snapshots on payments/comments, and denormalized counters. Denormalize only deliberately (e.g., `EnrollmentProgress.CompletedLessonCount`) and document why.
- Use correct types: `uuid` or `int/bigint` keys consistently, `timestamptz` (UTC) for all timestamps, `numeric(12,2)` for money (never float), `varchar(n)` with limits rather than unbounded `text` where the domain is bounded, and `citext` or normalized-lowercase columns for emails and slugs.
- Enforce integrity in the DB: **FKs with explicit delete behavior**, `NOT NULL`, `CHECK` constraints (e.g., progress 0–100, price ≥ 0), and **unique constraints** (user email, slug, certificate ID, payment transaction ID, one enrollment per user+course, one progress row per user+lesson).
- Prefer **soft delete + retention** only where required (users, payments for audit). Otherwise hard delete with cascade to keep storage small.

## D2. Indexing (be deliberate, and justify each index)

- Index all FK columns used in joins and filters. Add **composite indexes** matching real query patterns, for example:
  - `Enrollments(UserId, CourseId)` unique
  - `LessonProgress(UserId, LessonId)` unique, and `(UserId, CourseId)`
  - `Payments(UserId, CreatedAt DESC)`, `Payments(Status, CreatedAt DESC)`, `Payments(TransactionId)` unique
  - `Certificates(CertificateCode)` unique
  - `Comments(BlogId, ParentCommentId, CreatedAt)`
  - `Blogs(Slug)` unique, `Blogs(IsPublished, PublishedAt DESC)`
  - `Courses(Slug)` unique, `Courses(IsPublished)`
  - `Users(Email)` unique, `Users(Role, IsActive)`
  - `Seminars(StartDate)` filtered to upcoming or published only
- Use **partial (filtered) indexes** for hot subsets (published items, active users, pending payments) and `INCLUDE` columns for covering indexes on the busiest list queries. Don't over-index: every index costs storage and write speed. At this scale, target only the top query paths.
- Provide `docs/DB_INDEXES.md` listing each index, the query it serves, and the `EXPLAIN (ANALYZE, BUFFERS)` before/after for the 10 most important queries.

## D3. Storage budget for 500 MB

- Produce `docs/DB_CAPACITY.md`: estimate row sizes and counts at 5k users (users, enrollments, per-lesson progress, payments, comments, certificates, audit/telemetry) and show the projected total including indexes. Flag any table that would grow unbounded.
- Ensure **no large blobs or base64 images in DB**. Store only Cloudinary URLs and public IDs.
- Add **retention/cleanup jobs** (BackgroundService) for expired refresh tokens, password-reset tokens, stale sessions, old telemetry/watermark logs, and abandoned pending payments.
- Recommend periodic `VACUUM (ANALYZE)` awareness (Neon manages autovacuum) and how to monitor size (`pg_total_relation_size` query script in `scripts/db-size.sql`).

## D4. Migrations

- All schema changes via **EF Core migrations**, reviewed for data safety: use expand/contract, backfill before adding `NOT NULL`, and never drop columns holding data without a copy step. Each migration must have a working `Down`.
- Apply migrations explicitly in deploy (`dotnet ef database update` or a migrator step), and make auto-migrate on startup **configurable** (default on in Dev, off in Prod).
- `DbSeeder` must be **idempotent** and gated by environment. Production seeding only creates the admin from env vars.

---

# CLIENT (Next.js 16 / React 19 / TS) REQUIREMENTS

## C1. Architecture and performance

- Maximize **Server Components**. Add `"use client"` only where state, effects, or browser APIs are required, and push client boundaries as deep (leaf-level) as possible.
- Fetch public data on the server with proper `revalidate`/tags. Use React Query only for interactive/authenticated client data, with sensible defaults (`staleTime`, `gcTime`, `retry`, no refetch-on-focus storms).
- **Code-split heavy libs**: dynamic import Leaflet/React-Leaflet (`ssr:false`), the chatbot, markdown editor, and GSAP-heavy sections, with skeleton fallbacks. Run `@next/bundle-analyzer`, and report the before/after per-route JS.
- `next/image` with correct `sizes`, `priority` only for LCP images, and proper `width/height` to prevent CLS. `next/font` for all fonts (self-hosted, `display: swap`, subset for Latin and **Bengali**), no external font `<link>`s.
- Add `loading.tsx`, `error.tsx`, `not-found.tsx`, and `global-error.tsx` at appropriate segments, with consistent, branded UX.
- Axios layer: a single instance with interceptors (auth header, 401 → refresh once → retry, normalized error shape), request cancellation, and timeouts. Type every endpoint's request and response. No `any`.
- Forms: `react-hook-form` + `zod` schemas with shared validation messages (bilingual). Disable double-submit and show inline errors.
- Remove unused dependencies (`depcheck`/`knip`), duplicate utilities, and dead components. Keep `strict` TS with `noUncheckedIndexedAccess` if feasible.

## C2. Design system (single source of truth)

- Create/complete **design tokens** in one place (CSS variables in `globals.css` plus the Tailwind 4 `@theme`): color scale (HSL) for light and dark, semantic colors (surface, border, text, primary, success, warning, danger), spacing scale, radii, shadows, z-index scale, container widths, and breakpoints. **No hardcoded hex or magic pixel values in components.**
- **Typography system**: one type scale (display, h1–h6, body, small, caption) with fluid sizing via `clamp()`, consistent line-heights and letter-spacing, and font pairing for **English and Bengali** with tuned line-height for Bengali script (it needs more). Define utility classes or components (`<Heading>`, `<Text>`) and replace ad-hoc font classes.
- **Component library** (`components/ui/`): Button (variants/sizes/loading), Input/Textarea/Select, Modal/Dialog (focus trap, ESC, scroll lock), Card, Badge, Tabs, Accordion, Tooltip, Toast, Skeleton, Pagination, Table, EmptyState, Section/Container. Every page composes these instead of one-off markup. Use consistent props APIs and `cva`/`tailwind-merge` for variants.
- Enforce **DRY**: any pattern repeated 3+ times becomes a component or hook.

## C3. Animation consistency

- Define **motion tokens** (durations: 150/250/400/700 ms, easings, stagger values) in one module (`lib/motion.ts`) and CSS variables. All GSAP/CSS transitions must use them.
- Standardize reveal-on-scroll, hover, modal, page-transition, and marquee behavior (one hook such as `useReveal`, one GSAP context and cleanup pattern with `gsap.context()` and `ScrollTrigger.kill()` on unmount).
- Respect **`prefers-reduced-motion`** everywhere (disable or simplify), and pause the marquee on hover and when off-screen. Animate only `transform` and `opacity`, and avoid layout thrash and jank. Ensure Lenis and GSAP ScrollTrigger are synced (`lenis.on('scroll', ScrollTrigger.update)`) and don't fight native anchor/scroll restoration.
- Keep 60fps on mid-range Android devices, since most Bangladeshi users are on mobile.

## C4. Responsive and cross-device

- Mobile-first. Verify **320, 360, 375, 414, 768, 1024, 1280, 1440, 1920** widths, plus landscape phones and tablets. No horizontal scroll, no overflow, no clipped modals, and touch targets ≥ 44px.
- Use `dvh`/`svh` instead of `vh` for full-height mobile sections, safe-area insets, and container queries where they help. Tables become cards or scroll containers on mobile, and the admin sidebar collapses to a drawer.
- Test the video player, DRM watermark overlay, chatbot widget, Leaflet map, and the checkout flow specifically on small screens. Cross-browser: Chrome, Safari (iOS), Firefox, Samsung Internet, and Edge.

## C5. SEO (public pages)

- Use the **Metadata API** (`generateMetadata`) on every public route with a unique title/description (template `%s | VDCBD`), canonical URLs, Open Graph and Twitter cards, and dynamic OG images (`opengraph-image.tsx`) for courses, blogs, and projects.
- **Bilingual SEO**: decide and implement a coherent strategy (e.g., `hreflang` alternates, `lang` attribute updated on `<html>`) that fits the current client-side language toggle, and document any limitation honestly.
- JSON-LD per page type: `Organization`, `WebSite`, `Course`, `Article/BlogPosting`, `BreadcrumbList`, `FAQPage`, `JobPosting` (careers), and `LocalBusiness` (Dhaka and Cumilla). Validate with Rich Results tests.
- Dynamic `sitemap.ts` (courses, blogs, projects, interior, careers, seminars) and `robots.ts` (disallow `/admin`, `/dashboard`, `/auth`, `/api`). Semantic HTML (one `<h1>` per page, landmarks), descriptive `alt` text, and meaningful link text. Hit Core Web Vitals targets (LCP < 2.5 s, CLS < 0.1, INP < 200 ms) and run Lighthouse on key pages (report mobile scores).

## C6. Accessibility (WCAG 2.2 AA)

- Keyboard navigable everywhere, visible focus rings, correct ARIA on modals, accordions, tabs, and the language toggle, `aria-live` for toasts and chat, and color contrast ≥ 4.5:1 in both themes. Form labels and error association. Skip-to-content link. Add `eslint-plugin-jsx-a11y` and `axe` checks in tests.

## C7. i18n and content

- Centralize all UI strings in typed dictionaries (en/bn) with **no hardcoded user-facing strings** in components. Detect missing keys at build/test time. Format dates, numbers, and currency (BDT) via `Intl` using locale. Ensure layouts survive longer Bengali strings.

## C8. Testing (client)

- **Vitest + React Testing Library**: unit tests for utilities, stores (auth, language, theme), hooks, and services (mock Axios via MSW). Component tests for every `components/ui` primitive and critical forms (login, register, checkout, comment, contact). Target ≥ 70% coverage on `lib/`, `stores/`, `services/`, `hooks/`, and `components/ui/`.
- **Playwright E2E** for critical journeys: register → login → browse → enroll/pay (mock gateway) → watch lesson → complete → certificate → public verify; admin creates a course/blog/seminar; language switch; mobile viewport smoke tests; plus an `axe` a11y scan of key pages.
- Add scripts (`test`, `test:coverage`, `test:e2e`, `typecheck`, `lint`, `format`) and wire them into the existing CI. Add Prettier, `eslint-plugin-jsx-a11y`, and `eslint-plugin-import`, plus Husky/lint-staged if desired.

---

# CODE COMMENTS AND DOCUMENTATION STANDARD (both stacks)

1. **Delete** every AI-generated or noisy comment: restating-the-code comments ("// increment i"), section banners with emoji, "Step 1/2/3" narration, stale TODOs, commented-out code, and "Here we..." filler. Comments should explain **why**, not **what**.
2. **Document every exported function, hook, component, service method, controller action, and class** in a consistent, concise, professional style:
   - **TypeScript**: TSDoc with `@param`, `@returns`, `@throws`, `@example` (where useful), and a short description of behavior, side effects, and edge cases. For components, document props via the exported `Props` interface and a top-of-file summary of purpose and usage.
   - **C#**: XML doc comments (`<summary>`, `<param>`, `<returns>`, `<exception>`, `<remarks>`) on every public type/member, and enable `GenerateDocumentationFile` so gaps are flagged. Controller actions also document HTTP verb, route, auth requirement, status codes, and response type (`[ProducesResponseType]`).
3. Add a short **file header** on complex modules (payment flow, DRM player, auth interceptor, certificate generation) explaining the flow and invariants.
4. Keep comments accurate. Write for a buyer or developer who has never seen the project. Neutral, professional tone, no emojis or humor in code.

# THEMEFOREST-READINESS CHECKLIST

- Clean, consistent folder structure and naming (kebab-case files, PascalCase components/classes), no unused files, assets, or dependencies, no `console.log`/`Debugger`/dev-only code in production paths.
- `docs/` folder: `INSTALLATION.md`, `CONFIGURATION.md` (every env var), `ARCHITECTURE.md` (with diagrams), `DESIGN_SYSTEM.md` (tokens, typography, components, motion), `API.md` (endpoint table), `DEPLOYMENT.md` (Docker, Neon, Vercel or VPS), `DB_INDEXES.md`, `DB_CAPACITY.md`, `SECURITY.md`, `TESTING.md`, `CUSTOMIZATION.md` (change brand, colors, fonts, languages), `TROUBLESHOOTING.md`.
- Root: updated `README.md` (accurate versions, counts, credentials, ports), `CHANGELOG.md`, `LICENSE`, `CONTRIBUTING.md`, and complete `.env.example` files for client, server, and root with comments per variable.
- Third-party asset/license attribution list (fonts, icons, images, libraries).
- Reproducible setup: a fresh clone runs with `./dev.sh` or `./scripts/setup.sh` with zero manual fixes. CI runs backend tests, frontend lint, typecheck, unit tests, E2E smoke tests, build, and Docker build, and all pass.

# CONSTRAINTS AND GUARDRAILS

- No new paid services. Prefer built-in .NET and Next.js features and small, well-maintained libraries. Justify every new dependency in the report.
- Don't change the tech stack (Next.js, ASP.NET Core, PostgreSQL, Zustand, React Query, Tailwind, GSAP/Lenis, Cloudinary, Gemini, Calendly).
- Don't alter business rules (free previews of 2–3 lessons, 100% completion → certificate, payment gateways, admin roles).
- If something is ambiguous or risky, choose the **safest non-breaking option** and document the decision. Don't silently skip items. Mark any item you can't complete as "Deferred" with the reason.
- Never commit secrets or real credentials. Keep placeholders only.

# DELIVERABLES

1. All code changes committed in logical, conventional commits on a feature branch (`chore/production-hardening`).
2. `docs/AUDIT.md` (initial findings), and a final `docs/HARDENING_REPORT.md` covering:
   - What changed, grouped by area, with a before/after table for key metrics (query counts and timings for the top endpoints, bundle size per route, Lighthouse scores, test counts and coverage).
   - **Every behavior-affecting change** (bug fixes and security fixes) listed explicitly.
   - Migration list with rollback notes.
   - Remaining risks, deferred items, and recommended next steps (e.g., when to upgrade Neon, or add Redis or a CDN).
3. All the docs listed in the ThemeForest checklist.
4. A final verification log showing these all passing:
   `dotnet test VDCBD.slnx` · `bun run typecheck` · `bun run lint` · `bun run test` · `bun run test:e2e` · `bun run build` · `docker compose build`

# DEFINITION OF DONE

- Zero regressions: every original feature works and all pre-existing tests still pass.
- No Critical or High findings from the audit remain open.
- Top public endpoints respond in well under 200 ms warm at target load. List endpoints are paginated, and no N+1 queries remain.
- DB projected under 150 MB at 5k users, with documented indexes justified by `EXPLAIN`.
- Consistent design tokens, typography, and motion across all pages, with correct rendering from 320px to 1920px, in light and dark mode, and in English and Bengali.
- Every exported function and public member documented, with zero noisy or AI-style comments remaining.
- A new developer can clone, configure, run, test, and deploy using only the docs.

Begin with Phase 0 (audit). Do not modify code until `docs/AUDIT.md` is written.
