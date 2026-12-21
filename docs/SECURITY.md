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

## Production safeguards

Production SSLCommerz configuration now fails closed on missing, unsupported,
or default test credentials unless an explicit sandbox testing opt-in is
configured. Existing public CDN assets require a separate provider-side
migration; see [Deployment](DEPLOYMENT.md). Do not delete production records,
credentials, or media during routine deployment.
