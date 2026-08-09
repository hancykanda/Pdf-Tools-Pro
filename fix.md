# PDF Tools — Fix Roadmap (Critical → Low)

Project: `/root/pdf-tools` (Next.js 16 App Router + Prisma/MySQL + Python sidecar).
Scope: fix audit findings so the project builds, deploys, and is safe. Do NOT run
`next build` (supervisor builds). Do NOT commit from subagents — central commit/push only.

---

## 🔴 CRITICAL — blocks build / deploy

**C1. Fix 4 ESLint errors (unblocks `next build`)**
- `src/app/(public)/tools/crop-pdf/page.tsx:133,138` — read `containerRef.current`
  lazily inside the pointer handler, not in render scope.
- `src/app/(public)/tools/remove-watermark/page.tsx:118` — defer `renderPreview()`
  with `requestAnimationFrame` instead of calling setState synchronously in `useEffect`.
- `src/lib/cli.ts:51` — replace `require('node:child_process')` with top-level ESM import.

**C2. Dockerfile / standalone** — add `output: "standalone"` to `next.config.ts`
so the Dockerfile's `COPY .next/standalone` succeeds.

**C3. docker-compose networking** — override `DATABASE_URL`/`MINIO_ENDPOINT`/`REDIS_URL`
in the `app` service to use compose hostnames (`db`/`minio`/`redis`), not `localhost`.

**C4. Healthcheck** — add `src/app/health/route.ts` returning 200 (compose healthcheck
hits `/health`).

**C5. Sidecar exposure** — remove the published `8001` port in `docker-compose.yml`
so the Python watermark service is only on the internal network; add a 50 MB
upload-size guard in `python-services/remove-watermark/main.py`.

---

## 🟠 HIGH — security / runtime safety

**H1. Public tool APIs: rate limit + size cap** — create `src/lib/limit.ts`
(50 MB body cap) and `src/lib/ratelimit.ts` (Redis fixed-window using existing
`ioredis`); call both at the top of every `/api/tools/*` route, keyed by client IP,
returning 413 / 429. Honor `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW` env vars.

**H2. Sanitize `Content-Disposition`** — in
`src/app/api/tools/remove-watermark/route.ts`, whitelist the filename instead of
echoing the upstream header verbatim.

---

## 🟡 MEDIUM — correctness

**M1. Proxy session probe** — in `src/proxy.ts`, let `/api/auth/session` pass through
for anonymous users (return 401 currently breaks the `{user:null}` probe).

**M2. `getCurrentUser()` race** — in `src/lib/auth.ts`, replace the catch-path
`prisma.user.update` with a defensive `upsert`/re-query to avoid an unhandled 500.

**M3. Secrets hygiene** — make `next.config.ts` `allowedDevOrigins` env-driven
(`ALLOWED_DEV_ORIGINS`); rotate Clerk test keys + default MinIO/DB creds before prod.

---

## 🟢 LOW — cleanup

**L1. Prisma `Gateway` enum drift** — drop unused `FLUTTERWAVE` (or implement it);
add `onDelete: Restrict` to `Subscription.planId`. Then `npm run db:generate`.

**L2. Dead deps** — `npm remove bcryptjs @types/bcryptjs jose xlsx`.

**L3. `cli.ts` shell safety** — use `execSync("command", ["-v", bin])` (arg array).

**L4. Lint warnings** — `npx eslint . --fix` for the ~30 unused-import warnings
(do last, after code fixes, to avoid clobbering).

---

## Execution plan (subagents)
- Agent A: C1 (lint/build errors + L3 cli.ts)
- Agent B: C2, C3, C4, C5 (deploy/docker)
- Agent C: H1, H2 (public API security)
- Agent D: M1, M2 (auth/proxy/race)
- Agent E: L1, L2 (prisma + deps)

## Verify (central, after all agents)
```
npx eslint . --fix
npx tsc --noEmit
git add -A && git commit && git push
```
