# 🏗️ VDCBD (Victory Design & Construction Ltd)

[![CI/CD Pipeline](https://github.com/maruf-pfc/VictoryTechnologiesAndConstructionLtd/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/maruf-pfc/VictoryTechnologiesAndConstructionLtd/actions/workflows/ci-cd.yml)
[![Framework](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Backend](https://img.shields.io/badge/.NET-10.0-purple?style=flat-square&logo=dotnet)](https://dotnet.microsoft.com/)
[![Database](https://img.shields.io/badge/PostgreSQL-16-blue?style=flat-square&logo=postgresql)](https://www.postgresql.org/)

**VDCBD** is an enterprise-grade construction engineering, structural design, architectural modeling, and technical academy platform engineered to empower civil engineering and design professionals across Bangladesh. It combines interactive video mastercourses, real-time seminar scheduling, automated credential certification, and a comprehensive administrative suite.

---

## 🚀 Key Features

*   **🎓 Interactive Student Academy**: Video course player, modular lesson checkoffs, resource link downloads, and dynamic course completion progress tracking.
*   **🎯 Free & Paid Seminars Manager**: Admin panel to publish live masterclass/seminar schedules with Google Form registration links, bilingual date/time badges, and homepage integration.
*   **🌐 Full Bilingual Support (English & বাংলা)**: Instant language switcher toggle in the navigation bar supporting full bilingual copy across all sections, course cards, and modal dialogs.
*   **📝 Full-Stack Blog Platform**: A markdown-based publications hub with a split-pane live-preview editor, admin management panels, and nested, recursive comments for student discussions.
*   **🗺️ Interactive Project Map**: Integrated LeafletJS map tracking structural design, MEP coordination, and interior projects completed in key locations across Bangladesh.
*   **💬 Dynamic FAQs & Services Engine**: Admin-manageable FAQ directory and service offerings injected dynamically across courses and client landing pages.
*   **📜 Automated Certificate Verification**: Immediate auto-issuance of unique, trackable PDF certificates upon 100% course completion.
*   **💳 bKash/SSLCommerz Payment Flow**: Real-time payment requests and admin approval interface linked to automated course enrollment.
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

## 📦 Getting Started (Local Development)

### Prerequisites
*   Node.js (v20+) or Bun (v1.2+)
*   .NET 10.0 SDK
*   PostgreSQL running locally (or via Docker)

### 1. Setting Up Backend (.NET 10 API)
1. Navigate to `server/VDCBD.API`.
2. Configure your connection string in `appsettings.json`:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Host=localhost;Port=5432;Database=vdcbd_db;Username=postgres;Password=yourpassword"
   }
   ```
3. Apply database migrations:
   ```bash
   dotnet ef database update
   ```
4. Run the API server:
   ```bash
   dotnet run
   ```
   *The API will start on `http://localhost:5240`.*

### 2. Setting Up Frontend (Next.js 16 Client)
1. Navigate to the `client` directory.
2. Create `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5240/api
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

# Run Vitest unit tests
bun run test

# Run TypeScript type checker
bun run typecheck

# Run ESLint check
bun run lint
```

### Backend Tests
```bash
cd server/VDCBD.Tests

# Run xUnit test suite
dotnet test
```

---

## 🐳 Docker Deployment

The application is containerized using multi-stage Docker builds. Launch the full production stack:

```bash
docker compose up --build -d
```

### Exposed Services
*   **Frontend Client**: `http://localhost:3000`
*   **Backend Web API**: `http://localhost:5240`
*   **PostgreSQL DB**: `localhost:5432`

---

## 🛡️ Default Seeded Accounts

The database seeds automatically with initial demo courses, seminars, projects, and accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@vdcbd.com` | `Admin@123` |
| **Student** | `student@vdcbd.com` | `Student@123` |

---

## ⚙️ CI/CD Workflow

The `.github/workflows/ci-cd.yml` pipeline automates validation on every commit and pull request:
1. **Backend CI**: Restores solution dependencies, compiles in Release mode, and runs **xUnit** tests.
2. **Frontend CI**: Sets up Bun, executes TypeScript `typecheck`, validates **ESLint**, runs **Vitest** tests, and compiles static Next.js production bundles.
3. **Docker Dry Run**: Verifies container build integrity for both frontend and backend Dockerfiles.
