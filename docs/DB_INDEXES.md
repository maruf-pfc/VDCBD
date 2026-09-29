# Database indexes

This project targets Neon PostgreSQL free tier. Indexes are deliberately limited to high-value joins, ownership checks, admin lists, and public published-content filters.

## Added in `20260929171155_AddProductionIndexesAndConstraints`

| Index / constraint | Table | Serves query path | Notes |
| --- | --- | --- | --- |
| `IX_Enrollments_UserId_CourseId` unique | `Enrollments` | enrollment checks, duplicate prevention on payment approval/free enroll | Blocks double-enrollment for one user/course. |
| `IX_LessonProgresses_UserId_LessonId` unique | `LessonProgresses` | mark lesson complete idempotency | Existing unique index retained. |
| `IX_LessonProgresses_UserId` | `LessonProgresses` | course progress lookups by user | Supports progress dashboard. |
| `IX_LessonProgresses_LessonId` | `LessonProgresses` | lesson joins/FK | Existing FK index retained by model snapshot. |
| `IX_Payments_TransactionId` unique | `Payments` | manual/SSLCommerz transaction lookup, IPN idempotency | PostgreSQL permits multiple `NULL`; real payments use non-null transaction IDs. |
| `IX_Payments_UserId_CreatedAt` | `Payments` | user payment history | Replaces single-column `UserId` index with ordered list support. |
| `IX_Payments_Status_CreatedAt` | `Payments` | admin pending/success/refund lists | Supports status filters. |
| `IX_Certificates_UserId_CourseId` unique | `Certificates` | one certificate per user/course | Existing unique index retained. |
| `IX_Certificates_CertificateNumber` unique | `Certificates` | public certificate verification | Prevents duplicate certificate codes. |
| `IX_BlogPosts_Slug` unique | `BlogPosts` | blog detail by slug | Existing unique index retained. |
| `IX_BlogPosts_IsPublished_CreatedAt` | `BlogPosts` | public blog list | Supports published feed ordering. |
| `IX_BlogComments_BlogPostId_ParentCommentId_CreatedAt` | `BlogComments` | nested comments for a post | Replaces single-column `BlogPostId` index. |
| `IX_Courses_IsPublished` | `Courses` | public course list | No course slug column exists yet. |
| `IX_AspNetUsers_Role_IsActive` | `AspNetUsers` | admin users filter | Helps role/status admin screens. |
| `IX_Seminars_IsActive_ScheduledAt` | `Seminars` | active/upcoming seminar list | Uses nullable `ScheduledAt`; `DateText` remains display-only. |
| `CK_Courses_Price_NonNegative` | `Courses` | integrity | Rejects negative prices. |
| `CK_Payments_Amount_NonNegative` | `Payments` | integrity | Rejects negative payments. |
| `CK_CourseFeedbacks_Rating_Range` | `CourseFeedbacks` | integrity | Enforces rating 1–5. |

## EXPLAIN plan checklist

Run this against a staging Neon database after loading representative data. Capture `EXPLAIN (ANALYZE, BUFFERS)` before and after each migration in future index changes.

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Payments" WHERE "TransactionId" = 'TXN-001';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Payments" WHERE "UserId" = 'user-id' ORDER BY "CreatedAt" DESC LIMIT 50;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Payments" WHERE "Status" = 'Pending' ORDER BY "CreatedAt" DESC LIMIT 50;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Enrollments" WHERE "UserId" = 'user-id' AND "CourseId" = '00000000-0000-0000-0000-000000000000';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "LessonProgresses" WHERE "UserId" = 'user-id';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Certificates" WHERE "CertificateNumber" = 'CERT-2026-ABCDEFGH';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "BlogPosts" WHERE "IsPublished" = true ORDER BY "CreatedAt" DESC LIMIT 20;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "BlogComments" WHERE "BlogPostId" = '00000000-0000-0000-0000-000000000000' AND "ParentCommentId" IS NULL ORDER BY "CreatedAt";
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Courses" WHERE "IsPublished" = true;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Seminars" WHERE "IsActive" = true ORDER BY "ScheduledAt" NULLS LAST;
```

## Current limitation

Before/after timings are pending until a PostgreSQL staging database with representative data is available. EF InMemory tests do not produce relational query plans and must not be used for index validation.
