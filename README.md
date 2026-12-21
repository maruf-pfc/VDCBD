# 🏗️ VDCBD (Victory Design & Construction)

[![Backend CI](https://github.com/maruf-pfc/VDCBD/actions/workflows/backend.yml/badge.svg)](https://github.com/maruf-pfc/VDCBD/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/maruf-pfc/VDCBD/actions/workflows/frontend.yml/badge.svg)](https://github.com/maruf-pfc/VDCBD/actions/workflows/frontend.yml)
[![Docker CI](https://github.com/maruf-pfc/VDCBD/actions/workflows/docker.yml/badge.svg)](https://github.com/maruf-pfc/VDCBD/actions/workflows/docker.yml)
[![Framework](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Backend](https://img.shields.io/badge/.NET-10.0-purple?style=flat-square&logo=dotnet)](https://dotnet.microsoft.com/)
[![Database](https://img.shields.io/badge/PostgreSQL-16-blue?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)

**VDCBD** is an enterprise-grade civil engineering, structural design, architectural modeling, and technical academy platform engineered to empower civil engineering and design professionals across Bangladesh. It combines interactive video mastercourses, real-time seminar scheduling, automated credential certification, intelligent AI consultation, and a comprehensive administrative suite.

*   🌐 **Live Production Website**: [https://vdcbd.com](https://vdcbd.com) (or [https://www.vdcbd.com](https://www.vdcbd.com))
*   ⚡ **Staging / Vercel Preview**: [https://vdcbd.vercel.app](https://vdcbd.vercel.app)

---

## 🚀 Key Features

*   **🤖 Google Gemini AI Chatbot & Context Manager**: Intelligent engineering assistant (`/api/chat`) powered by Google Gemini, capable of answering queries regarding structural engineering, project estimation, and mastercourses. Includes an admin portal (`/admin/chatbot-context`) to dynamically tune the AI's system knowledge base.
*   **📅 Calendly Meeting & Consultation Scheduling**: Directly integrated 1-on-1 virtual or in-person engineering appointment scheduling on the Contact page (`/contact`) with dual-branch routing (Dhaka Head Office & Cumilla Branch).
*   **Video access controls**: Enrollment-based API access, a free first-module preview, and client-side watermark/deterrence. These are not DRM and do not prevent reuse of an already disclosed public CDN URL.
*   **🎓 Interactive Student Academy**: Video course player, free watchable video previews (2-3 lessons per course), modular curriculum syllabus, resource link downloads, and dynamic course completion progress.
*   **📜 Automated Certificate Verification**: Immediate auto-issuance of unique, trackable PDF certificates upon 100% course completion, verifiable via public certificate IDs.
*   **💼 Career & Recruitment Portal**: Public career listings (`/career`), job detail specifications (`/career/[id]`), and admin candidate/job posting manager (`/admin/careers`).
*   **🛋️ Interior Design & Architectural Showcase**: Dedicated showcase for interior design (`/interior`, `/interior/[id]`) and civil engineering projects (`/projects`, `/projects/[id]`) featuring interactive photo collages, concept specifications, and location tracking.
*   **💳 Multi-Gateway Payment System**: End-to-end checkout supporting SSLCommerz, bKash automated IPN webhooks, and manual/bank transfer workflows with an admin payment audit ledger (`/admin/payments`).
*   **🎯 Free & Paid Seminars Manager**: Admin panel to publish live masterclass/seminar schedules with Google Form registration links, bilingual date/time badges, and homepage integration.
*   **🤝 Corporate Alliances & Glassmorphism Marquee**: Interactive partner marquee featuring blueprint glass cards, sector badges (Govt Infrastructure, Real Estate, Commercial, Urban, Industrial), and smooth edge-faded animation.
*   **🌐 Full Bilingual Support (English & বাংলা)**: Instant language switcher toggle in the navigation bar supporting full bilingual copy across all sections, course cards, and modal dialogs.
*   **📝 Full-Stack Blog Platform**: A markdown-based publications hub with a split-pane live-preview editor, admin management panels (`/admin/blogs`), and nested, recursive comments for student discussions.
*   **🗺️ Interactive Project Map**: Integrated LeafletJS map tracking structural design, MEP coordination, and interior projects completed in key locations across Bangladesh.
*   **💬 Dynamic FAQs & Services Engine**: Admin-manageable FAQ directory (`/admin/faqs`) and service offerings (`/admin/services`) injected dynamically across courses and client landing pages.
*   **💻 Web & Digital Engineering Services**: Technology consultancy showcase (`/web-development`) presenting modern full-stack web and cloud engineering solutions.
*   **👤 User Profile & Cloudinary Avatar Management**: Secure profile picture upload system (`JPG`, `PNG`, `WEBP` up to 5MB) via Cloudinary storage, interactive drag & drop with live preview, removal control, and instant avatar synchronization across desktop/mobile navigation bars, student dashboard, and admin sidebar.
*   **🛠️ Comprehensive Admin Control Suite (`/admin`)**: Unified administrative dashboard for Users (role promotion, status toggles), Courses & Curriculum, Blogs, Seminars, Projects, Careers, Payments, FAQs, Services, and AI Chatbot Context.
*   **🚀 Production Security & SEO Infrastructure**: Google Schema.org JSON-LD structured data, dynamic `sitemap.ts`, `robots.ts`, and strict HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`).
*   **⚡ Strict Code Quality & Clean Architecture**: Built with 4-Layer Clean Architecture, Repository Pattern, Unit of Work, Serilog, FluentValidation, fully typed with TypeScript, tested with **xUnit** (Backend) and **Vitest** (Frontend).
*   **🎬 Dedicated Media Library & Video Streaming**: Comprehensive Cloudinary media management (`/admin/media`), chunked video uploads with H.264 transcoding, background workers with live Server-Sent Events (SSE) progress streaming, and instant course lesson assignment by searching filename or title.
*   **🔑 Resilient JWT Authentication & Refresh**: Short-lived JWT access tokens backed by persistent refresh tokens (`/api/auth/refresh-token`) with seamless client Axios 401 retry interception.

---

## 🛠️ Architecture & System Design

```mermaid
graph TD
    User([🌐 Browser / Client]) <-->|HTTPS / JSON REST API| Next[Next.js 16 Client App]
    Next <-->|Zustand & React Query| API[VDCBD.API]
    API --> App[VDCBD.Application]
    API --> Infra[VDCBD.Infrastructure]
    Infra --> Domain[VDCBD.Domain]
    App --> Domain
    Infra <-->|Entity Framework Core 10| DB[(PostgreSQL Database)]
    Next -->|Direct AI Integration| Gemini[Google Gemini API]
    Next -->|Interactive Booking| Calendly[Calendly Scheduling]
    Infra -->|Streaming Video & CDN| Cloudinary[Cloudinary CDN vdcbd/*]
    Infra -->|Payment Gateways| Gateways[SSLCommerz / bKash]
```

### Component Architecture
```mermaid
graph LR
    subgraph Client Application
        Nav[Navbar & Lang Toggle] --> Store[Language & Auth Zustand Stores]
        Seminars[Seminars Section] --> SeminarSvc[Seminar API Service]
        Courses[Courses & Lessons] --> CourseSvc[Course API Service]
        Projects[Projects & Interior] --> ProjectSvc[Project API Service]
        Media[Media Library] --> UploadSvc[Upload & SSE Stream Service]
        Admin[Admin Dashboard] --> AdminSvcs[Courses / Users / Payments / Careers APIs]
        Chatbot[AI Chatbot] --> GeminiRoute[Next.js /api/chat]
    end
```

### Technology Stack

| Layer | Technology | Version | Description |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js (App Router) | 16.1.7 | Server-side rendering, streaming, Turbopack |
| **UI Library** | React | 19.2.4 | Modern concurrent React with Server Components |
| **Language** | TypeScript | 5.9.3 | Strict type safety across the entire client |
| **Styling** | Tailwind CSS & Modern CSS | 4.2.1 | Blueprint grid aesthetics, HSL color tokens, dark mode |
| **Animations** | GSAP & Lenis | 3.15 / 1.3 | Fluid smooth scroll and micro-interactions |
| **State Management** | Zustand & React Query | 5.0 / 5.100 | Client state and optimized server cache |
| **Maps** | Leaflet & React-Leaflet | 1.9.4 | Interactive Bangladesh project geographic visualizer |
| **Frontend Testing** | Vitest & React Testing Library | 4.1.7 | Unit and integration testing |
| **Backend Architecture** | Clean Architecture (.NET 10) | 10.0 | Domain, Application, Infrastructure, API layers |
| **Patterns & Logging** | Repo Pattern, UnitOfWork, Serilog, FluentValidation | Latest | SOLID clean separation & structured logging |
| **ORM & Database** | Entity Framework Core & PostgreSQL | 10.0 / 16 | Relational persistence, migrations, and DbSeeder |
| **Backend Testing** | xUnit & EF Core InMemory | 2.9.3 | Unit & characterization test suite (86 tests) |
| **AI Integration** | Google Gemini API | `@google/genai` | Intelligent chat and customer consultation |
| **Cloud Storage** | Cloudinary | Latest | Master folder `vdcbd`, chunked video, SSE progress stream |
| **Build & Tooling** | Bun & .NET SDK | Bun 1.2+ / .NET 10 | Fast package management and runtime toolchains |

---

## 📁 Project Directory Structure

```text
VDCBD/
├── client/                     # Next.js 16 Frontend Application
│   ├── app/                    # Next.js App Router (Public, Dashboard, Admin, Auth)
│   │   ├── (admin)/admin/      # Admin Suite (Courses, Media, Blogs, Users, Payments)
│   │   ├── (auth)/auth/        # Authentication (Login, Register, Password Reset)
│   │   ├── (dashboard)/        # Student Dashboard, Course Player, Certificates
│   │   ├── (public)/           # Public Pages (About, Services, Projects, Career, Contact)
│   │   └── api/chat/           # Google Gemini AI Chat API Route
│   ├── components/             # Reusable UI (Media Uploader, Video Player, Chatbot, Map)
│   ├── hooks/                  # Custom React Hooks (useTranslation, useAuth, etc.)
│   ├── services/               # API Service Layer (Typed Axios & SSE streaming endpoints)
│   ├── stores/                 # Zustand Stores (auth with refresh token, language, theme)
│   └── public/                 # Static assets, logos, and icons
├── server/                     # ASP.NET Core 10 Clean Architecture
│   ├── VDCBD.Domain/           # Core Entities, PagedResult, ApiResponse, Exceptions
│   ├── VDCBD.Application/      # DTOs, Service/Repository Interfaces, FluentValidators
│   ├── VDCBD.Infrastructure/   # EF Core AppDbContext, Repositories, UnitOfWork, Cloudinary
│   ├── VDCBD.API/              # Controllers, Middlewares, DI Container Composition Root
│   └── VDCBD.Tests/            # xUnit Test Suite (86 tests, 100% pass)
├── scripts/                    # Automation & Orchestration Shell Scripts
│   ├── setup.sh                # Complete environment setup, build, and test verification
│   └── deploy.sh               # One-command Docker production deployment
├── dev.sh                      # Unified dev orchestrator (run, build, test, check)
├── docker-compose.yml          # Production multi-container orchestration
├── VDCBD.slnx                  # .NET Solution file linking all 5 projects
└── README.md                   # Comprehensive project documentation
```

---

## ⚡ Quick Start & Development

### 1. Unified Development Orchestrator (`./dev.sh`)

Control the entire stack with the enhanced `./dev.sh` CLI:

```bash
# Start both Backend (.NET API :5240) and Frontend (Next.js :3000) concurrently
./dev.sh

# Run both Backend (86 xUnit tests) and Frontend (13 Vitest tests) test suites
./dev.sh test

# Build the .NET Clean Architecture solution and verify TypeScript types
./dev.sh build

# Full pipeline health check (build + typecheck + ESLint + tests)
./dev.sh check
```

*   **Frontend**: `http://localhost:3000`
*   **Backend API**: `http://localhost:5240` (Swagger UI: `http://localhost:5240/swagger`)
*   *Press `Ctrl+C` to gracefully shut down both services.*

---

### 2. Automated Environment Setup & Verification
Run the complete automated environment check, dependency restoration, typecheck, and full test suite verification:

```bash
./scripts/setup.sh
```

*This script verifies prerequisites (.NET 10 SDK, Bun/Node, Docker), initializes `.env` configurations, executes the backend xUnit suite, verifies TypeScript types, runs the frontend Vitest suite, and verifies the production Next.js build.*

---

### 3. One-Command Production Docker Deployment
Launch the full containerized stack (PostgreSQL 16, ASP.NET Core 10 API, Next.js 16 Web Client):

```bash
./scripts/deploy.sh
```

---

## 🛠️ Manual Development Setup

### Prerequisites
*   **Bun** (v1.2+) or **Node.js** (v20+)
*   **.NET 10.0 SDK**
*   **PostgreSQL 15+** running locally (or use Neon/Supabase cloud)

### 1. Backend Setup (.NET 10 API)
1. Navigate to the API directory:
   ```bash
   cd server/VDCBD.API
   ```
2. Create and configure your environment file:
   ```bash
   cp ../.env.example .env.local
   ```
3. Run the API (database migrations and seed data are applied automatically on startup):
   ```bash
   dotnet run
   ```
   *The API will start on `http://localhost:5240`. Swagger documentation is available at `http://localhost:5240/swagger`.*

### 2. Frontend Setup (Next.js 16 Client)
1. Navigate to the client directory:
   ```bash
   cd client
   ```
2. Create and configure your environment variables:
   ```bash
   cp .env.example .env.local
   ```
   *Ensure the API URLs match your local or production backend:*
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5240/api
   NEXT_PUBLIC_LOCAL_API_URL=http://localhost:5240/api
   GEMINI_API_KEY=your_gemini_api_key_here
   NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY=your_web3forms_key_here
   ```
3. Install dependencies and start the dev server on port 3000:
   ```bash
   bun install
   bun run dev
   ```
   *Access the web application at `http://localhost:3000`.*

---

## 🧪 Testing & Code Quality Verification

### Frontend Verification
```bash
cd client

# Run Vitest unit & integration test suite
bun run test

# Run strict TypeScript typecheck
bun run typecheck

# Run ESLint validation
bun run lint
```

### Backend Verification
```bash
# Run the complete xUnit test suite from the repository root
dotnet test VDCBD.slnx
```

---

## 🐳 Docker Deployment & Container Orchestration

The application is containerized using multi-stage Docker builds.

```bash
# 1. Configure environment variables (optional - sensible defaults are provided)
cp .env.example .env

# 2. Build and launch all services in detached mode
docker compose up --build -d

# 3. View service status
docker compose ps
```

### Exposed Endpoints

| Service | Host / Local URL | Docker Container Port | Description |
| :--- | :--- | :--- | :--- |
| **Frontend Web App** | `http://localhost:3000` | `3000` | Next.js 16 Client Application |
| **Backend Web API** | `http://localhost:5240` | `5240` | ASP.NET Core 10 Clean Architecture API |
| **API Documentation** | `http://localhost:5240/swagger` | `5240` | Swagger UI & OpenAPI Specification |
| **PostgreSQL Database** | `localhost:5432` | `5432` | PostgreSQL 15/16 Alpine Container |

---

## 🛡️ Seeded Accounts & Credentials

On initial startup, `DbSeeder.cs` provisions a configured administrator only when the account does not already exist. Demo dashboard data is opt-in in Development (`Seed__DemoData=true`). Existing administrator passwords, roles, and activation status are not overwritten on restart.

| Role | Email | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **Administrator** | Defined in `Admin__Email` (`.env.local` / Coolify) | Defined in `Admin__Password` | Full administrative access to `/admin` |
| **Student** | `student@vdcbd.com` | `Student@123` | Testing the learning player, dashboard & certificates |

> ⚠️ **Security Warning**: Always change default passwords and JWT secret keys prior to deploying to a public production environment.

---

## ⚙️ Modular GitHub Actions CI/CD & DevOps Pipeline

The automated CI/CD pipeline is decomposed into dedicated, high-performance GitHub Actions workflows:

1. **[Backend CI (`backend.yml`)](https://github.com/maruf-pfc/VDCBD/actions/workflows/backend.yml)**:
   - Path-filtered on `server/**` and `VDCBD.slnx`.
   - Restores and compiles the 4-layer Clean Architecture solution in Release configuration with NuGet caching.
   - Executes the complete xUnit test suite (86 tests) and publishes TRX test result artifacts.
2. **[Frontend CI (`frontend.yml`)](https://github.com/maruf-pfc/VDCBD/actions/workflows/frontend.yml)**:
   - Path-filtered on `client/**`.
   - Installs dependencies using Bun, verifies strict TypeScript types (`tsc --noEmit`), checks ESLint rules.
   - Runs the complete Vitest test suite and compiles the production Next.js 16 build.
3. **[Docker & DevOps CI (`docker.yml`)](https://github.com/maruf-pfc/VDCBD/actions/workflows/docker.yml)**:
   - Validates `docker-compose.yml` configuration syntax.
   - Executes multi-stage Docker builds for backend and frontend with GitHub Actions layer caching (`type=gha`).
4. **[Auto PR Labeler (`labeler.yml`)](https://github.com/maruf-pfc/VDCBD/actions/workflows/labeler.yml)**:
   - Automatically tags pull requests with `backend`, `frontend`, `devops`, `ci-cd`, `documentation`, or `security` based on changed files defined in `.github/labeler.yml`.

### Production upgrade checklist

- Back up PostgreSQL (including a verified restore) before deploying. This remediation does not delete existing database records or reset production credentials.
- Review existing demo accounts and their access, particularly privileged accounts created by older versions. Invalidate their credentials or deactivate them after confirming they are not legitimate users. Do not run demo seeding in production.
- Configure exact client origins with `Cors__AllowedOrigins__0`, `Cors__AllowedOrigins__1`, etc. Vercel previews and arbitrary subdomains are not trusted automatically. Configure the IP address of your immediate trusted reverse proxy with `ForwardedHeaders__KnownProxies__0` and subsequent indexes; do not trust arbitrary forwarded headers. Set `Backend__BaseUrl` to the externally reachable HTTPS API origin for payment callbacks.
- New refresh tokens are stored as hashes. Older active sessions are accepted and converted on rotation; revoked or expired legacy rows may still contain old raw tokens until retention cleanup. Password changes revoke refresh sessions, while already issued access tokens retain their configured lifetime.
- SSLCommerz browser failure/cancel redirects do not blindly overwrite a pending order: reconcile unresolved payments against the gateway before taking action. Refund records represent administrator-recorded refunds, not an automatic transfer of money. Confirm settlement independently.
- Certificates now require authenticated ownership or administrator access to download. Existing certificate records are retained.
- Signed/private CDN delivery requires migrating existing paid assets at the provider and verifying old public URLs no longer work; API redaction alone cannot revoke previously shared URLs.
