# Security

Implemented in this pass:

- JWT key startup validation.
- Identity password/lockout options and failed-attempt recording.
- Google ID-token verification.
- Server-side payment amount validation.
- SSLCommerz amount/currency/transaction matching.
- Magic-byte upload validation.
- Chat route limits and timeout.
- Baseline client CSP/HSTS headers.

Deferred: refresh-token rotation, full ProblemDetails conversion, full rate-limit policy matrix, and full markdown sanitization.
