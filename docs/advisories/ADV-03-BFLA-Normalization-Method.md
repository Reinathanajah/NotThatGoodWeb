# ADV-03: Route Case-Normalization & Method-Parity Authorization Bypass (BFLA-1)

- **OWASP Mapping**: API5:2023 Broken Function Level Authorization
- **CWE**: CWE-285 (Improper Authorization)
- **Affected Endpoints**:
  - `GET /api/v1/reports/learner-script/Manage` (case normalization desync)
  - `POST /api/v1/reports/learner-script/manage` (missing method-parity role check)
- **Precondition**: Valid authenticated session (`requireAuth`).

## Root Cause
In `advanced_lab` mode, `GET /api/v1/reports/learner-script/manage` returns `HTTP 403 Forbidden` for students. However:
1. The role guard compares the unnormalized raw route parameter (`key === 'manage'`) while routing logic matches on `key.toLowerCase() === 'manage'`.
2. The sibling `POST /api/v1/reports/learner-script/manage` action endpoint validates the JSON body (`{ "action": "audit_export" | "catalog_inspect" }`) under `requireAuth` but omits the instructor/admin role check.

## Impact
An authenticated student can access and invoke instructor/administrator analytics catalog management functions.

## Remediation (`patched` mode)
Normalize route keys before evaluating authorization, and enforce centralized role middleware (`userRole !== 'student'`) uniformly across all HTTP methods on administrative endpoints.
