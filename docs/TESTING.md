# Testing

Backend:

```bash
dotnet test VDCBD.slnx
```

Frontend:

```bash
cd client
bun run typecheck
bun run lint
bun run test
bun run build
```

Current counts after this pass: 55 backend tests, 13 frontend tests.

E2E is deferred; add Playwright before marketplace release.
