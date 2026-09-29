# Architecture

```mermaid
graph TD
  Browser[Browser] --> Next[Next.js 16 app]
  Next --> API[ASP.NET Core 10 API]
  API --> PG[(PostgreSQL / Neon)]
  API --> Cloudinary[Cloudinary]
  API --> SSL[SSLCommerz]
  Next --> Gemini[Gemini via /api/chat]
```

Controllers handle HTTP only, services hold business logic, and EF Core owns persistence. The client uses App Router, Zustand for auth/language state, React Query for interactive server state, and Tailwind 4 CSS tokens.
