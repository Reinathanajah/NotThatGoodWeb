# ADV-04: Chained Batch Grade Reconcile Role-Scope Confusion (BFLA-2)

- **OWASP Mapping**: API5:2023 Broken Function Level Authorization
- **CWE**: CWE-285 (Improper Authorization)
- **Affected Endpoint**: `POST /api/v1/courses/:id/grades/reconcile`
- **Precondition**: Valid authenticated session (`requireAuth`), enrollment in `:id`, and `reconcileSecretTag` obtained from ADV-01.

## Root Cause
In `advanced_lab` mode, single-item `PATCH /api/v1/courses/:id/grades/:itemId` rejects students with `HTTP 403 Forbidden`. However, the batch rubric synchronization endpoint `POST /api/v1/courses/:id/grades/reconcile` permits execution when a valid course HMAC `rubricVerificationTag` is paired with caller-controlled `"actorMode": "ta_sync"`, instead of verifying server-side instructor role.

## Impact
By chaining ADV-01 (BOPLA-2 projection leak) with ADV-04, an enrolled student can modify their own assessment scores and trigger recalculation of course totals and learning analytics metrics.

## Remediation (`patched` mode)
Never trust client-supplied actor or workflow mode flags for authorization decisions. Enforce `enrollment.role !== 'student' || userRole !== 'student'` unconditionally before modifying any `grades` rows.
