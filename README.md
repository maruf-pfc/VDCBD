# 🏗️ VDCBD (Victory Design & Construction)

[![CI/CD Pipeline](https://github.com/maruf-pfc/VictoryTechnologiesAndConstructionLtd/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/maruf-pfc/VictoryTechnologiesAndConstructionLtd/actions/workflows/ci-cd.yml)
[![Framework](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Backend](https://img.shields.io/badge/.NET-10.0-purple?style=flat-square&logo=dotnet)](https://dotnet.microsoft.com/)
[![Database](https://img.shields.io/badge/PostgreSQL-16-blue?style=flat-square&logo=postgresql)](https://www.postgresql.org/)

**VDCBD** is an enterprise-grade construction engineering, structural design, architectural modeling, and technical academy platform engineered to empower civil engineering and design professionals across Bangladesh. It combines interactive video mastercourses, real-time seminar scheduling, automated credential certification, and a comprehensive administrative suite.

---

## 🚀 Key Features

*   **🔒 Enterprise DRM Video Protection**: In-memory Blob URL obfuscation (`blob:`), anti-IDM downloader blocking, right-click & drag prevention, shifting student email telemetry watermarks, and focus-loss privacy guards.
*   **🎓 Interactive Student Academy**: Video course player, free watchable video previews (2-3 lessons per course), modular curriculum syllabus, resource link downloads, and dynamic course completion progress.
*   **🎯 Free & Paid Seminars Manager**: Admin panel to publish live masterclass/seminar schedules with Google Form registration links, bilingual date/time badges, and homepage integration.
*   **🤝 Corporate Alliances & Glassmorphism Marquee**: Interactive partner marquee featuring blueprint glass cards, sector badges (Govt Infrastructure, Real Estate, Commercial, Urban, Industrial), and smooth edge-faded animation.
*   **🌐 Full Bilingual Support (English & বাংলা)**: Instant language switcher toggle in the navigation bar supporting full bilingual copy across all sections, course cards, and modal dialogs.
*   **📝 Full-Stack Blog Platform**: A markdown-based publications hub with a split-pane live-preview editor, admin management panels, and nested, recursive comments for student discussions.
*   **🗺️ Interactive Project Map**: Integrated LeafletJS map tracking structural design, MEP coordination, and interior projects completed in key locations across Bangladesh.
*   **💬 Dynamic FAQs & Services Engine**: Admin-manageable FAQ directory and service offerings injected dynamically across courses and client landing pages.
*   **🚀 Production Security & SEO Infrastructure**: Google Schema.org JSON-LD structured data, dynamic `sitemap.ts`, `robots.ts`, and strict HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`).
*   **📜 Automated Certificate Verification**: Immediate auto-issuance of unique, trackable PDF certificates upon 100% course completion.
*   **👤 User Profile & Avatar Management**: Secure profile picture upload system (`JPG`, `PNG`, `WEBP` up to 5MB) via Cloudinary storage, interactive drag & drop with live preview, removal control, and instant avatar synchronization across desktop/mobile navigation bars, student dashboard, and admin sidebar.
*   **🛠️ Admin Control Suite**: Full user role management (User ⇄ Admin), real-time user status toggles, seminar management, project publishing, and dynamic CMS content configuration.
*   **⚡ Strict Code Quality**: Fully typed with TypeScript, tested with **xUnit** (Backend) and **Vitest** (Frontend), with zero lint or build errors.

---

## 🛠️ Architecture & System Design

```mermaid
graph TD
    User([🌐 Browser / Client]) <-->|HTTPS / JSON REST API| Next[Next.js 16 Client App]
    Next <-->|Zustand & React Query| API[.NET 10 Web API Server]
    API <-->|Entity Framework Core 10| DB[(PostgreSQL Database)]
    API -->|Third-Party Services| Services[SSLCommerz / bKash / Google Forms]
```

### Component Architecture
```mermaid
graph LR
    subgraph Client Application
        Nav[Navbar & Lang Toggle] --> Store[Language & Auth Zustand Stores]
        Seminars[Seminars Section] --> SeminarSvc[Seminar API Service]
        Courses[Courses & Lessons] --> CourseSvc[Course API Service]
        Admin[Admin Dashboard] --> AdminSvcs[Services / FAQs / Seminars / Users APIs]
    end
```

### Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Modern CSS Variables, Tailwind CSS 4, Glassmorphism UI |
| **State & Querying** | TanStack React Query v5, Zustand, Axios |
| **Frontend Testing** | Vitest, React Testing Library |
| **Backend Runtime** | .NET Core 10.0 Web API |
| **ORM & DB** | Entity Framework Core 10, PostgreSQL |
| **Backend Testing** | xUnit, EF Core InMemory |
| **Build & CI/CD** | Bun, GitHub Actions, Docker & Docker Compose |

---

## 📦 Quick Start & Automation Scripts

The project includes one-command setup and deployment scripts located in the [`scripts/`](file:///home/maruf/Documents/GitHub/Office%20Projects/VictoryTechnologiesAndConstructionLtd/scripts) directory.

### 1. Automated Environment Setup & Health Check
Run the complete automated setup, dependency installation, database seed check, typechecking, and test suite verification:
```bash
./scripts/setup.sh
```
*This script automatically checks prerequisites (.NET 10 SDK, Bun/Node, Docker), verifies `.env` files, builds the backend solution, executes 43 backend xUnit unit tests, checks TypeScript types, runs 5 frontend Vitest tests, and compiles the Next.js production build.*

### 2. One-Command Production Docker Deployment
Launch the full containerized stack (PostgreSQL 16, ASP.NET Core 10 Web API, Next.js 16 Web Client):
```bash
./scripts/deploy.sh
```

---

## 🛠️ Manual Development Setup

### Prerequisites
*   Node.js (v20+) or Bun (v1.2+)
*   .NET 10.0 SDK
*   PostgreSQL running locally (or use Neon/Supabase cloud)

### 1. Setting Up Backend (.NET 10 API)
1. Navigate to `server/VDCBD.API`.
2. Copy the example environment file and fill in your values:
   ```bash
   cp server/.env.example server/VDCBD.API/.env.local
   # then edit server/VDCBD.API/.env.local with real values
   ```
   Key variables required:
   ```env
   ConnectionStrings__DefaultConnection="Host=...;Database=vdcbd;..."
   Jwt__Key="your-32+-char-secret"
   Cloudinary__CloudName="..."
   Admin__Password="..."
   ```
3. Run the API (migrations and seed data are applied automatically on startup):
   ```bash
   dotnet run --project server/VDCBD.API
   ```
   *The API will start on `http://localhost:5237`. Swagger UI: `http://localhost:5237/swagger`*

### 2. Setting Up Frontend (Next.js 16 Client)
1. Navigate to the `client` directory.
2. Copy the example environment file and fill in values:
   ```bash
   cp client/.env.example client/.env.local
   # then edit client/.env.local
   ```
   Required variables:
   ```env
   NEXT_PUBLIC_API_URL=https://your-api-domain.com/api
   NEXT_PUBLIC_LOCAL_API_URL=http://localhost:5237/api
   GEMINI_API_KEY=your_gemini_api_key
   NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY=your_web3forms_key
   ```
3. Install dependencies and start the dev server:
   ```bash
   bun install
   bun run dev
   ```
   *Access the web application at `http://localhost:3000`.*

---

## 🧪 Testing & Verification Commands

### Frontend Tests & Code Quality
```bash
cd client

# Run Vitest component unit tests
bun run test

# Run TypeScript type checker
bun run typecheck

# Run ESLint check
bun run lint
```

### Backend Tests
```bash
# Run xUnit test suite from repo root
dotnet test VDCBD.slnx
```

---

## 🐳 Docker Deployment & Container Orchestration

The application is fully containerized using multi-stage Docker builds. Launch or manage the full production stack:

```bash
# 1. Configure environment variables (optional - defaults provided in compose file)
cp .env.example .env

# 2. Launch containers with live build check
docker compose up --build -d
```

### Exposed Services
*   **Frontend Client**: `http://localhost:3000`
*   **Backend Web API**: `http://localhost:5237/api` (Swagger UI: `http://localhost:5237/swagger`)
*   **PostgreSQL DB**: `localhost:5432`

---

## 🛡️ Seeded Accounts

On first startup, the database is seeded with demo accounts. Credentials come from environment variables:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | Value of `Admin__Email` in `.env.local` | Value of `Admin__Password` in `.env.local` |
| **Student** | `student@vdcbd.com` | Set in `DbSeeder.cs` (change before production) |

> ⚠️ **Always change seeded credentials before deploying to a production environment.**

---

## ⚙️ CI/CD Workflow

The `.github/workflows/ci-cd.yml` pipeline automates validation on every commit and pull request:
1. **Backend CI**: Restores solution dependencies, compiles in Release mode, and runs **xUnit** tests.
2. **Frontend CI**: Sets up Bun, executes TypeScript `typecheck`, validates **ESLint**, runs **Vitest** tests, and compiles static Next.js production bundles.
3. **Docker Dry Run**: Verifies container build integrity for both frontend and backend Dockerfiles.
