# 📖 VDCBD Developer Notes & Technical Reference

This document serves as the comprehensive technical guide for developers, system administrators, and maintainers working on the **Victory Design & Construction (VDCBD)** codebase.

---

## 🏛️ System Architecture

### Overview
VDCBD follows a clean, decoupled client-server architecture:
- **Frontend**: Next.js 16 (React 19) App Router running with Bun / Node.js runtime.
- **Backend**: RESTful Web API built on .NET 10.0 with Entity Framework Core 10.
- **Database**: PostgreSQL 16 relational database with automated EF Core migration locks.
- **State & Internationalization**: Zustand stores (`language.store.ts`, `auth.store.ts`) paired with React Query server caching.

### Architecture Diagram

```mermaid
graph TB
    subgraph Client Layer [Next.js 16 Client - Port 3000]
        UI[UI Components & Layouts]
        AuthStore[Zustand Auth Store]
        LangStore[Zustand Language Store]
        RQ[TanStack React Query Cache]
        Services[API Service Modules]
        
        UI --> AuthStore
        UI --> LangStore
        UI --> RQ
        RQ --> Services
    end

    subgraph Backend Layer [.NET 10 Web API - Port 5240]
        Controllers[Controllers API Layer]
        ServicesImpl[Business Logic Services]
        DbContext[AppDbContext EF Core]
        Identity[ASP.NET Core Identity & JWT]

        Services -->|HTTP JSON REST| Controllers
        Controllers --> ServicesImpl
        ServicesImpl --> DbContext
        ServicesImpl --> Identity
    end

    subgraph Database Layer [PostgreSQL DB - Port 5432]
        Tables[(PostgreSQL Database)]
        DbContext <-->|Npgsql EF Driver| Tables
    end
```

---

## 📊 Database Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ApplicationUser ||--o{ Enrollment : "enrolls in"
    ApplicationUser ||--o{ PaymentRecord : "submits"
    ApplicationUser ||--o{ BlogComment : "posts"
    ApplicationUser ||--o{ CourseFeedback : "submits rating"
    
    Course ||--o{ CourseModule : "contains"
    Course ||--o{ Enrollment : "has students"
    Course ||--o{ CourseFeedback : "receives ratings"
    
    CourseModule ||--o{ VideoLesson : "contains video classes"
    CourseModule ||--o{ ResourceLink : "has attachments"
    
    BlogPost ||--o{ BlogComment : "has discussion comments"
    
    Seminars {
        uuid Id PK
        string Title
        string TitleBn
        string DateText
        string DateTextBn
        string TimeText
        string TimeTextBn
        string Location
        boolean IsFree
        string FormUrl
        boolean IsActive
        int DisplayOrder
    }

    Course {
        uuid Id PK
        string Title
        string Description
        decimal Price
        boolean IsPublished
    }

    CourseModule {
        uuid Id PK
        uuid CourseId FK
        string Title
        int Order
        boolean IsPublished
    }

    VideoLesson {
        uuid Id PK
        uuid ModuleId FK
        string Title
        string VideoUrl
        int Order
        int DurationInSeconds
        boolean IsPublished
    }

    Service {
        uuid Id PK
        string Title
        string Subtitle
        string Description
        boolean IsPublished
        int DisplayOrder
    }

    Faq {
        uuid Id PK
        string Question
        string Answer
        boolean IsPublished
        int DisplayOrder
    }
```

---

## 🔌 Core API Endpoints

### 1. Seminars (`/api/seminar`)
- `GET /api/seminar?activeOnly=true|false`: Retrieves all seminar/masterclass sessions.
- `GET /api/seminar/{id}`: Retrieves single seminar by ID.
- `POST /api/seminar` *(Admin)*: Creates new seminar session with Google Form URL.
- `PUT /api/seminar/{id}` *(Admin)*: Updates existing seminar properties.
- `DELETE /api/seminar/{id}` *(Admin)*: Deletes seminar session.

### 2. Courses & Curriculum (`/api/course` & `/api/coursemodule`)
- `GET /api/course?publishedOnly=true|false`: Fetches list of available courses.
- `GET /api/course/{id}`: Retrieves detailed course information.
- `GET /api/coursemodule/course/{courseId}`: Fetches all modules, lessons, and resource attachments for a course.
- `POST /api/coursemodule` *(Admin)*: Adds a new module to a course.
- `POST /api/coursemodule/lessons` *(Admin)*: Adds a video lesson class to a module.

### 3. Services & FAQs (`/api/service` & `/api/faq`)
- `GET /api/service`: Public service catalog listing.
- `POST /api/service` *(Admin)*: Create/Edit service offerings.
- `GET /api/faq`: Public FAQ listings.
- `POST /api/faq` *(Admin)*: Create/Edit FAQ entries.

### 4. Authentication & Users (`/api/auth` & `/api/user`)
- `POST /api/auth/login`: Authenticates user and returns JWT bearer token.
- `POST /api/auth/register`: Registers new student account.
- `GET /api/user` *(Admin)*: Fetches all registered users and enrollment histories.
- `PATCH /api/user/{id}/status` *(Admin)*: Toggles user active/inactive status.

---

## 🔒 Enterprise Video DRM & Security Architecture

The platform embeds a multi-layered video DRM engine (`client/components/video-player.tsx`):

1. **Transient Blob URL Obfuscation:** Video streams are loaded into memory as `blob:http://...`, hiding raw Cloudinary/S3 source URLs from browser DevTools inspect element.
2. **Sniffer & IDM Blocker:** Configured `controlsList="nodownload nofullscreen noremoteplayback"`, `disablePictureInPicture`, `onContextMenu={(e) => e.preventDefault()}`, and pointer overlay traps to prevent video download extensions.
3. **Focus Loss Privacy Guard:** Listens to `window.blur` and `visibilitychange` events; automatically pauses video and displays a blurred **"PROTECTED ACADEMY STREAM"** privacy screen when students switch windows or launch screen recording software.
4. **Dynamic Shifting Telemetry Watermark:** Animates the authenticated student's email (`user?.email`) across 4 screen positions every 6 seconds to deter hardware/software screen pirating.

> For a complete deep-dive on implementation details, code snippets, and routing architectures, see [TECHNICAL_IMPLEMENTATION_GUIDE.md](file:///home/maruf/Documents/GitHub/Office%20Projects/VictoryTechnologiesAndConstructionLtd/docs/TECHNICAL_IMPLEMENTATION_GUIDE.md).

---

## 🌐 State Management & Internationalization (i18n)

### Bilingual Toggle Architecture
1. **Language Store** (`stores/language.store.ts`):
   - Managed via `zustand` with `persist` middleware storing selection (`"en"` or `"bn"`) in `localStorage`.
2. **Translation Helper** (`hooks/useTranslation.ts`):
   - Provides `t(key)` helper with fallback mechanisms resolving missing keys against English dictionary defaults.
3. **Navbar Integration**:
   - Bilingual language toggle button (`EN | বাংলা`) in navbar updates Zustand state instantly across all reactive components without page reloads.

---

## 🧪 Testing & Quality Protocols

### Backend (xUnit)
Run all backend service tests:
```bash
cd server/VDCBD.Tests
dotnet test
```
- Tests use `Microsoft.EntityFrameworkCore.InMemory` database context to validate service logic in isolation.

### Frontend (Vitest)
Run all frontend component and hook tests:
```bash
cd client
bun run test
```
- Component tests utilize `@testing-library/react` and Vitest mocks.

### Type & Lint Verification
```bash
cd client
bun run typecheck   # Validates TypeScript compilation (0 errors)
bun run lint        # Validates ESLint rules (0 errors)
```

---

## 🚀 Production Deployment & Automated Workflow Scripts

### 1. One-Step Workspace Setup & Verification Script
```bash
./scripts/setup.sh
```
- Validates system runtime dependencies (`.NET 10`, `Bun`/`Node`, `Docker`).
- Ensures `.env` and `client/.env.local` files are present.
- Executes `dotnet restore` and runs all 43 backend **xUnit** unit tests.
- Executes `bun install`, `bun run typecheck`, and 5 frontend **Vitest** component tests.
- Verifies Next.js 16 production compilation (`34/34` routes).

### 2. One-Command Production Docker Launch
```bash
./scripts/deploy.sh
```
- Builds multi-stage Docker images in parallel (`server/Dockerfile` & `client/Dockerfile`).
- Runs `docker compose up -d` for PostgreSQL, ASP.NET Core Web API, and Next.js Frontend.
- Verifies container health and status.

### 3. Manual Live Production Commands
- **Database Migration Update**:
  ```bash
  cd server/VDCBD.API
  dotnet ef database update
  ```
- **Rebuild Frontend Production Bundle**:
  ```bash
  cd client
  bun run build
  ```

---

## 👤 User Profile & Avatar Management System

### Architecture
- **Storage**: Profile images are uploaded to Cloudinary under `vdcbd/profiles` via `IFileUploadService`.
- **Allowed Formats & Limits**: PNG, JPG, JPEG, WEBP; Maximum file size: 5MB.
- **Security & Authorization**:
  - `GET /api/user/me`: Authenticated endpoint returning full user profile (`UserDetailDto`).
  - `POST /api/user/profile-picture`: Authenticated upload endpoint extracting `ClaimTypes.NameIdentifier` from JWT claims to prevent unauthorized cross-user modifications.
  - `DELETE /api/user/profile-picture`: Authenticated removal endpoint resetting `ProfilePictureUrl` to null.
- **Frontend Synchronization**:
  - `useAuthStore` stores `profilePictureUrl` in Zustand state (`vdcbd-auth` localStorage).
  - Calling `updateProfilePicture(url)` triggers immediate reactive updates across desktop navbar, mobile drawer, student dashboard sidebar, and admin layout.
  - Interactive profile management interface accessible at `/dashboard/profile`.
