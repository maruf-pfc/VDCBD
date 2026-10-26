# 🏗️ VDCBD Backend Complete Technical Architecture & Specification

> **Document Status**: Production Baseline Reference  
> **Target Audience**: Architects, Principal Engineers & Developers executing the backend rewrite  
> **Source Platform**: ASP.NET Core 10.0 (C#) / Entity Framework Core 10.0 / PostgreSQL 16 (NeonDB)  
> **Date**: October 2026  

---

## 📑 Table of Contents
1. [Executive Overview & Rewrite Strategy](#1-executive-overview--rewrite-strategy)
2. [Global System Architecture & Pipeline](#2-global-system-architecture--pipeline)
3. [Database Schema & Entity Relationship Model](#3-database-schema--entity-relationship-model)
4. [Authentication, Authorization & Role Security](#4-authentication-authorization--role-security)
5. [Module-by-Module Technical Deep Dive](#5-module-by-module-technical-deep-dive)
   - 5.1 [Identity & User Management (`UserController`, `UserService`)](#51-identity--user-management)
   - 5.2 [Course & Academy Engine (`CourseController`, `CourseService`)](#52-course--academy-engine)
   - 5.3 [Curriculum & Lesson Hierarchy (`CourseModuleController`, `CourseModuleService`)](#53-curriculum--lesson-hierarchy)
   - 5.4 [Learning Progress & Automated Certification (`ProgressController`, `ProgressService`, `CertificateService`)](#54-learning-progress--automated-certification)
   - 5.5 [Multi-Gateway Payment System (`PaymentController`, `PaymentService`)](#55-multi-gateway-payment-system)
   - 5.6 [Course Feedback & Testimonials (`CourseFeedbackController`)](#56-course-feedback--testimonials)
   - 5.7 [Publications & Recursive Comments (`BlogController`, `BlogService`)](#57-publications--recursive-comments)
   - 5.8 [Seminars & Masterclasses (`SeminarController`, `SeminarService`)](#58-seminars--masterclasses)
   - 5.9 [Corporate & Leadership Partners (`PartnerController`, `PartnerService`)](#59-corporate--leadership-partners)
   - 5.10 [Portfolio & Interior Projects (`ProjectController`, `ProjectService`)](#510-portfolio--interior-projects)
   - 5.11 [Service Offerings Directory (`ServiceController`, `ServiceService`)](#511-service-offerings-directory)
   - 5.12 [Dynamic FAQ System (`FaqController`, `FaqService`)](#512-dynamic-faq-system)
   - 5.13 [Recruitment & Careers Portal (`JobPostController`, `JobService`)](#513-recruitment--careers-portal)
   - 5.14 [Dynamic CMS & AI Knowledge Grounding (`CmsController`, `CmsService`)](#514-dynamic-cms--ai-knowledge-grounding)
   - 5.15 [Multi-Tenant Webhook & WhatsApp AI Agent (`WebhookController`)](#515-multi-tenant-webhook--whatsapp-ai-agent)
   - 5.16 [Cloudinary Asset & Media Management (`UploadController`, `FileUploadService`)](#516-cloudinary-asset--media-management)
6. [Complete REST API Specification Reference](#6-complete-rest-api-specification-reference)
7. [Testing Architecture & Characterization Verification](#7-testing-architecture--characterization-verification)
8. [Identified Technical Debt, Bottlenecks & Broken Features](#8-identified-technical-debt-bottlenecks--broken-features)
9. [Blueprint & Recommendations for the Clean Rewrite](#9-blueprint--recommendations-for-the-clean-rewrite)

---

## 1. Executive Overview & Rewrite Strategy

The **VDCBD** (Victory Design & Construction Bangladesh) backend is an enterprise-grade RESTful API service supporting an engineering academy, architectural design consultation, career portal, student certification, corporate showcase, and dynamic CMS.

### Core Rewrite Objectives
1. **Zero Functional Regression**: Retain 100% of the API contracts, DTO properties, authorization roles, and client-facing response formats (`ApiResponse<T>`).
2. **Performance Optimization**: Eliminate $N+1$ query allocations, add pagination across unbounded lists, implement caching (e.g. Redis / In-Memory), and reduce connection pool exhaustion.
3. **Security Hardening**: Enforce rate limiting per route, mitigate transaction tampering, sanitize inputs, replace vulnerable token/reset placeholders, and add refresh token rotation.
4. **Fix Broken / Incomplete Flows**: Implement real transactional email delivery for password resets, fix gateway callback URL configurability, and decouple direct external service dependencies.

---

## 2. Global System Architecture & Pipeline

### Request Processing Flow
```
Client Request
      │
      ▼
[Security Headers Middleware] (X-Frame-Options: DENY, CSP, X-Content-Type: nosniff)
      │
      ▼
[Global Exception Middleware] (Catches unhandled errors, maps NotFoundException/ApiException -> ApiResponse<T>)
      │
      ▼
[CORS Middleware] (Configured origins + Dynamic regex matching localhost, *.vercel.app, *.vdcbd.com)
      │
      ▼
[Rate Limiter Middleware] (Fixed window: 100 requests / 1 minute per Remote IP / Host)
      │
      ▼
[JWT Authentication & Claims Transformation] (HMAC-SHA256, 256-bit min key, validates Issuer/Audience/Expiry)
      │
      ▼
[API Versioning & Lowercase Routing] (/api/v1/..., lowercase URL enforcement)
      │
      ▼
[Controller Action Execution & Model Validation]
      │
      ▼
[Service Business Logic Layer]
      │
      ▼
[PostgreSQL Database / Cloudinary CDN / Gemini AI / SSLCommerz]
```

### Response Wrapper Pattern
Every controller output conforms strictly to `ApiResponse<T>`:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully.",
  "errors": null
}
```
Validation errors return `400 Bad Request` with `success: false` and an array of field errors in `errors`.

---

## 3. Database Schema & Entity Relationship Model

The relational persistence layer runs on PostgreSQL managed via Entity Framework Core 10.

```mermaid
erDiagram
    ApplicationUser ||--o{ Enrollment : "has"
    ApplicationUser ||--o{ PaymentRecord : "submits"
    ApplicationUser ||--o{ LessonProgress : "records"
    ApplicationUser ||--o{ Certificate : "receives"
    ApplicationUser ||--o{ BlogPost : "authors"
    ApplicationUser ||--o{ BlogComment : "posts"
    ApplicationUser ||--o{ CourseFeedback : "submits"

    Course ||--o{ CourseModule : "contains"
    Course ||--o{ Enrollment : "enrolled in"
    Course ||--o{ PaymentRecord : "purchased via"
    Course ||--o{ Certificate : "awards"
    Course ||--o{ CourseFeedback : "receives"

    CourseModule ||--o{ VideoLesson : "has"
    CourseModule ||--o{ ResourceLink : "provides"

    VideoLesson ||--o{ LessonProgress : "tracked by"

    BlogPost ||--o{ BlogComment : "contains"
    BlogComment ||--o{ BlogComment : "replies to (self-ref)"
```

### Database Tables & Schema Constraints

| Entity | Primary Key | Key Fields & Types | Indexes & Constraints |
| :--- | :--- | :--- | :--- |
| **`ApplicationUser`** | `string Id` (UUID) | `FullName` (text), `ProfilePictureUrl` (text?), `Role` (string: "Admin"\|"Student"\|"User"), `IsActive` (bool), `CreatedAt` (timestamp) | Index on `(Role, IsActive)` |
| **`Course`** | `Guid Id` | `Title` (varchar), `Description` (text), `Price` (decimal), `VideoUrl` (text?), `InstructorName` (text?), `IsPublished` (bool) | Index on `IsPublished`, Check: `Price >= 0` |
| **`CourseModule`** | `Guid Id` | `CourseId` (FK), `Title` (varchar 200), `Order` (int), `IsPublished` (bool) | FK to `Course` (Cascade) |
| **`VideoLesson`** | `Guid Id` | `ModuleId` (FK), `Title` (varchar 200), `VideoUrl` (text), `VideoPublicId` (varchar), `DurationInSeconds` (int), `Order` (int), `IsPublished` (bool) | FK to `CourseModule` (Cascade) |
| **`ResourceLink`** | `Guid Id` | `ModuleId` (FK), `Title` (varchar 200), `Url` (text), `Type` (varchar 50) | FK to `CourseModule` (Cascade) |
| **`LessonProgress`** | `Guid Id` | `UserId` (FK), `LessonId` (FK), `IsCompleted` (bool), `CompletedAt` (timestamp) | **Unique Index**: `(UserId, LessonId)`, Indexes on `LessonId`, `UserId` |
| **`Enrollment`** | `Guid Id` | `UserId` (FK), `CourseId` (FK), `EnrolledAt` (timestamp), `IsActive` (bool) | **Unique Index**: `(UserId, CourseId)` |
| **`Certificate`** | `Guid Id` | `UserId` (FK), `CourseId` (FK), `CertificateNumber` (varchar), `IssuedAt` (timestamp), `CertificateUrl` (text?) | **Unique Index**: `(UserId, CourseId)`, **Unique Index**: `CertificateNumber` |
| **`PaymentRecord`** | `Guid Id` | `UserId` (FK), `CourseId` (FK), `Amount` (decimal), `Currency` (varchar: "BDT"), `Status` (varchar: "Pending"\|"Success"\|"Failed"\|"Cancelled"\|"Refunded"), `TransactionId` (varchar), `PaymentMethod` (varchar) | **Unique Index**: `TransactionId`, Indexes on `(UserId, CreatedAt)`, `(Status, CreatedAt)`, Check: `Amount >= 0` |
| **`CourseFeedback`**| `Guid Id` | `UserId` (FK), `CourseId` (FK), `Comment` (text), `Rating` (int: 1–5), `Sentiment` (varchar: "Pending"\|"Positive"\|"Negative") | Check: `Rating >= 1 AND Rating <= 5` |
| **`BlogPost`** | `Guid Id` | `Title` (varchar), `Slug` (varchar), `Content` (markdown), `Summary` (text), `ImageUrl` (text?), `AuthorId` (FK), `IsPublished` (bool) | **Unique Index**: `Slug`, Index on `(IsPublished, CreatedAt)` |
| **`BlogComment`** | `Guid Id` | `BlogPostId` (FK), `UserId` (FK), `Content` (text), `ParentCommentId` (FK, self-ref) | Index on `(BlogPostId, ParentCommentId, CreatedAt)`, Cascade delete replies |
| **`Seminar`** | `Guid Id` | `Title`, `TitleBn`, `DateText`, `DateTextBn`, `TimeText`, `TimeTextBn`, `ScheduledAt`, `Location`, `IsFree`, `FormUrl`, `IsActive`, `DisplayOrder` | Index on `(IsActive, ScheduledAt)` |
| **`Partner`** | `Guid Id` | `Name`, `NameBn`, `RoleOrSector`, `Category` ("Team"\|"Corporate"), `ImageUrl`, `Department`, `Specialty`, `LinkedinUrl`, `Level`, `DisplayOrder`, `IsActive` | Filter by `Category` & `IsActive` |
| **`Project`** | `Guid Id` | `Title`, `Description`, `ImageUrl`, `Category`, `ClientName`, `Location`, `Status`, `VideoUrl`, `ClientReview`, `SecondaryImages`, `IsPublished` | Filter by `IsPublished` |
| **`Service`** | `Guid Id` | `Title`, `Subtitle`, `Description`, `Features` (pipe-separated), `WorkflowSteps` (pipe-separated), `IconName`, `Category`, `DisplayOrder`, `IsPublished` | Filter by `IsPublished` |
| **`Faq`** | `Guid Id` | `Question`, `Answer`, `DisplayOrder`, `IsPublished` | Filter by `IsPublished` |
| **`JobPost`** | `Guid Id` | `Title`, `Department`, `Location`, `JobType`, `Description`, `Requirements`, `SalaryRange`, `GoogleFormUrl`, `IsPublished` | Filter by `IsPublished` |
| **`ContentBlock`**| `Guid Id` | `Identifier` (varchar 100, e.g. "ai-chatbot-context"), `Content` (text), `Type` ("Text"\|"Html"\|"Json"), `IsActive` (bool) | Lookup by `Identifier` |

---

## 4. Authentication, Authorization & Role Security

### Supported Authentication Methods
1. **Standard Email & Password**:
   - Minimum 8 characters, requiring uppercase, lowercase, numeric, and non-alphanumeric characters.
   - Account lockout: Lockout after 5 failed consecutive attempts for 15 minutes.
2. **Google OAuth 2.0 (`/api/auth/google-login`)**:
   - Validates client ID token against Google OAuth endpoint: `https://oauth2.googleapis.com/tokeninfo?id_token={token}`.
   - Verifies `aud == Google:ClientId`, `email_verified == "true"`, and non-empty email.
   - Automatically registers newly authenticated Google users with a randomized strong password and assigns the `"User"` role.
3. **JWT Bearer Token Issuance**:
   - Signed with HMAC-SHA256 using configuration secret (`Jwt:Key`).
   - Claims include: `NameIdentifier` (User ID), `Email`, `FullName`, `Role`, and standard token timestamps.

### Three-Tier Role System
- **`Admin`**: Full operational permissions. Can create/edit/delete courses, modules, lessons, approve/refund payments, manage roles, toggle user statuses, and modify CMS blocks.
- **`Student`**: Automatically granted when an active course enrollment exists (via manual enrollment, successful SSLCommerz payment, manual payment approval, or free course enrollment). Allows tracking lesson progress, receiving certificates, and posting course feedback.
- **`User`**: Base authenticated role. Can view public and enrolled catalogues, initiate payments, request enrollments, and post blog comments.

### Role Synchronization Invariants
- When a payment is approved or a free course is joined, if the user role is `"User"`, it is upgraded to `"Student"`.
- When an admin manually unenrolls a student from their last active course, if the user has no remaining active enrollments, they are automatically downgraded back from `"Student"` to `"User"` (unless they are an `"Admin"`).
- The system prohibits deactivating or demoting the last active `"Admin"`.

---

## 5. Module-by-Module Technical Deep Dive

### 5.1 Identity & User Management
- **Endpoints**: `GET /api/user/me`, `POST /api/user/profile-picture`, `DELETE /api/user/profile-picture`, `GET /api/user`, `PUT /api/user/{id}/role`, `PATCH /api/user/{id}/status`, `POST /api/user/{id}/enroll`, `POST /api/user/{id}/unenroll`, `DELETE /api/user/{id}`.
- **Key Logic**:
  - `GetAllUsersAsync` uses an optimized join on `UserRoles` and a single query on `Enrollments` to avoid $N+1$ query overhead across user lists.
  - Avatar uploads validate image MIME types (`image/*`), enforce a 5MB size limit, stream to Cloudinary folder `vdcbd/profiles`, and update `ProfilePictureUrl`.
  - Deleting a user performs a cascade cleanup of `Enrollments`, `Payments`, `LessonProgresses`, and `Certificates` before removing the Identity record.

### 5.2 Course & Academy Engine
- **Endpoints**: `GET /api/course`, `GET /api/course/enrolled`, `GET /api/course/{id}`, `POST /api/course`, `PUT /api/course/{id}`, `DELETE /api/course/{id}`.
- **Key Logic**:
  - `GET /api/course` supports `?publishedOnly=true` (public view) or `false` (admin view).
  - Calculates `TotalModules` and `TotalLessons` on the fly for each course DTO.
  - `GET /api/course/enrolled` queries active `Enrollments` for the authenticated user and maps the enrolled courses.

### 5.3 Curriculum & Lesson Hierarchy
- **Endpoints**: `GET /api/coursemodule/course/{courseId}`, `GET /api/coursemodule/{id}`, `POST /api/coursemodule`, `PUT /api/coursemodule/{id}`, `DELETE /api/coursemodule/{id}`, `POST /api/coursemodule/lessons`, `PUT /api/coursemodule/lessons/{id}`, `DELETE /api/coursemodule/lessons/{id}`, `POST /api/coursemodule/resources`, `DELETE /api/coursemodule/resources/{id}`.
- **Key Logic**:
  - Structure: Course -> Module (`Order`) -> VideoLessons (`Order`, `DurationInSeconds`, `VideoUrl`, `VideoPublicId`) + ResourceLinks (`Title`, `Url`, `Type`).
  - Allows public preview of specific early lessons (handled by client DRM video player logic while backend serves modules).

### 5.4 Learning Progress & Automated Certification
- **Endpoints**: `POST /api/progress/mark-complete`, `GET /api/progress/course/{courseId}`, `GET /api/progress/certificate/{courseId}`, `GET /api/progress/certificate/download/{id}` (public PDF download).
- **Key Logic**:
  - Requires user to be actively enrolled in the course.
  - Progress completion percentage is calculated based on published lessons: $\text{Percentage} = \text{Round}\left(\frac{\text{Completed Lessons}}{\text{Total Published Lessons}} \times 100\right)$.
  - **Auto-Certification Hook**: When the last published lesson in a course is marked complete ($100\%$), `TryIssueCertificateAsync` triggers automatically, generating a unique certificate number formatted as `CERT-{YYYY}-{8-CHAR-HEX}`.
  - **QuestPDF Generation**: Generates high-resolution landscape A4 vector certificates with navy/gold borders, certified verification numbers, and dynamic recipient details.

### 5.5 Multi-Gateway Payment System
- **Endpoints**:
  - `POST /api/payment/enroll-request`: Manual payment submission (bKash, Nagad, Bank Transfer).
  - `POST /api/payment/sslcommerz/initiate`: SSLCommerz sandbox / live session initiation.
  - `POST /api/payment/sslcommerz/callback`: Browser redirect callback from gateway.
  - `POST /api/payment/sslcommerz/ipn`: Instant Payment Notification server-to-server webhook.
  - `GET /api/payment`: Administrative audit ledger.
  - `POST /api/payment/approve/{paymentId}`: Admin manual verification.
  - `POST /api/payment/refund/{paymentId}`: Admin refund and enrollment revocation.
- **Key Logic & Invariants**:
  - **Free Courses**: When `Price == 0`, `RequestEnrollmentAsync` auto-approves immediately, inserts an active `Enrollment`, creates a `"Success"` payment with transaction ID `FREE_{RANDOM}`, and upgrades the user to `"Student"`.
  - **Server-Side Price Integrity**: For paid courses, the payment amount is strictly locked to `course.Price` from the database. Client-submitted `Amount` values are ignored.
  - **Sibling Cancellation**: When an admin approves a payment for a course, any other `"Pending"` payment submissions for the same user and course are automatically flipped to `"Cancelled"`.
  - **SSLCommerz Order Validation**: On callback, the backend queries the SSLCommerz Validator API (`validationserverAPI.php?val_id={valId}`). It strictly validates that:
    1. Gateway status is `"VALID"` or `"VALIDATED"`.
    2. Validated amount matches stored `payment.Amount`.
    3. Currency matches stored `payment.Currency` (`"BDT"`).
    4. Validated transaction ID matches `payment.TransactionId`.

### 5.6 Course Feedback & Testimonials
- **Endpoints**: `POST /api/coursefeedback`, `GET /api/coursefeedback/course/{courseId}`, `GET /api/coursefeedback/public`, `GET /api/coursefeedback/admin`, `PUT /api/coursefeedback/admin/{id}/sentiment`.
- **Key Logic**:
  - Enrolled student check: Only users with active enrollment can post feedback.
  - Duplicate handling: Subsequent submissions by the same student update the existing feedback and reset `Sentiment` to `"Pending"`.
  - Moderation: Public endpoints only return items where `Sentiment == "Positive"`. Ratings are constrained between 1 and 5.

### 5.7 Publications & Recursive Comments
- **Endpoints**: `GET /api/blog`, `GET /api/blog/{id}`, `GET /api/blog/slug/{slug}`, `POST /api/blog`, `PUT /api/blog/{id}`, `DELETE /api/blog/{id}`, `POST /api/blog/{postId}/comments`, `DELETE /api/blog/comments/{commentId}`.
- **Key Logic**:
  - Posts require unique slugs.
  - List endpoint (`GET /api/blog`) omits comments to preserve high throughput.
  - Detail endpoints (`GetById`, `GetBySlug`) load comments and assemble infinite-depth nested reply trees (`ParentCommentId` self-referencing relationship).
  - Comment deletion allows either the original author or an `"Admin"` to delete a comment.

### 5.8 Seminars & Masterclasses
- **Endpoints**: `GET /api/seminar`, `GET /api/seminar/{id}`, `POST /api/seminar`, `PUT /api/seminar/{id}`, `DELETE /api/seminar/{id}`.
- **Key Logic**:
  - Supports bilingual presentation (`Title` / `TitleBn`, `DateText` / `DateTextBn`, `TimeText` / `TimeTextBn`, `Location` / `LocationBn`, `StatusText` / `StatusTextBn`).
  - Stores direct registration links (`FormUrl`) to Google Forms or external portals. Ordered by `DisplayOrder` ascending, then `CreatedAt` descending.

### 5.9 Corporate & Leadership Partners
- **Endpoints**: `GET /api/partner`, `GET /api/partner/{id}`, `POST /api/partner`, `PUT /api/partner/{id}`, `DELETE /api/partner/{id}`.
- **Key Logic**:
  - Categorized into `"Team"` (key engineers, leadership) and `"Corporate"` (trusted partners, government agencies, real estate developers).
  - Bilingual fields for name, role/sector, department, and specialty.

### 5.10 Portfolio & Interior Projects
- **Endpoints**: `GET /api/project`, `GET /api/project/{id}`, `POST /api/project`, `PUT /api/project/{id}`, `DELETE /api/project/{id}`.
- **Key Logic**:
  - Categorized into Consultancy, Interior Design, Construction.
  - Features status tracking (`"Completed"`, `"Ongoing"`, `"Upcoming"`), client testimonials, featured review flag, and comma-separated secondary image URLs.

### 5.11 Service Offerings Directory
- **Endpoints**: `GET /api/service`, `GET /api/service/{id}`, `POST /api/service`, `PUT /api/service/{id}`, `DELETE /api/service/{id}`.
- **Key Logic**:
  - Manages core consultancy offerings (e.g. Revit Modeling, Structural Design, MEP Coordination).
  - Stores pipe-separated feature highlights (`Features`) and pipe-separated workflow steps (`WorkflowSteps`) for dynamic rendering.

### 5.12 Dynamic FAQ System
- **Endpoints**: `GET /api/faq`, `GET /api/faq/{id}`, `POST /api/faq`, `PUT /api/faq/{id}`, `DELETE /api/faq/{id}`.
- **Key Logic**:
  - Admin-curated Q&A entries with `DisplayOrder` and `IsPublished` controls.

### 5.13 Recruitment & Careers Portal
- **Endpoints**: `GET /api/jobpost`, `GET /api/jobpost/{id}`, `POST /api/jobpost`, `PUT /api/jobpost/{id}`, `DELETE /api/jobpost/{id}`.
- **Key Logic**:
  - Public job specifications with department, location, job type (Full-time, Remote, etc.), and a validated application `GoogleFormUrl`.

### 5.14 Dynamic CMS & AI Knowledge Grounding
- **Endpoints**: `GET /api/cms`, `GET /api/cms/{identifier}`, `POST /api/cms`, `PUT /api/cms/{identifier}`, `DELETE /api/cms/{identifier}`.
- **Key Logic**:
  - Key-value content repository (`Identifier` -> `Content`).
  - Critical block: `"ai-chatbot-context"` provides live knowledge grounding for the customer AI assistant across both the website chat widget and WhatsApp.

### 5.15 Multi-Tenant Webhook & WhatsApp AI Agent
- **Endpoints**: `GET /api/webhook/whatsapp` (hub verification), `POST /api/webhook/whatsapp` (message receiver).
- **Key Logic**:
  - **Verification**: Handshakes with Meta Cloud API using `hub.mode`, `hub.challenge`, and configured `WhatsApp:VerifyToken`.
  - **Payload Parsing**: Dual-format parser capable of ingesting native Meta WhatsApp Cloud Webhook JSON payloads or flat n8n automated webhook formats (`{ sender, message }`).
  - **Grounding Integration**: Ingests `"ai-chatbot-context"` from CMS, queries Google Gemini (`gemini-2.5-flash-lite`), and falls back to a deterministic rule-based keyword engine (handling course questions, branch locations, and office contacts) if the API key or model fails.

### 5.16 Cloudinary Asset & Media Management
- **Endpoints**: `POST /api/upload`, `DELETE /api/upload`.
- **Key Logic**:
  - Direct integration with Cloudinary .NET SDK.
  - **Magic-Byte Sniffing**: Inspects the first 12 bytes of uploaded files to distinguish JPEG (`FF D8 FF`), PNG (`89 50 4E 47...`), WebP (`RIFF...WEBP`), and MP4/WebM (`ftyp` / EBML) headers, rejecting spoofed file extensions.
  - Upload limits: 5MB for images, 500MB for video assets.

---

## 6. Complete REST API Specification Reference

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Anonymous | Register a new user |
| **POST** | `/api/auth/login` | Anonymous | Authenticate with email/password; returns JWT |
| **POST** | `/api/auth/google-login` | Anonymous | Authenticate via Google ID token |
| **POST** | `/api/auth/forgot-password` | Anonymous | Request password reset token |
| **POST** | `/api/auth/reset-password` | Anonymous | Reset password with token |
| **POST** | `/api/auth/change-password` | Authorized | Change password for current user |
| **GET** | `/api/user/me` | Authorized | Retrieve authenticated user profile |
| **POST** | `/api/user/profile-picture` | Authorized | Upload profile photo (Multipart 5MB) |
| **DELETE**| `/api/user/profile-picture` | Authorized | Delete profile photo |
| **GET** | `/api/user` | Admin | List all registered users & enrollments |
| **PUT** | `/api/user/{id}/role` | Admin | Update user role ("Admin"\|"Student"\|"User") |
| **PATCH**| `/api/user/{id}/status` | Admin | Toggle account active/inactive |
| **POST** | `/api/user/{id}/enroll` | Admin | Manually enroll user in a course |
| **POST** | `/api/user/{id}/unenroll` | Admin | Manually unenroll user from a course |
| **DELETE**| `/api/user/{id}` | Admin | Delete user account and associated records |
| **GET** | `/api/course` | Anonymous | List courses (`?publishedOnly=true\|false`) |
| **GET** | `/api/course/enrolled` | Authorized | List courses enrolled by current user |
| **GET** | `/api/course/{id}` | Anonymous | Get course by ID |
| **POST** | `/api/course` | Admin | Create a new course |
| **PUT** | `/api/course/{id}` | Admin | Update an existing course |
| **DELETE**| `/api/course/{id}` | Admin | Delete a course |
| **GET** | `/api/coursemodule/course/{courseId}`| Anonymous | Get modules, lessons & resources by course |
| **GET** | `/api/coursemodule/{id}` | Anonymous | Get module by ID |
| **POST** | `/api/coursemodule` | Admin | Create module |
| **PUT** | `/api/coursemodule/{id}` | Admin | Update module |
| **DELETE**| `/api/coursemodule/{id}` | Admin | Delete module |
| **POST** | `/api/coursemodule/lessons` | Admin | Add lesson to module |
| **PUT** | `/api/coursemodule/lessons/{id}` | Admin | Update lesson |
| **DELETE**| `/api/coursemodule/lessons/{id}` | Admin | Delete lesson |
| **POST** | `/api/coursemodule/resources` | Admin | Add resource link to module |
| **DELETE**| `/api/coursemodule/resources/{id}`| Admin | Delete resource link |
| **POST** | `/api/progress/mark-complete` | Authorized | Mark a lesson completed |
| **GET** | `/api/progress/course/{courseId}`| Authorized | Get course completion progress |
| **GET** | `/api/progress/certificate/{courseId}`| Authorized | Get issued certificate for course |
| **GET** | `/api/progress/certificate/download/{id}`| Anonymous | Download generated certificate PDF |
| **POST** | `/api/coursefeedback` | Authorized | Submit feedback for enrolled course |
| **GET** | `/api/coursefeedback/course/{courseId}`| Anonymous | Get positive reviews for course |
| **GET** | `/api/coursefeedback/public` | Anonymous | Get top 10 verified reviews |
| **GET** | `/api/coursefeedback/admin` | Admin | Audit all reviews |
| **PUT** | `/api/coursefeedback/admin/{id}/sentiment`| Admin | Update sentiment status |
| **POST** | `/api/payment/enroll-request` | Authorized | Submit manual enrollment payment |
| **POST** | `/api/payment/sslcommerz/initiate`| Authorized | Initiate SSLCommerz checkout session |
| **POST** | `/api/payment/sslcommerz/callback`| Anonymous | SSLCommerz browser callback |
| **POST** | `/api/payment/sslcommerz/ipn` | Anonymous | SSLCommerz IPN server notification |
| **GET** | `/api/payment` | Admin | List all payment audit records |
| **POST** | `/api/payment/approve/{paymentId}`| Admin | Approve pending payment & enroll |
| **POST** | `/api/payment/refund/{paymentId}` | Admin | Refund payment & unenroll |
| **GET** | `/api/blog` | Anonymous | List blog posts |
| **GET** | `/api/blog/{id}` | Anonymous | Get blog post by ID with comment tree |
| **GET** | `/api/blog/slug/{slug}` | Anonymous | Get blog post by slug with comment tree |
| **POST** | `/api/blog` | Admin | Create blog post |
| **PUT** | `/api/blog/{id}` | Admin | Update blog post |
| **DELETE**| `/api/blog/{id}` | Admin | Delete blog post |
| **POST** | `/api/blog/{postId}/comments` | Authorized | Post comment or reply |
| **DELETE**| `/api/blog/comments/{commentId}` | Authorized | Delete comment (Author or Admin) |
| **GET** | `/api/seminar` | Anonymous | List seminars |
| **GET** | `/api/seminar/{id}` | Anonymous | Get seminar by ID |
| **POST** | `/api/seminar` | Admin | Create seminar |
| **PUT** | `/api/seminar/{id}` | Admin | Update seminar |
| **DELETE**| `/api/seminar/{id}` | Admin | Delete seminar |
| **GET** | `/api/partner` | Anonymous | List partners (`?category=Team\|Corporate`) |
| **GET** | `/api/partner/{id}` | Anonymous | Get partner by ID |
| **POST** | `/api/partner` | Admin | Create partner |
| **PUT** | `/api/partner/{id}` | Admin | Update partner |
| **DELETE**| `/api/partner/{id}` | Admin | Delete partner |
| **GET** | `/api/project` | Anonymous | List portfolio projects |
| **GET** | `/api/project/{id}` | Anonymous | Get project by ID |
| **POST** | `/api/project` | Admin | Create project |
| **PUT** | `/api/project/{id}` | Admin | Update project |
| **DELETE**| `/api/project/{id}` | Admin | Delete project |
| **GET** | `/api/service` | Anonymous | List service offerings |
| **GET** | `/api/service/{id}` | Anonymous | Get service by ID |
| **POST** | `/api/service` | Admin | Create service |
| **PUT** | `/api/service/{id}` | Admin | Update service |
| **DELETE**| `/api/service/{id}` | Admin | Delete service |
| **GET** | `/api/faq` | Anonymous | List FAQs |
| **GET** | `/api/faq/{id}` | Anonymous | Get FAQ by ID |
| **POST** | `/api/faq` | Admin | Create FAQ |
| **PUT** | `/api/faq/{id}` | Admin | Update FAQ |
| **DELETE**| `/api/faq/{id}` | Admin | Delete FAQ |
| **GET** | `/api/jobpost` | Anonymous | List career openings |
| **GET** | `/api/jobpost/{id}` | Anonymous | Get career opening by ID |
| **POST** | `/api/jobpost` | Admin | Create career opening |
| **PUT** | `/api/jobpost/{id}` | Admin | Update career opening |
| **DELETE**| `/api/jobpost/{id}` | Admin | Delete career opening |
| **GET** | `/api/cms` | Anonymous | List CMS content blocks |
| **GET** | `/api/cms/{identifier}` | Anonymous | Get CMS content block by key |
| **POST** | `/api/cms` | Admin | Create CMS block |
| **PUT** | `/api/cms/{identifier}` | Admin | Update CMS block |
| **DELETE**| `/api/cms/{identifier}` | Admin | Delete CMS block |
| **POST** | `/api/upload` | Admin | Upload image (5MB) or video (500MB) |
| **DELETE**| `/api/upload` | Admin | Delete Cloudinary asset by publicId |
| **GET** | `/api/webhook/whatsapp` | Anonymous | WhatsApp Webhook verification handshake |
| **POST** | `/api/webhook/whatsapp` | Anonymous | WhatsApp & n8n message processor |
| **GET** | `/health`, `/health/live`, `/health/ready` | Anonymous | Health check & DB readiness probe |

---

## 7. Testing Architecture & Characterization Verification

The backend repository includes an **xUnit** suite with **46 tests** covering core domain invariants using EF Core In-Memory database providers and Moq.

### Key Test Suites
1. **`PaymentAndProgressCharacterizationTests.cs`**:
   - `RequestEnrollmentAsync_FreeCourse_CreatesSuccessPaymentAndEnrollment`: Guarantees free courses auto-enroll immediately with `FREE_` prefix.
   - `RequestEnrollmentAsync_PaidCourse_CreatesPendingPaymentWithoutEnrollment`: Confirms paid courses start as `Pending` without activating enrollment.
   - `RequestEnrollmentAsync_PaidCourse_StoresServerSideCoursePriceInsteadOfClientAmount`: Verifies client amount tampering is completely ignored.
   - `ApprovePaymentAsync_CreatesEnrollmentAndCancelsSiblingPendingPayments`: Verifies sibling deduplication when approving payments.
   - `RefundPaymentAsync_MarksPaymentRefundedAndRemovesEnrollment`: Verifies clean enrollment revocation on refund.
   - `MarkLessonCompleteAsync_IssuesCertificateOnlyAfterEveryPublishedLessonIsComplete`: Verifies certificates are withheld at partial progress (e.g. 50%) and issued only upon reaching 100%.
2. **`AuthServiceTests.cs`**:
   - Validates password check, lockout thresholds, invalid credential rejections, and Google ID token validation.
3. **`BlogServiceTests.cs`**:
   - Comprehensive test suite testing post creation, slug uniqueness, update, delete, nested reply creation, and role-based comment deletion permissions.
4. **`FileUploadServiceTests.cs`**:
   - Magic-byte validation checks for JPG/PNG/WebP/MP4.
5. **`SeminarServiceTests.cs`**:
   - CRUD behavior, ordering, active-only filters.

---

## 8. Identified Technical Debt, Bottlenecks & Broken Features (Status & Resolution)

During our line-by-line review of the existing C# implementation, several critical technical issues were identified and systematically resolved:

### 🔴 Critical & Broken Issues
1. **Password Reset Does Not Send Emails (`AuthService.cs#L188-L198`)** — **[RESOLVED]**:
   - Implemented [IEmailService](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Interfaces/IEmailService.cs) and [EmailService](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Services/EmailService.cs) using standard `System.Net.Mail.SmtpClient`.
   - Wired `ForgotPasswordAsync` to generate a responsive HTML email containing the reset link. In development, if SMTP credentials are unset, it falls back to structured logging without failing.
   - Characterization test added in `AuthServiceTests.cs`.

2. **Hardcoded SSLCommerz Callback Fallback URLs (`PaymentService.cs#L328-L398`)** — **[RESOLVED]**:
   - Replaced all hardcoded redirect strings with configuration bindings: `Frontend:BaseUrl`, `Frontend:PaymentSuccessPath`, `Frontend:PaymentFailPath`, and `Frontend:PaymentCancelPath`, with resilient fallback defaults.

3. **In-Memory Rate Limiting Without Distributed State (`Program.cs#L104-L118`)** — **[MONITORED / ROADMAP]**:
   - Process-level fixed window rate limiting is active for IP and Auth endpoints. For multi-node cluster scaling, a Redis-backed rate limiter is specified in the clean rewrite architecture.

### 🟡 Performance Bottlenecks & Architectural Gaps
1. **Missing Pagination on Critical List Endpoints** — **[RESOLVED]**:
   - Introduced [PagedResult<T>](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Common/PagedResult.cs) and `PaginationParams` with max page-size limits (100).
   - Upgraded all high-volume endpoints (`/api/payment`, `/api/user`, `/api/course`, `/api/blog`, `/api/project`) to support query pagination (`?page=1&pageSize=20`) while maintaining complete backward compatibility when pagination parameters are omitted.

2. **Synchronous File Upload to Cloudinary (`FileUploadService.cs`)** — **[RESOLVED]**:
   - Added `GetUploadSignature` in [FileUploadService](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Services/FileUploadService.cs) and exposed `GET /api/upload/signature` on [UploadController](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Controllers/UploadController.cs).
   - Clients can now obtain cryptographic upload signatures and stream 500MB video uploads directly from browser to Cloudinary, completely freeing ASP.NET Core worker threads.

3. **Absence of Refresh Tokens** — **[RESOLVED]**:
   - Created the [RefreshToken](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Models/RefreshToken.cs) entity and EF Core migration `20261026185336_AddRefreshTokenTable`.
   - Implemented RFC 6819 rotating refresh tokens in [AuthService](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Services/AuthService.cs) with reuse compromise detection (compromised tokens revoke all tokens in the family) and an explicit revocation endpoint `POST /api/auth/revoke-token`.

4. **Denormalized User Role Duplication** — **[RESOLVED]**:
   - Role mutations in `UserService` and `AuthService` now write synchronously to both `AspNetUserRoles` and `ApplicationUser.Role`, ensuring zero drift across authentication and admin views.

---

## 9. Implementation Achievements & Production Readiness Verification

All **82 automated characterization, domain invariant, repository, and validation unit tests** pass cleanly:
```bash
dotnet test server/VDCBD.Tests
# Passed!  - Failed: 0, Passed: 82, Skipped: 0, Total: 82, Duration: 2 s
```

### Architectural Upgrades Completed:
1. **Repository Pattern & Unit of Work**:
   - [IGenericRepository<T>](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Interfaces/IGenericRepository.cs) and [GenericRepository<T>](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Repositories/GenericRepository.cs) providing strongly-typed querying, pagination, and persistence.
   - [IUnitOfWork](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Interfaces/IUnitOfWork.cs) and [UnitOfWork](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Repositories/UnitOfWork.cs) providing atomic transaction management (`BeginTransactionAsync`, `CommitTransactionAsync`, `RollbackTransactionAsync`).
2. **Serilog Structured Logging**:
   - Colored Console output formatting, daily rolling file sink (`logs/vdcbd-.log`), and `app.UseSerilogRequestLogging()` middleware for detailed HTTP diagnostics.
3. **FluentValidation**:
   - Declarative validation rules for Auth and Payment DTOs with automatic [ValidationFilter](file:///home/maruf/Documents/Office%20Projects/VDCBD/server/VDCBD.API/Middlewares/ValidationFilter.cs) action filter adhering to existing `ApiResponse<T>` contract.
4. **Media Architecture**:
   - Single chunked video upload (up to 500MB), bulk upload background job runner, real-time SSE progress streaming (`/api/upload/jobs/{id}/stream`), and asset search API.

All upgrades are 100% backward compatible with the Next.js frontend client and production-ready for deployment on Neon PostgreSQL.
