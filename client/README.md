# VDCBD Frontend Client

This is the Next.js 16 (App Router) client for the Victory Design & Construction platform.

## 🚀 Technical Highlights

- **Framework**: Next.js 16 with Turbopack for lightning-fast development builds.
- **State Management**: Zustand for global client-side state, React Query (`@tanstack/react-query`) for server-side state sync and caching.
- **Styling**: Vanilla CSS variables coupled with glassmorphic, responsive CSS grid layouts.
- **Forms**: React Hook Form coupled with Zod validator schemas.
- **Key Visuals**: Custom animated LeafletJS interactive maps and dynamic video curriculum navigation.

## 📁 Key Directories

- `app/`: Routing pages & layouts.
  - `(public)/`: Public routes (Home, About, Services, Blogs, Courses, Careers, Contact).
  - `(dashboard)/`: Secure student portal.
  - `(admin)/`: Secure administrator management suite.
  - `(auth)/`: Authentication pages (Login, Register).
- `components/`: Decoupled, reusable UI parts.
  - `layout/`: Navbar, Footer, Sidebar, and Global Providers.
  - `ui/`: Design tokens, buttons, fields, modal forms, etc.
- `services/`: API layer communicating with the .NET Core backend.
- `types/`: Strongly typed TypeScript interfaces.
- `hooks/`: Custom state wrappers (e.g., `useAuth`, `useTranslation`).

## 🛠️ Commands

Launch local hot-reloaded development server:
```bash
bun run dev
# or
npm run dev
```

Build production static pages bundle:
```bash
bun run build
# or
npm run build
```
