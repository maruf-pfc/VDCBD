# Database capacity estimate

Target: under 150 MB at 5,000 registered users on Neon PostgreSQL free tier (500 MB cap). Media stays in Cloudinary/external storage; PostgreSQL stores URLs/public IDs only.

## Assumptions

- 5,000 registered users.
- 2,000 enrolled/active learners.
- 20 courses, 12 modules/course, 10 lessons/course average used for progress calculations.
- 10,000 enrollments total across all users.
- 100,000 lesson progress rows (10 completed lessons × 10,000 enrollments worst-case).
- 15,000 payments, including retries/manual submissions.
- 5,000 certificates.
- 500 blog posts, 20,000 comments.
- No binary blobs or base64 payloads in DB.

## Estimated storage

| Table group | Rows | Approx row bytes | Heap estimate | Index estimate | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Identity users/roles/claims | 5,000 | 900 | 4.5 MB | 3 MB | 7.5 MB |
| Courses/modules/lessons/resources | 2,000 | 700 | 1.4 MB | 1 MB | 2.4 MB |
| Enrollments | 10,000 | 120 | 1.2 MB | 1 MB | 2.2 MB |
| Lesson progress | 100,000 | 90 | 9 MB | 8 MB | 17 MB |
| Payments | 15,000 | 250 | 3.8 MB | 4 MB | 7.8 MB |
| Certificates | 5,000 | 220 | 1.1 MB | 1 MB | 2.1 MB |
| Blogs/comments | 20,500 | 600 | 12.3 MB | 4 MB | 16.3 MB |
| CMS/FAQ/services/projects/seminars/jobs | 2,000 | 900 | 1.8 MB | 1 MB | 2.8 MB |
| EF/Identity overhead and TOAST allowance | n/a | n/a | 12 MB | 8 MB | 20 MB |

Projected total: about **78 MB**. With normal bloat and growth headroom, expected production footprint should remain below **120 MB** at the stated 5k-user target if cleanup jobs are maintained and media is not stored in PostgreSQL.

## Unbounded growth risks

- `Payments`: retries and abandoned pending payments can grow indefinitely.
- `LessonProgresses`: bounded by users × lessons, but grows with catalog size.
- `BlogComments`: public discussion can grow without retention/moderation.
- Logs/telemetry: should not be written to PostgreSQL unless retention is explicit.
- Password reset/refresh tokens: refresh-token work must include expiry cleanup.

## Cleanup recommendations

- Delete expired password-reset/security tokens according to ASP.NET Identity token lifetime policy.
- Delete or archive abandoned pending payments older than 30–90 days unless audit policy requires retention.
- Delete expired/revoked refresh tokens after their audit window once refresh-token storage is added.
- Keep user/payment audit records as soft-retained business data; avoid deleting completed payment history casually.

## Monitoring query

Use `scripts/db-size.sql` periodically on Neon.
