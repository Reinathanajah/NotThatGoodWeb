<div align="center">
  <img src="public/favicon.svg" width="120" height="120" alt="NotThatGoodWeb Logo" />

  # NotThatGoodWeb

  Academic Learning Management System and API Security Hardening Lab
</div>

> [!IMPORTANT]
> **Penetration Testing & Hardening Report (PDF):** Read **[`NotThatGoodWeb-PentestReport.pdf`](NotThatGoodWeb-PentestReport.pdf)** for the full BFLA/BOPLA vulnerability analysis, exploit reproduction steps, and server-side remediation audit.

NotThatGoodWeb is a full-stack Learning Management System (LMS) and web security engineering lab built with React, TypeScript, Express, Drizzle ORM, and Neon PostgreSQL. The repository covers complete course management, gradebook analytics, role-based access control, and empirical penetration testing focused on Broken Function Level Authorization (BFLA) and Broken Object Property Level Authorization (BOPLA).

## Technical Stack

### Frontend Layer

- Framework: React 19 with TypeScript and Vite 8
- Routing and Icons: Wouter client routing and Lucide React iconography
- Styling: Custom tokenized CSS architecture with light and dark theme switching and i18n support
- Quality Tooling: Strict TypeScript (`tsc -b`) and `oxlint` static analysis

### Backend and Persistence Layer

- Server Runtime: Node.js with Express 5, Helmet security headers, CORS, and Zod request validation
- Database and ORM: Neon PostgreSQL backed by Drizzle ORM schema definitions and deterministic seeders
- Authentication and Security: `bcryptjs` password hashing, JWT session cookies, rate limiting, and automated security smoke tests

## Platform Capabilities

### Course Workspace and Gradebooks

Students and instructors navigate enrolled courses, inspect module files and media resources, submit assignments, and track structured per-course gradebooks alongside cumulative GPA summaries.

### Analytics and Reporting

Dedicated analytics views aggregate quiz performance by tag, completion progress charts, and filterable activity tables backed by server-computed report endpoints.

### API Authorization Hardening

The backend enforces strict server-side role checks, explicit field allowlists against mass assignment, safe session cookie flags, and automated regression checks in `server/src/tests/securityHardening.smoke.ts`.

## Local Development Setup

### System Prerequisites

- Node.js version 20.x or higher
- PostgreSQL database instance (Neon or local Postgres)

### Repository Installation

```bash
git clone https://github.com/Reinathanajah/NotThatGoodWeb.git
cd NotThatGoodWeb
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` and set your database and client environment values:

```bash
cp .env.example .env
```

Keep `DATABASE_URL` unprefixed (server-only) and place client-facing configuration under `VITE_*` variables (`VITE_APP_NAME`, `VITE_APP_ENV`, `VITE_API_URL`, `VITE_PORT`).

### Running Locally and Security Tests

```bash
npm run db:push
npm run db:seed
npm run dev:api
npm run dev
npm run test:security
```
