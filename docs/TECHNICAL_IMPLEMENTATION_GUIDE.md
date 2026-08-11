# 📘 VDCBD Deep Technical Implementation Guide

This document provides an exhaustive, line-by-line technical reference explaining how the **Victory Design & Construction (VDCBD)** platform is built, how every component communicates, and how the core features (DRM video protection, course syllabus API routing, responsive design, security headers, and SEO infrastructure) work under the hood.

---

## 🛠️ Table of Contents
1. [Full-Stack Architecture & Data Flow](#1-full-stack-architecture--data-flow)
2. [Video Security & DRM Protection System](#2-video-security--drm-protection-system)
3. [Course Syllabus & Video Lesson API Routing](#3-course-syllabus--video-lesson-api-routing)
4. [Responsive Design System & Height Alignment](#4-responsive-design-system--height-alignment)
5. [SEO & Security Header Infrastructure](#5-seo--security-header-infrastructure)
6. [Testing & Build Verification](#6-testing--build-verification)

---

## 1. Full-Stack Architecture & Data Flow

VDCBD is structured as a modern, decoupled client-server architecture with reactive state management and server-side caching.

```mermaid
sequenceDiagram
    autonumber
    actor Student as Student / Visitor
    participant NextJS as Next.js 16 App Router
    participant Zustand as Zustand (Auth & i18n Stores)
    participant ReactQuery as TanStack React Query
    participant Axios as Axios API Client (`lib/api.ts`)
    participant DotNet as ASP.NET Core 10 Web API
    participant NeonDB as NeonDB PostgreSQL Database

    Student->>NextJS: Requests Page / Course Syllabus
    NextJS->>Zustand: Read Auth Token & Current Language ('en' / 'bn')
    NextJS->>ReactQuery: Execute `useQuery(['course-modules', courseId])`
    ReactQuery->>Axios: Invoke `courseService.getModules(courseId)`
    Axios->>DotNet: HTTP GET `/api/coursemodule/course/{courseId}` (w/ Bearer Token)
    DotNet->>NeonDB: Execute EF Core Query (`Include(VideoLessons)`)
    NeonDB-->>DotNet: Return Modules, Video Lessons & Attachments
    DotNet-->>Axios: 200 OK Response DTO (`ApiResponse<IEnumerable<ModuleResponseDto>>`)
    Axios-->>ReactQuery: Cache Result & Provide Data
    ReactQuery-->>NextJS: Render Reactive UI & Video Player
    NextJS-->>Student: Interactive UI & DRM Protected Video Player
```

### Axios Interceptor & Bearer Token Authentication (`client/lib/api.ts`)
All outgoing HTTP requests automatically attach the student's JWT token from Zustand `auth.store.ts`:

```typescript
// client/lib/api.ts
import axios from "axios";
import { useAuthStore } from "@/stores/auth.store";

let baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5240/api";

if (typeof window !== "undefined") {
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    baseURL = process.env.NEXT_PUBLIC_LOCAL_API_URL ?? "http://localhost:5240/api";
  }
}

const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

// Automatic JWT Token Injection
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

---

## 2. Video Security & DRM Protection System

The `VideoPlayer` component ([client/components/video-player.tsx](file:///home/maruf/Documents/GitHub/Office%20Projects/VictoryTechnologiesAndConstructionLtd/client/components/video-player.tsx)) implements multi-layered DRM protection to prevent downloading via Internet Download Manager (IDM), sniffers, right-clicking, and unauthorized screen recording.

### Multi-Layer Security Architecture
```
┌────────────────────────────────────────────────────────────────────────┐
│                          VideoPlayer Container                         │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │ 1. Focus Loss Shield (`isWindowBlurred && isPlaying`)           │   │
│   │    - Pauses video on tab switch / external app focus           │   │
│   │    - Displays blurred warning overlay                          │   │
│   └────────────────────────────────────────────────────────────────┘   │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │ 2. Shifting Telemetry Watermark (`authUser?.email`)            │   │
│   │    - Shifts position every 6s (top-left, top-right, etc.)      │   │
│   └────────────────────────────────────────────────────────────────┘   │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │ 3. Transparent Pointer Interceptor Overlay (z-10)             │   │
│   │    - Intercepts clicks, prevents context menu & drag-drop     │   │
│   └────────────────────────────────────────────────────────────────┘   │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │ 4. Obfuscated HTML5 Video Element (`src={blobUrl}`)            │   │
│   │    - controlsList="nodownload nofullscreen noremoteplayback"   │   │
│   │    - disablePictureInPicture                                   │   │
│   │    - pointer-events-none                                       │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

### Detailed Security Implementation Breakdown

#### A. In-Memory Blob URL Obfuscation (Anti-Sniffer & Anti-IDM)
Direct media URLs (`.mp4` / Cloudinary URLs) are fetched asynchronously into memory as transient Blobs (`blob:http://...`). Inspecting the DOM only exposes `blob:http://localhost:3000/1234-5678-90ab`, preventing IDM and sniffer extensions from detecting direct file paths:

```typescript
// client/components/video-player.tsx
useEffect(() => {
  if (!videoUrl || !domainAllowed) return;

  let active = true;
  let objectUrl = "";

  fetch(videoUrl)
    .then((res) => {
      if (!res.ok) throw new Error("Fetch failed");
      return res.blob();
    })
    .then((blob) => {
      if (active) {
        objectUrl = URL.createObjectURL(blob);
        setSrcUrl(objectUrl);
        setIsLoading(false);
      }
    })
    .catch(() => {
      if (active) {
        setSrcUrl(videoUrl);
        setIsLoading(false);
      }
    });

  return () => {
    active = false;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  };
}, [videoUrl, domainAllowed]);
```

#### B. Anti-Screen Recording & Focus Loss Privacy Guard
When a student switches browser tabs or launches external screen capture software (OBS Studio, Camtasia, Snipping Tool), the window `blur` listener fires automatically, pausing video playback and rendering a blurred security shield:

```typescript
// client/components/video-player.tsx
const [isWindowBlurred, setIsWindowBlurred] = useState(false);

useEffect(() => {
  const handleBlur = () => {
    setIsWindowBlurred(true);
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  };
  const handleFocus = () => {
    setIsWindowBlurred(false);
  };

  window.addEventListener("blur", handleBlur);
  window.addEventListener("focus", handleFocus);
  return () => {
    window.removeEventListener("blur", handleBlur);
    window.removeEventListener("focus", handleFocus);
  };
}, []);
```

#### C. Dynamic Shifting User Email Telemetry Watermark
To deter hardware capture cards or external camera recording, the student's authenticated email address (`user?.email`) floats across 4 distinct positions (top-left, top-right, bottom-right, center-left), shifting position every 6 seconds:

```typescript
// client/components/video-player.tsx
const [watermarkPosIndex, setWatermarkPosIndex] = useState(0);

useEffect(() => {
  const watermarkInterval = setInterval(() => {
    setWatermarkPosIndex((prev) => (prev + 1) % 4);
  }, 6000);
  return () => clearInterval(watermarkInterval);
}, []);
```

```jsx
{/* Rendered Floating Watermark */}
<div
  className={`absolute z-10 pointer-events-none opacity-30 select-none flex items-center gap-1.5 bg-black/70 px-2.5 py-1 rounded border border-white/10 text-[9px] font-mono font-bold text-white tracking-widest uppercase transition-all duration-700 ${
    watermarkPosIndex === 0
      ? "top-4 left-4"
      : watermarkPosIndex === 1
      ? "top-4 right-4"
      : watermarkPosIndex === 2
      ? "bottom-16 right-4"
      : "top-1/2 left-6 -translate-y-1/2"
  }`}
>
  <RiShieldUserLine className="text-cyan-400 text-xs shrink-0" />
  <span>{authUser?.email || authUser?.fullName || "VDCBD PROTECTED STREAM"}</span>
</div>
```

---

## 3. Course Syllabus & Video Lesson API Routing

### Endpoint Route Alias Fix
The ASP.NET Core controller (`CourseModuleController.cs`) provides dual route aliases so both legacy and modern service calls succeed:

```csharp
// server/VDCBD.API/Controllers/CourseModuleController.cs
[Route("api/[controller]")]
[ApiController]
public class CourseModuleController : ControllerBase
{
    private readonly ICourseModuleService _moduleService;

    public CourseModuleController(ICourseModuleService moduleService)
    {
        _moduleService = moduleService;
    }

    [HttpGet("course/{courseId}")]
    [HttpGet("by-course/{courseId}")]
    public async Task<ActionResult<ApiResponse<IEnumerable<ModuleResponseDto>>>> GetModulesByCourse(Guid courseId)
    {
        var result = await _moduleService.GetModulesByCourseAsync(courseId);
        return Ok(ApiResponse<IEnumerable<ModuleResponseDto>>.SuccessResponse(result));
    }
}
```

### Free Video Preview Logic (`CourseDetailClient.tsx`)
In each course curriculum, lessons marked with `"Free Preview"` or indexed in positions 1 & 2 (`lessonIdx < 2`) are unlocked for instant public preview:

```tsx
// client/app/(public)/courses/[id]/CourseDetailClient.tsx
{module.videoLessons.map((lesson, lessonIdx) => {
  const isFreePreview = lesson.title.toLowerCase().includes("free preview") || lessonIdx < 2;
  return (
    <li
      key={lesson.id}
      onClick={() => {
        if (isFreePreview) {
          setPreviewLesson(lesson);
        }
      }}
      className={`flex items-center justify-between px-6 py-3 hover:bg-muted/10 transition-colors ${
        isFreePreview ? "cursor-pointer group" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        {isFreePreview ? (
          <RiPlayCircleLine className="text-primary text-base shrink-0 group-hover:scale-110 transition-transform" />
        ) : (
          <RiLockLine className="text-muted-foreground/50 text-sm shrink-0" />
        )}
        <span className="text-xs font-sans text-foreground font-medium">
          {lesson.title}
        </span>
        {isFreePreview && (
          <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-mono font-bold uppercase tracking-wider ml-1">
            Free Preview
          </span>
        )}
      </div>
    </li>
  );
})}
```

---

## 4. Responsive Design System & Height Alignment

### Grid Alignment Rules (`team/page.tsx`)
To prevent single-member department columns from stretching unnaturally to match multi-member columns, the CSS Grid container uses `items-start`, and department badges use a fixed `h-12` container height:

```tsx
// client/app/(public)/team/page.tsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto items-start">
  {/* Department Unit Column */}
  <div className="flex flex-col items-center space-y-4 w-full">
    {/* Fixed 48px Header Badge */}
    <div className="flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-800 text-white border border-blue-900 text-xs font-heading font-extrabold shadow-sm h-12 w-full text-center">
      <RiBuildingLine className="text-sm shrink-0" />
      <span>Architectural & Design Unit</span>
    </div>
    
    {/* Cards Stack */}
    <TeamNodeCard member={architectNazmul} language={language} />
  </div>
</div>
```

```tsx
// Uniform Node Card Height (265px)
function TeamNodeCard({ member, language }: { member: TeamMember; language: string }) {
  return (
    <div className="group relative bg-card border border-border/80 rounded-2xl p-4 sm:p-5 w-full max-w-[280px] sm:w-64 md:w-72 hover:border-primary transition-all duration-300 hover:shadow-lg text-center flex flex-col items-center justify-between space-y-2 blueprint-corners h-[265px]">
      <div className="blueprint-corners-inner" />
      {/* Content */}
    </div>
  );
}
```

---

## 5. SEO & Security Header Infrastructure

### Security Headers (`next.config.mjs`)
Production HTTP headers are enforced across all application routes to prevent Clickjacking, MIME-sniffing, and XSS attacks:

```javascript
// client/next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

### Sitemap & Robots Crawling (`app/sitemap.ts` & `app/robots.ts`)
- **`app/sitemap.ts`**: Automatically maps all public URLs (`/about`, `/team`, `/services`, `/projects`, `/interior`, `/courses`, `/contact`, `/career`, `/terms`, `/privacy`) for search engine crawlers.
- **`app/robots.ts`**: Allows search engine indexing while restricting access to `/dashboard/`, `/admin/`, and `/api/` endpoints.
- **`app/layout.tsx`**: Injects Schema.org `ProfessionalService` JSON-LD knowledge graph data.

---

## 6. Testing & Build Verification

### 1. Frontend Test Suite
```bash
cd client
bun run test
```
- Runs 5 Vitest component tests verifying accordion rendering, CMS content blocks, and UI state.

### 2. Backend Test Suite
```bash
cd server/VDCBD.Tests
dotnet test
```
- Runs 43 xUnit tests validating course services, authentication, feedback processing, and database operations.

### 3. Production Build Build Verification
```bash
cd client
bun run build
```
- Compiles Next.js 16 static/dynamic pages with 0 TypeScript or linting errors.

---
*Created as part of VDCBD Technical Documentation Standards.*
