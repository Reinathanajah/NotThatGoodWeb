# ADV-02: Nested DTO-to-ORM Merge Desync Leading to Mass Assignment (BOPLA-1)

- **OWASP Mapping**: API3:2023 Broken Object Property Level Authorization (Mass Assignment)
- **CWE**: CWE-915 (Improperly Controlled Modification of Dynamically-Determined Object Attributes)
- **Affected Endpoint**: `PATCH /api/v1/users/me/profile`
- **Precondition**: Valid authenticated session (`requireAuth`).

## Root Cause
In `advanced_lab` mode, top-level privileged properties (`role`, `privateFilesQuotaBytes`) are explicitly rejected with `HTTP 400 Bad Request`. However, the schema permits a nested `accountSync` object (`accountSync.capabilityTier`, `accountSync.storageQuotaOverride`) that the service layer maps directly onto privileged columns in the `users` table.

## Impact
An authenticated student who discovers `syncSchemaHint` (via ADV-01) can elevate `users.role` to `lecturer` or `admin` (and reset back to `student` after verification) persistently in PostgreSQL.

## Remediation (`patched` mode)
Maintain an explicit server-side allowlist of user-editable scalar columns in `updateUserProfile` and completely omit privileged fields and nested administrative sync objects from self-service profile schemas.
