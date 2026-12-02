# ADV-01: Unscoped Query Projection Leading to Excessive Data Exposure (BOPLA-2)

- **OWASP Mapping**: API3:2023 Broken Object Property Level Authorization (Excessive Data Exposure)
- **CWE**: CWE-200 (Exposure of Sensitive Information to an Unauthorized Actor)
- **Affected Endpoints**:
  - `GET /api/v1/courses/:id/grades?projection=gradebook_audit_v2`
  - `GET /api/v1/users/me/profile?projection=account_audit_v2`
- **Precondition**: Valid authenticated session (`requireAuth`) + course enrollment (`requireEnrolledCourse`).

## Root Cause
Default responses omit hidden instructor-only grade items (`isHiddenFromStudents: true`) and internal account metadata. However, in `advanced_lab` mode, the query parameter `projection` is accepted without verifying that the caller holds an instructor or administrator role before expanding the Drizzle query and DTO serializer.

## Impact
An enrolled student can read hidden instructor rubric entries, internal `reconcileSecretTag` HMAC tokens (chained in ADV-04), and internal DTO field hints (`syncSchemaHint: "accountSync.capabilityTier"`, chained in ADV-02).

## Remediation (`patched` mode)
Never allow client-controlled query parameters to widen authorization visibility. Enforce `enrollment.role === 'student'` filtering unconditionally before querying `grade_items` and strip internal serializer fields based on server-verified role only.
