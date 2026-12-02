# Threat Model: Not That Good Web (NTGW)

## 1. System Overview & Architecture

Not That Good Web (NTGW) is a minimal authenticated academic workspace built with React + TypeScript (Vite), Express + TypeScript (Vercel Serverless API), Drizzle ORM, and Neon Cloud PostgreSQL.

```mermaid
flowchart LR
  Browser["Browser (React SPA, HttpOnly Cookie)"] -->|HTTPS + Origin Check| Edge["Vercel Serverless (/api/v1/*)"]
  Edge -->|requireAuth + Zod Validation| App["Express API Modules"]
  App -->|Parameterized Drizzle ORM| DB["Neon Cloud PostgreSQL (file_blobs, grades, users)"]
```

## 2. Trust Boundaries

| Boundary | Enforcement Mechanism | Pre-Auth Behavior |
| --- | --- | --- |
| Perimeter | Helmet CSP, HSTS, CORS allowlist, `/auth/*` rate limiting, no self-registration | Public only on `/api/v1/health` and `/api/v1/auth/login` |
| Session Identity | `requireAuth` (`sf_session` HttpOnly cookie or Bearer JWT + DB `browser_sessions` revocation check + CSRF `Origin` enforcement) | Unauthenticated requests always return `HTTP 401` |
| Course Enrollment | `requireEnrolledCourse` (`enrollments` lookup) | Non-enrolled users return `HTTP 403` |
| Object Property Boundary | Zod DTO allowlists + explicit Drizzle `.select()` / `.set()` projections | Tested across `patched`, `bfla_bopla`, and `advanced_lab` |
| Function Role Boundary | Explicit `userRole` and `enrollment.role` checks across HTTP methods and normalized routes | Tested across `patched`, `bfla_bopla`, and `advanced_lab` |

## 3. Lab Mode Matrix (`LAB_VULN_MODE`)

| Mode | `/api/v1/health` `mode` | Purpose |
| --- | --- | --- |
| `patched` (default) | `patched-lab` | Hardened reference implementation; all 4 BOPLA/BFLA classes blocked (`400`/`403`) |
| `bfla_bopla` | `bfla-bopla-lab` | Baseline OWASP API3 & API5 demonstration |
| `advanced_lab` | `advanced-cert-lab` | Certification-grade multi-step chaining; naive payloads blocked (`400`/`403`) |

## 4. OWASP API Security Top 10 (2023) Mapping

| Advisory | OWASP Category | CWE | Summary |
| --- | --- | --- | --- |
| [ADV-01](advisories/ADV-01-BOPLA-Projection.md) | API3:2023 BOPLA (Read) | CWE-200 | Unscoped query projection exposes hidden instructor grade items and internal HMAC tags |
| [ADV-02](advisories/ADV-02-BOPLA-Nested-Sync.md) | API3:2023 BOPLA (Write) | CWE-915 | Nested DTO-to-ORM merge desync allows privilege mutation despite strict top-level rejection |
| [ADV-03](advisories/ADV-03-BFLA-Normalization-Method.md) | API5:2023 BFLA | CWE-285 | Unnormalized route key guard and missing `POST` method-parity role check |
| [ADV-04](advisories/ADV-04-BFLA-Chained-Reconcile.md) | API5:2023 BFLA | CWE-285 | Batch grade reconcile trusts caller-supplied `actorMode` once chained with BOPLA-2 tag |
