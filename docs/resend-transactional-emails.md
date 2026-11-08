# VDCBD — Transactional Email System Using Resend
**.NET 10 Backend + Next.js 16 + PostgreSQL**

This document details the complete production architecture, configuration, domain verification steps, and operational procedures for the VDCBD transactional email infrastructure powered by Resend.

---

## 1. Overview & Sending Identities

All emails originate from the dedicated, verified sending domain:
```
contact.vdcbd.com
```

Sender identities are organized strictly by purpose:

| Sender Email | Purpose | Display Name |
| :--- | :--- | :--- |
| `auth@contact.vdcbd.com` | Email verification, password reset, login alerts, account confirmation | Victory Design & Construction |
| `billing@contact.vdcbd.com` | Payment confirmations, invoices, receipts, refund notifications | VDCBD Billing |
| `notifications@contact.vdcbd.com`| Enrollment confirmations, course updates, system notifications | VDCBD Notifications |
| `support@contact.vdcbd.com` | Customer support communications, reply-to target | VDCBD Support |

> **Note**: These addresses are sending identities. Do not assume they automatically receive inbound mail without configured mailboxes or forwarding rules.

---

## 2. Resend Domain Verification & DNS Records

Before sending emails in production from `@contact.vdcbd.com`, add the domain in your Resend Dashboard (**Domains** &rarr; **Add Domain**) and configure the required DNS records in your domain registrar (e.g., Cloudflare / Namecheap / Route 53).

> **Verification Status**: Do not claim the domain is verified in production until all four records below show a status of **Verified** in the Resend dashboard.

### Required DNS Records for `contact.vdcbd.com`

| Type | Host / Name | Value / Target | Priority | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **TXT** | `contact.vdcbd.com` | `v=spf1 include:amazonses.com ~all` (or Resend's provided SPF value) | - | **SPF** (Sender Policy Framework) |
| **CNAME** | `resend._domainkey.contact.vdcbd.com` | `dkim.resend.com` (or Resend-provided key name) | - | **DKIM** (DomainKeys Identified Mail) |
| **TXT** | `_dmarc.contact.vdcbd.com` | `v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc-reports@vdcbd.com` | - | **DMARC** Policy & Reporting |
| **MX** | `contact.vdcbd.com` | `feedback-smtp.us-east-1.amazonses.com` (provided by Resend) | 10 | Return-Path / Bounce Handling |

---

## 3. Environment Variables Reference

Configure these in your production secret manager (or `server/VDCBD.API/.env.local` for local development):

```bash
# Resend API Key (server-side ONLY; never expose to Next.js or browser)
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxxxxxx"
RESEND_API_BASE_URL="https://api.resend.com"

# Resend Webhook Signing Secret (starts with whsec_)
RESEND_WEBHOOK_SECRET="whsec_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

# Verified Domain Senders
RESEND_FROM_AUTH="auth@contact.vdcbd.com"
RESEND_FROM_NOTIFICATIONS="notifications@contact.vdcbd.com"
RESEND_FROM_BILLING="billing@contact.vdcbd.com"
RESEND_FROM_SUPPORT="support@contact.vdcbd.com"

# Application URLs
Frontend__BaseUrl="https://vdcbd.com"
Backend__BaseUrl="https://api.vdcbd.com"
```

---

## 4. Architecture & Delivery Guarantees

### Database-Backed Outbox Pattern
Transactional emails are decoupled from synchronous HTTP requests using the **Outbox Pattern**:

```
+--------------------------------------------------------------+
|                    Business Transaction                      |
|                                                              |
| 1. User Registers / Payment Verified / Enrollment Persisted  |
| 2. Outbox Record Created (Status: Pending)                   |
| 3. Database Transaction Committed                            |
+--------------------------------------------------------------+
                               |
                               v
+--------------------------------------------------------------+
|               EmailOutboxBackgroundService                   |
|                                                              |
| 1. Polls pending outbox records ordered by CreatedAt         |
| 2. Marks item as 'Processing'                                |
| 3. Renders HTML & Plain Text templates with safe encoding    |
| 4. Generates PDF attachment (QuestPDF) if Invoice/Receipt    |
| 5. Dispatches request to Resend API with Idempotency-Key     |
| 6. On Success: Marks 'Sent', records Resend Email ID         |
| 7. On Failure: Exponential backoff (15s, 30s, 60s, 120s, ...) |
| 8. Permanent failure recorded after 5 failed attempts        |
+--------------------------------------------------------------+
```

### Key Reliability Invariants:
1. **Zero Rollback Risk**: A transient email failure will **never** roll back an authorized payment, user registration, or enrollment.
2. **Idempotency**: Every outbox entry has a unique `IdempotencyKey` index (e.g. `payment-confirm-{PaymentId}`, `verify-{UserId}-{Hash}`). Duplicate triggers (such as duplicate gateway IPNs) are skipped automatically.
3. **Bounded Retries**: Non-2xx network/server errors retry with exponential backoff up to 5 attempts before marking `Failed`.
4. **Resend Idempotency-Key**: Dispatched HTTP requests include the `Idempotency-Key` header, preventing duplicate emails at Resend even under retry scenarios.

---

## 5. The Nine Supported Transactional Emails

### 1. Email Verification
- **Trigger**: New user signs up (`POST /api/auth/register`) or user requests a fresh link (`POST /api/auth/resend-verification`).
- **Sender**: `auth@contact.vdcbd.com`
- **Subject**: `Verify your VDCBD email address`
- **Security**: Single-use token generated by ASP.NET Identity, expires in 24 hours. Rate limited to 15 requests per 15 minutes.
- **Frontend Action**: Directs to `/auth/verify-email?email=...&token=...`.

### 2. Password Reset
- **Trigger**: User enters their email on `/auth/forgot-password`.
- **Sender**: `auth@contact.vdcbd.com`
- **Subject**: `Reset your VDCBD password`
- **Security**: Generic response to prevent user enumeration. Single-use token expires in 2 hours.
- **Frontend Action**: Directs to `/auth/reset-password?email=...&token=...`.

### 3. Login Notification
- **Trigger**: Successful login via email/password or Google Sign-In.
- **Sender**: `auth@contact.vdcbd.com`
- **Subject**: `New login to your VDCBD account`
- **Content**: Accurate UTC date & time, client IP address, User-Agent browser details, and alert instructions to change password if unauthorized. Deduplicated to at most one notification per 2 minutes per IP.

### 4. New Account Confirmation
- **Trigger**: Account successfully persisted in identity database.
- **Sender**: `auth@contact.vdcbd.com`
- **Subject**: `Welcome to VDCBD`
- **Content**: Warm welcome, registered email, portal login link, verification reminder if unconfirmed.

### 5. Payment Confirmation
- **Trigger**: Authoritative confirmation of payment (Admin manual approval or SSLCommerz IPN verification).
- **Sender**: `billing@contact.vdcbd.com`
- **Subject**: `Payment confirmed — VDCBD`
- **Content**: Course title, amount and currency (`BDT`), transaction ID, payment method, payment date, link to dashboard courses.

### 6. Invoice and Receipt Delivery
- **Trigger**: Authoritative billing confirmation.
- **Sender**: `billing@contact.vdcbd.com`
- **Subject**: `Your VDCBD payment receipt`
- **Attachment**: Professional PDF invoice/receipt generated dynamically via **QuestPDF** (`receipt-INV-YYYYMMDD-XXXXXXXX.pdf`), containing customer details, line items, and authorized verification.
- **Secure Download**: Downloadable on demand via `GET /api/payment/invoice/{paymentId}` (authenticated to payment owner or Admin).

### 7. Enrollment Confirmation
- **Trigger**: Valid enrollment created and persisted (`Enrollment.IsActive = true`).
- **Sender**: `notifications@contact.vdcbd.com`
- **Subject**: `You're enrolled in your VDCBD course`
- **Content**: Student name, course title, instructor name, enrollment date, course price / free badge, direct link to `/learn/{courseId}`. Works seamlessly for both paid and free courses.

### 8. Payment Failure Notification
- **Trigger**: Gateway reports payment cancellation or failure, or transaction verification fails.
- **Sender**: `billing@contact.vdcbd.com`
- **Subject**: `Payment unsuccessful — VDCBD`
- **Content**: Customer name, course title, transaction reference, amount, safe failure explanation (never exposing raw gateway secrets), retry payment link (`/courses/{id}`).

### 9. Refund Notification
- **Trigger**: Admin completes a refund (`POST /api/payment/refund/{paymentId}`).
- **Sender**: `billing@contact.vdcbd.com`
- **Subject**: `Your VDCBD refund has been processed`
- **Content**: Course title, original transaction ID, refund reference (`REF_...`), refund amount, completion status, bank processing timeline note (3–7 business days).

---

## 6. Resend Webhook Integration

### Webhook Endpoint
- **URL**: `POST https://api.vdcbd.com/api/webhooks/resend`
- **Authentication**: Svix cryptographic signature validation.

### Webhook Setup in Resend Dashboard
1. Go to **Webhooks** &rarr; **Add Webhook**.
2. Endpoint URL: `https://api.vdcbd.com/api/webhooks/resend` (or your ngrok tunnel in development).
3. Select events:
   - `email.sent`
   - `email.delivered`
   - `email.delivery_delayed`
   - `email.bounced`
   - `email.complained`
   - `email.failed`
4. Copy the **Signing Secret** (`whsec_...`) into `RESEND_WEBHOOK_SECRET`.

### Security Verification Flow
The backend validates Svix headers:
- `svix-id`: Unique message ID
- `svix-timestamp`: Unix timestamp (drift checked to ±300 seconds to prevent replay attacks)
- `svix-signature`: Computed HMAC-SHA256 signature matching `${svix-id}.${svix-timestamp}.${rawBody}` in constant time (`CryptographicOperations.FixedTimeEquals`).

---

## 7. Admin Visibility & Delivery Logs

Administrators can monitor all outgoing communications via:

```
GET /api/admin/email-logs?search=...&status=Delivered&pageNumber=1&pageSize=20
```

Headers:
- `Authorization: Bearer <Admin_JWT>`

Response includes:
- Recipient email and sender
- Subject and template key
- Event type and related entity IDs (User, Payment, Invoice, Enrollment)
- Resend Email ID
- Delivery status: `Queued`, `Sent`, `Delivered`, `DeliveryDelayed`, `Bounced`, `Complained`, `Failed`
- Sent, Delivered, Bounced, and Failed timestamps
- Error details where applicable

Summary statistics:
```
GET /api/admin/email-logs/summary
```
Returns delivery breakdown counts and pending outbox queue depth.

---

## 8. Verification & Pre-Launch Checklist

- [x] Resend API client implemented with `Idempotency-Key` and Bearer auth
- [x] All 9 transactional email templates implemented with VDCBD brand colors (`#135C7C`, `#39C2E3`)
- [x] QuestPDF invoice and receipt generation implemented
- [x] Outbox worker with bounded exponential retries implemented
- [x] Resend Svix signature verification and event webhook handler implemented
- [x] Auth endpoints (`verify-email`, `resend-verification`) with rate limiting implemented
- [x] Next.js 16 verification page (`/auth/verify-email`) implemented with bilingual support
- [x] Unit and integration tests passing (101/101 tests passed)
- [ ] Configure `contact.vdcbd.com` DNS records (SPF, DKIM, DMARC, MX) in registrar
- [ ] Verify domain status in Resend Dashboard
- [ ] Configure `RESEND_API_KEY` and `RESEND_WEBHOOK_SECRET` in production environment
- [ ] Register `https://api.vdcbd.com/api/webhooks/resend` in Resend Dashboard Webhooks

