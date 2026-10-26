# Architecture Specification

## 🏗️ 4-Layer Clean Architecture (.NET 10)

The backend follows Uncle Bob's Clean Architecture with strict inward dependency rules:

```
  ┌────────────────────────────────────────────────────────┐
  │                 VDCBD.API (Presentation)               │
  │   - Controllers, Middlewares, DI Root, Program.cs      │
  └──────────────────────────┬─────────────────────────────┘
                             │
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │             VDCBD.Infrastructure (Data & I/O)          │
  │   - AppDbContext, EF Core Repositories, UnitOfWork     │
  │   - Cloudinary Media Service (Chunked / Background SSE)│
  │   - Email Service, JwtHelper, Migrations               │
  └──────────────────────────┬─────────────────────────────┘
                             │
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │              VDCBD.Application (Use Cases)             │
  │   - Service & Repository Interfaces (IUnitOfWork, etc.)│
  │   - DTOs (Request / Response Data Contracts)           │
  │   - FluentValidation Request Validators                │
  └──────────────────────────┬─────────────────────────────┘
                             │
                             ▼
  ┌────────────────────────────────────────────────────────┐
  │                 VDCBD.Domain (Core Enterprise)         │
  │   - Entity Models (Course, Payment, BlogPost, User)    │
  │   - Common Core Primitives (ApiResponse, PagedResult)  │
  │   - Zero External Dependencies                         │
  └────────────────────────────────────────────────────────┘
```

## 🔄 End-to-End System Flow

```mermaid
graph TD
  Browser[Browser / Mobile Client] <-->|HTTPS / REST API| Next[Next.js 16 App]
  Next <-->|Axios + SSE Stream| API[VDCBD.API]
  API --> App[VDCBD.Application]
  API --> Infra[VDCBD.Infrastructure]
  Infra --> App
  App --> Domain[VDCBD.Domain]
  Infra --> Domain
  Infra --> PG[(PostgreSQL / Neon)]
  Infra --> Cloudinary[Cloudinary CDN vdcbd/*]
  Infra --> Gateways[SSLCommerz / bKash IPN]
  Next --> Gemini[Gemini 2.5 via Next /api/chat]
```

## 📦 Key Patterns & Principles

1. **Repository Pattern & Unit of Work**:
   - `IGenericRepository<T>` defines type-safe CRUD operations with expression predicates.
   - `IUnitOfWork` guarantees ACID transaction boundaries across repositories and EF Core transactions.
2. **Serilog Structured Logging**:
   - Configured in `Program.cs` writing enriched JSON logs with correlation IDs and HTTP request durations.
3. **FluentValidation Pipeline**:
   - `ValidationFilter` runs before controller action execution, returning RFC-7807 compliant standardized error responses.
4. **Resilient JWT Authentication & Refresh**:
   - Dual-token architecture: short-lived JWT access tokens + persistent refresh tokens.
   - Client Axios interceptor silently performs token refresh on 401 Unauthorized, queueing concurrent requests.
5. **Optimized Media Pipeline**:
   - Dedicated master folder `vdcbd/` in Cloudinary.
   - Single video chunked streaming (`UploadLargeAsync`) with automated H.264 transcoding.
   - Background worker with temporary disk buffering and live Server-Sent Events (SSE) streaming progress.
